-- Cliente 360º — fase 3
-- 1) Aprender o que funciona: cada ação feita a partir do 360º fica registada com a nota de partida; 30 dias depois
--    regista-se o efeito. Com 50+ casos por tipo, a próxima ação passa a preferir a que mais subiu notas na organização.
-- 2) Ecossistema: partilha entre organizações por acordo, nível 0 por defeito; nível 1+ exige base legal confirmada.
--    O titular pode ser excluído da partilha. Ligação por NIF (exceto genéricos), email ou telefone.
-- 3) Leads que são respostas automáticas de email saem da avaliação.

-- ─── Aprender o que funciona ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.r360_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  kind text NOT NULL,
  label text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  score_before smallint,
  state_before text,
  outcome_score smallint,
  outcome_at timestamptz
);
CREATE INDEX IF NOT EXISTS r360_actions_pending_idx ON public.r360_actions (created_at) WHERE outcome_at IS NULL;
CREATE INDEX IF NOT EXISTS r360_actions_ws_idx ON public.r360_actions (workspace_id, entity_type, kind);

CREATE TABLE IF NOT EXISTS public.r360_action_learned (
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  entity_type text NOT NULL,
  kind text NOT NULL,
  n int NOT NULL,
  n_up int NOT NULL,
  avg_uplift numeric NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, entity_type, kind)
);

ALTER TABLE public.r360_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r360_action_learned ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.r360_actions, public.r360_action_learned FROM PUBLIC, anon;
GRANT ALL ON public.r360_actions, public.r360_action_learned TO service_role;
GRANT SELECT ON public.r360_actions, public.r360_action_learned TO authenticated;
DROP POLICY IF EXISTS r360_actions_read ON public.r360_actions;
CREATE POLICY r360_actions_read ON public.r360_actions FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()));
DROP POLICY IF EXISTS r360_action_learned_read ON public.r360_action_learned;
CREATE POLICY r360_action_learned_read ON public.r360_action_learned FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()));

-- Regista uma ação feita a partir do 360º (chamada pela ficha ao criar a tarefa)
CREATE OR REPLACE FUNCTION public.r360_record_action(p_type text, p_id uuid, p_kind text, p_label text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s record;
BEGIN
  SELECT workspace_id, score, state INTO s FROM public.r360_scores WHERE entity_type = p_type AND entity_id = p_id;
  IF s.workspace_id IS NULL OR NOT public.r360_can_see(s.workspace_id, p_type, p_id) THEN RAISE EXCEPTION 'sem acesso'; END IF;
  IF p_kind IS NULL OR length(p_kind) > 40 THEN RAISE EXCEPTION 'ação inválida'; END IF;
  INSERT INTO public.r360_actions (workspace_id, entity_type, entity_id, kind, label, created_by, score_before, state_before)
  VALUES (s.workspace_id, p_type, p_id, p_kind, left(p_label, 200), (SELECT auth.uid()), s.score, s.state);
END $$;
REVOKE ALL ON FUNCTION public.r360_record_action(text, uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.r360_record_action(text, uuid, text, text) TO authenticated;

-- ─── Ecossistema ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.r360_sharing (
  from_workspace uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  to_workspace uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  level smallint NOT NULL DEFAULT 0 CHECK (level BETWEEN 0 AND 3),
  indicators text[] NOT NULL DEFAULT '{}',
  legal_basis text,
  legal_confirmed_by uuid,
  legal_confirmed_at timestamptz,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (from_workspace, to_workspace),
  CHECK (from_workspace <> to_workspace),
  CHECK (level = 0 OR (legal_confirmed_at IS NOT NULL AND legal_confirmed_by IS NOT NULL AND length(coalesce(legal_basis, '')) >= 3))
);

CREATE TABLE IF NOT EXISTS public.r360_ecosystem_optouts (
  entity_type text NOT NULL CHECK (entity_type IN ('contact','company')),
  entity_id uuid NOT NULL,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (entity_type, entity_id)
);

ALTER TABLE public.r360_sharing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r360_ecosystem_optouts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.r360_sharing, public.r360_ecosystem_optouts FROM PUBLIC, anon;
GRANT ALL ON public.r360_sharing, public.r360_ecosystem_optouts TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.r360_sharing TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.r360_ecosystem_optouts TO authenticated;

-- Quem dá os dados decide: só owner/admin da organização de origem escreve o acordo
DROP POLICY IF EXISTS r360_sharing_read ON public.r360_sharing;
CREATE POLICY r360_sharing_read ON public.r360_sharing FOR SELECT TO authenticated
  USING (from_workspace IN (SELECT public.get_user_workspace_ids()) OR to_workspace IN (SELECT public.get_user_workspace_ids()));
DROP POLICY IF EXISTS r360_sharing_write ON public.r360_sharing;
CREATE POLICY r360_sharing_write ON public.r360_sharing FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = r360_sharing.from_workspace AND wm.user_id = (SELECT auth.uid()) AND wm.role IN ('owner','admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = r360_sharing.from_workspace AND wm.user_id = (SELECT auth.uid()) AND wm.role IN ('owner','admin'))
    AND (level = 0 OR legal_confirmed_by = (SELECT auth.uid())));

DROP POLICY IF EXISTS r360_optouts_rw ON public.r360_ecosystem_optouts;
CREATE POLICY r360_optouts_rw ON public.r360_ecosystem_optouts FOR ALL TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()))
  WITH CHECK (workspace_id IN (SELECT public.get_user_workspace_ids()) AND created_by = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.r360_norm_phone(p text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN length(regexp_replace(COALESCE(p, ''), '\D', '', 'g')) >= 9 THEN right(regexp_replace(p, '\D', '', 'g'), 9) END;
$$;
CREATE OR REPLACE FUNCTION public.r360_norm_nif(p text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  -- NIF genéricos (consumidor final, 9999…) nunca ligam pessoas
  SELECT CASE WHEN n ~ '^[0-9]{9}$' AND n NOT LIKE '9999%' AND n <> '999999990' THEN n END
  FROM (SELECT regexp_replace(COALESCE(p, ''), '\D', '', 'g') AS n) x;
$$;

-- O que outras organizações partilham sobre esta pessoa ou empresa, no nível acordado por quem dá os dados
CREATE OR REPLACE FUNCTION public.r360_ecosystem(p_type text, p_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ws uuid; v_email text; v_phone text; v_nif text;
  a record; m record; s record;
  out jsonb := '[]'::jsonb; item jsonb;
BEGIN
  IF p_type = 'contact' THEN
    SELECT workspace_id, lower(trim(email)), public.r360_norm_phone(phone), public.r360_norm_nif(tax_id)
      INTO v_ws, v_email, v_phone, v_nif FROM public.contacts WHERE id = p_id AND deleted_at IS NULL;
  ELSIF p_type = 'company' THEN
    SELECT workspace_id, lower(trim(email)), public.r360_norm_phone(phone), public.r360_norm_nif(tax_id)
      INTO v_ws, v_email, v_phone, v_nif FROM public.companies WHERE id = p_id AND deleted_at IS NULL;
  ELSE RETURN out; END IF;
  IF v_ws IS NULL OR NOT public.r360_can_see(v_ws, p_type, p_id) THEN RETURN out; END IF;
  IF EXISTS (SELECT 1 FROM public.r360_ecosystem_optouts WHERE entity_type = p_type AND entity_id = p_id) THEN RETURN out; END IF;
  IF v_email = '' THEN v_email := NULL; END IF;
  IF v_email IS NULL AND v_phone IS NULL AND v_nif IS NULL THEN RETURN out; END IF;

  FOR a IN
    SELECT sh.*, w.name AS ws_name FROM public.r360_sharing sh JOIN public.workspaces w ON w.id = sh.from_workspace
    WHERE sh.to_workspace = v_ws AND sh.level >= 1 AND sh.legal_confirmed_at IS NOT NULL
  LOOP
    SELECT x.* INTO m FROM (
      SELECT 'contact'::text AS etype, c.id, c.created_at FROM public.contacts c
      WHERE c.workspace_id = a.from_workspace AND c.deleted_at IS NULL
        AND ((v_email IS NOT NULL AND lower(trim(c.email)) = v_email)
          OR (v_nif IS NOT NULL AND public.r360_norm_nif(c.tax_id) = v_nif)
          OR (v_phone IS NOT NULL AND public.r360_norm_phone(c.phone) = v_phone))
      UNION ALL
      SELECT 'company', co.id, co.created_at FROM public.companies co
      WHERE co.workspace_id = a.from_workspace AND co.deleted_at IS NULL
        AND ((v_email IS NOT NULL AND lower(trim(co.email)) = v_email)
          OR (v_nif IS NOT NULL AND public.r360_norm_nif(co.tax_id) = v_nif))
    ) x
    WHERE NOT EXISTS (SELECT 1 FROM public.r360_ecosystem_optouts o WHERE o.entity_type = x.etype AND o.entity_id = x.id)
    ORDER BY (x.etype = p_type) DESC, x.created_at LIMIT 1;
    CONTINUE WHEN m.id IS NULL;

    item := jsonb_build_object('organization', a.ws_name, 'level', a.level,
      'since', extract(year FROM m.created_at)::int, 'kind', m.etype);
    IF a.level >= 2 THEN
      SELECT state, trend_30d, dimensions INTO s FROM public.r360_scores WHERE entity_type = m.etype AND entity_id = m.id;
      IF s.state IS NOT NULL THEN
        item := item || jsonb_build_object('state', s.state,
          'trend', CASE WHEN s.trend_30d IS NULL THEN NULL WHEN s.trend_30d >= 5 THEN 'a subir' WHEN s.trend_30d <= -5 THEN 'a descer' ELSE 'estável' END);
        IF a.level >= 3 AND cardinality(a.indicators) > 0 THEN
          item := item || jsonb_build_object('indicators', (
            SELECT COALESCE(jsonb_agg(jsonb_build_object('label', d->>'label', 'score', d->'score')), '[]'::jsonb)
            FROM jsonb_array_elements(s.dimensions) d WHERE d->>'key' = ANY(a.indicators)));
        END IF;
      END IF;
    END IF;
    out := out || item;
  END LOOP;
  RETURN out;
END $$;
REVOKE ALL ON FUNCTION public.r360_ecosystem(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.r360_ecosystem(text, uuid) TO authenticated;

-- ─── Funções revistas ────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.r360_finalize(p_workspace uuid, p_type text, p_id uuid, p_name text, p_owner uuid, p_inds jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  m record;
  v_weights jsonb;
  v_healthy int := 75;
  v_attention int := 50;
  v_dims jsonb := '[]'::jsonb;
  v_sum_w numeric := 0; v_sum_ws numeric := 0; v_sum_wc numeric := 0;
  d record;
  v_score int; v_conf numeric; v_level text; v_state text;
  v_up jsonb; v_down jsonb; v_trend int; v_verdict text; v_action jsonb;
  v_prev_state text;
  v_best jsonb;
  v_old int;
  v_label text := CASE p_type WHEN 'contact' THEN 'Contacto' WHEN 'lead' THEN 'Lead' WHEN 'seller' THEN 'Vendedor' WHEN 'manager' THEN 'Gestor de conta' ELSE 'Cliente' END;
  v_person boolean := p_type IN ('seller','manager');
BEGIN
  SELECT * INTO m FROM public.r360_models WHERE workspace_id = p_workspace AND entity_type = p_type;
  v_weights := COALESCE(m.weights, public.r360_default_weights(p_type));
  IF m.workspace_id IS NOT NULL THEN v_healthy := m.healthy_min; v_attention := m.attention_min; END IF;

  FOR d IN
    SELECT k AS dim, (v_weights->>k)::numeric AS w,
      (SELECT avg((i->>'sub')::numeric) FROM jsonb_array_elements(p_inds) i WHERE i->>'dim' = k AND i->>'sub' IS NOT NULL) AS s,
      (SELECT count(*) FILTER (WHERE i->>'sub' IS NOT NULL)::numeric / NULLIF(count(*),0) FROM jsonb_array_elements(p_inds) i WHERE i->>'dim' = k) AS c
    FROM jsonb_object_keys(v_weights) k
    ORDER BY (v_weights->>k)::numeric DESC, k
  LOOP
    v_sum_w := v_sum_w + d.w;
    v_sum_wc := v_sum_wc + d.w * COALESCE(d.c, 0);
    IF d.s IS NOT NULL THEN v_sum_ws := v_sum_ws + d.w * d.s; END IF;
    v_dims := v_dims || jsonb_build_object('key', d.dim, 'label', public.r360_dimension_label(d.dim), 'weight', d.w,
      'score', CASE WHEN d.s IS NULL THEN NULL ELSE round(d.s) END, 'coverage', round(COALESCE(d.c,0), 2),
      'indicators', (SELECT COALESCE(jsonb_agg(i), '[]'::jsonb) FROM jsonb_array_elements(p_inds) i WHERE i->>'dim' = d.dim));
  END LOOP;

  -- Peso com dados: só entra na média o que tem dados (um indicador sem dados não puxa a nota para zero)
  SELECT sum((x->>'weight')::numeric) INTO v_sum_w FROM jsonb_array_elements(v_dims) x WHERE x->>'score' IS NOT NULL;
  v_conf := CASE WHEN COALESCE((SELECT sum((v_weights->>k)::numeric) FROM jsonb_object_keys(v_weights) k), 0) = 0 THEN 0
                 ELSE v_sum_wc / (SELECT sum((v_weights->>k)::numeric) FROM jsonb_object_keys(v_weights) k) END;
  v_score := CASE WHEN COALESCE(v_sum_w, 0) = 0 THEN NULL ELSE round(v_sum_ws / v_sum_w) END;
  v_level := CASE WHEN v_conf > 0.7 THEN 'alta' WHEN v_conf >= 0.4 THEN 'media' ELSE 'baixa' END;
  v_state := CASE WHEN v_level = 'baixa' OR v_score IS NULL THEN 'sem_dados'
                  WHEN v_score >= v_healthy THEN 'saudavel' WHEN v_score >= v_attention THEN 'atencao' ELSE 'risco' END;

  -- Fatores: impacto = peso do indicador × afastamento do ponto neutro (60)
  WITH f AS (
    SELECT i, (v_weights->>(i->>'dim'))::numeric
              / (SELECT count(*) FROM jsonb_array_elements(p_inds) j WHERE j->>'dim' = i->>'dim' AND j->>'sub' IS NOT NULL)
              * ((i->>'sub')::numeric - 60) / 100 AS impact
    FROM jsonb_array_elements(p_inds) i WHERE i->>'sub' IS NOT NULL
  )
  SELECT
    COALESCE((SELECT jsonb_agg(x.i || jsonb_build_object('impact', round(x.impact, 1)) ORDER BY x.impact DESC) FROM (SELECT * FROM f WHERE (i->>'sub')::numeric >= 70 ORDER BY impact DESC LIMIT 3) x), '[]'::jsonb),
    COALESCE((SELECT jsonb_agg(x.i || jsonb_build_object('impact', round(x.impact, 1)) ORDER BY x.impact ASC) FROM (SELECT * FROM f WHERE (i->>'sub')::numeric < 50 ORDER BY impact ASC LIMIT 3) x), '[]'::jsonb)
  INTO v_up, v_down;

  SELECT s.score INTO v_old FROM public.r360_snapshots s
  WHERE s.entity_type = p_type AND s.entity_id = p_id AND s.day <= current_date - 30 AND s.score IS NOT NULL
  ORDER BY s.day DESC LIMIT 1;
  v_trend := CASE WHEN v_old IS NULL OR v_score IS NULL THEN NULL ELSE v_score - v_old END;

  v_verdict := CASE v_state
    WHEN 'sem_dados' THEN 'Pouca informação para avaliar: faltam ' || COALESCE((SELECT string_agg(lower(x->>'label'), ', ') FROM jsonb_array_elements(v_dims) x WHERE (x->>'coverage')::numeric = 0), 'dados') || '.'
    WHEN 'saudavel' THEN v_label || CASE WHEN p_type = 'lead' THEN ' quente' WHEN v_person THEN ' com bom desempenho' ELSE ' saudável' END || COALESCE(': ' || public.r360_lcfirst(v_up->0->>'text'), '') || '.'
    WHEN 'atencao' THEN v_label || CASE WHEN p_type = 'lead' THEN ' morna' WHEN v_person THEN ' a acompanhar' ELSE ' a precisar de atenção' END || COALESCE(': ' || public.r360_lcfirst(v_down->0->>'text'), '') || '.'
    ELSE v_label || CASE WHEN p_type = 'lead' THEN ' fria' WHEN v_person THEN ' a precisar de apoio' ELSE ' em risco' END || COALESCE(': ' || public.r360_lcfirst(v_down->0->>'text'), '') || '.'
  END;
  v_action := CASE
    WHEN v_state = 'sem_dados' THEN '{"kind":"contactar","label":"Registar o próximo contacto","task":"Fazer o primeiro contacto e registar no CRM"}'::jsonb
    WHEN jsonb_array_length(v_down) > 0 THEN public.r360_action_for(v_down->0->>'key', p_type) || jsonb_build_object('because', v_down->0->>'text')
    WHEN v_state = 'saudavel' AND v_person THEN '{"kind":"partilhar","label":"Partilhar o que está a resultar com a equipa","task":"Partilhar boas práticas com a equipa"}'::jsonb
    WHEN v_state = 'saudavel' AND p_type = 'lead' THEN '{"kind":"proposta","label":"Avançar para proposta","task":"Avançar a lead para proposta"}'::jsonb
    WHEN v_state = 'saudavel' THEN '{"kind":"expandir","label":"Pedir uma recomendação ou propor mais","task":"Pedir recomendação ou propor expansão"}'::jsonb
    ELSE public.r360_action_for('outro', p_type)
  END;

  -- Aprender o que funciona: entre as ações dos 3 fatores negativos, prefere a que mais subiu notas
  -- nesta organização (só com 50 ou mais casos por tipo); mostra o histórico a partir de 10 casos.
  IF v_state <> 'sem_dados' AND jsonb_array_length(v_down) > 0 THEN
    SELECT c.act INTO v_best FROM (
      SELECT public.r360_action_for(fd->>'key', p_type) || jsonb_build_object('because', fd->>'text') AS act, l.avg_uplift
      FROM jsonb_array_elements(v_down) fd
      JOIN public.r360_action_learned l ON l.workspace_id = p_workspace AND l.entity_type = p_type
        AND l.kind = public.r360_action_for(fd->>'key', p_type)->>'kind'
      WHERE l.n >= 50 AND l.avg_uplift > 0
      ORDER BY l.avg_uplift DESC LIMIT 1) c;
    IF v_best IS NOT NULL THEN v_action := v_best; END IF;
  END IF;
  IF v_action IS NOT NULL THEN
    SELECT v_action || jsonb_build_object('learned', jsonb_build_object('n', l.n, 'n_up', l.n_up, 'uplift', round(l.avg_uplift)))
      INTO v_best FROM public.r360_action_learned l
      WHERE l.workspace_id = p_workspace AND l.entity_type = p_type AND l.kind = v_action->>'kind' AND l.n >= 10;
    IF v_best IS NOT NULL THEN v_action := v_best; END IF;
  END IF;

  SELECT state INTO v_prev_state FROM public.r360_scores WHERE entity_type = p_type AND entity_id = p_id;

  INSERT INTO public.r360_scores AS t (entity_type, entity_id, workspace_id, score, state, confidence, confidence_level, trend_30d, dimensions, factors, verdict, next_action, model, computed_at)
  VALUES (p_type, p_id, p_workspace, v_score, v_state, round(v_conf, 3), v_level, v_trend, v_dims,
          jsonb_build_object('up', v_up, 'down', v_down), v_verdict, v_action,
          jsonb_build_object('weights', v_weights, 'healthy_min', v_healthy, 'attention_min', v_attention, 'version', 1), now())
  ON CONFLICT (entity_type, entity_id) DO UPDATE SET
    workspace_id = EXCLUDED.workspace_id, score = EXCLUDED.score, state = EXCLUDED.state, confidence = EXCLUDED.confidence,
    confidence_level = EXCLUDED.confidence_level, trend_30d = EXCLUDED.trend_30d, dimensions = EXCLUDED.dimensions,
    factors = EXCLUDED.factors, verdict = EXCLUDED.verdict, next_action = EXCLUDED.next_action, model = EXCLUDED.model,
    computed_at = EXCLUDED.computed_at;

  INSERT INTO public.r360_snapshots (entity_type, entity_id, day, workspace_id, score, state, dimensions)
  VALUES (p_type, p_id, current_date, p_workspace, v_score, v_state,
          (SELECT COALESCE(jsonb_agg(x - 'indicators'), '[]'::jsonb) FROM jsonb_array_elements(v_dims) x))
  ON CONFLICT (entity_type, entity_id, day) DO UPDATE SET score = EXCLUDED.score, state = EXCLUDED.state, dimensions = EXCLUDED.dimensions;

  -- Alertas com memória: um alerta vivo por conta; depois de tratado, 30 dias de silêncio.
  IF p_type IN ('contact','company') AND v_state = 'risco' AND v_level <> 'baixa' AND COALESCE(v_prev_state, '') <> 'risco'
     AND NOT EXISTS (SELECT 1 FROM public.r360_alerts a WHERE a.entity_type = p_type AND a.entity_id = p_id AND a.kind = 'entrou_em_risco'
                     AND (a.status IN ('aberto','adiado') OR (a.status = 'tratado' AND a.handled_at > now() - interval '30 days'))) THEN
    INSERT INTO public.r360_alerts (workspace_id, entity_type, entity_id, kind, title, message, score)
    VALUES (p_workspace, p_type, p_id, 'entrou_em_risco', COALESCE(p_name, v_label) || ' entrou em risco', v_verdict, v_score)
    ON CONFLICT DO NOTHING;
    -- Sininho para o responsável, no máximo 5 por pessoa por dia
    IF p_owner IS NOT NULL AND (SELECT count(*) FROM public.admin_notifications n WHERE n.user_id = p_owner AND n.type = 'alert'
         AND n.metadata->>'source' = 'r360' AND n.created_at > now() - interval '1 day') < 5 THEN
      INSERT INTO public.admin_notifications (workspace_id, user_id, type, title, message, metadata)
      VALUES (p_workspace, p_owner, 'alert', COALESCE(p_name, v_label) || ' entrou em risco', v_verdict,
              jsonb_build_object('source', 'r360', 'entity_type', p_type, 'entity_id', p_id,
                'link', CASE p_type WHEN 'contact' THEN '/dashboard/contacts/' WHEN 'lead' THEN '/dashboard/leads/' ELSE '/dashboard/companies/' END || p_id));
    END IF;
  ELSIF v_state IN ('saudavel','atencao') THEN
    UPDATE public.r360_alerts SET status = 'resolvido', handled_at = now()
    WHERE entity_type = p_type AND entity_id = p_id AND status IN ('aberto','adiado');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.r360_nightly()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
  SELECT 'contact', c.id, c.workspace_id FROM public.contacts c WHERE c.deleted_at IS NULL AND public.r360_enabled(c.workspace_id)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
  SELECT 'company', c.id, c.workspace_id FROM public.companies c WHERE c.deleted_at IS NULL AND public.r360_enabled(c.workspace_id)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
  SELECT 'lead', l.id, l.workspace_id FROM public.leads l
  WHERE l.archived_at IS NULL AND l.status NOT IN ('completed','merged') AND public.r360_enabled(l.workspace_id)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
  SELECT 'seller', s.id, s.workspace_id FROM public.sales_reps s WHERE public.r360_enabled(s.workspace_id)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
  SELECT 'manager', m.id, m.workspace_id FROM public.workspace_members m WHERE public.r360_enabled(m.workspace_id)
  ON CONFLICT DO NOTHING;
  -- Leads que saíram (convertidas, fundidas, arquivadas): saem do painel
  DELETE FROM public.r360_scores s WHERE s.entity_type = 'lead' AND NOT EXISTS (
    SELECT 1 FROM public.leads l WHERE l.id = s.entity_id AND l.archived_at IS NULL AND l.status NOT IN ('completed','merged'));
  -- Módulo desligado: sai da fila e deixa de ser calculado (nada no CRM é alterado)
  DELETE FROM public.r360_dirty d WHERE NOT public.r360_enabled(d.workspace_id);
  -- Fotografias: diárias durante 24 meses, depois só a primeira de cada mês
  DELETE FROM public.r360_snapshots WHERE day < current_date - interval '24 months' AND extract(day FROM day) <> 1;
  -- Efeito das ações feitas há 30 dias ou mais
  UPDATE public.r360_actions a SET outcome_score = s.score, outcome_at = now()
  FROM public.r360_scores s
  WHERE a.outcome_at IS NULL AND a.created_at <= now() - interval '30 days'
    AND s.entity_type = a.entity_type AND s.entity_id = a.entity_id AND s.score IS NOT NULL;
  INSERT INTO public.r360_action_learned (workspace_id, entity_type, kind, n, n_up, avg_uplift, updated_at)
  SELECT workspace_id, entity_type, kind, count(*), count(*) FILTER (WHERE outcome_score > score_before),
         avg(outcome_score - score_before), now()
  FROM public.r360_actions WHERE outcome_score IS NOT NULL AND score_before IS NOT NULL
  GROUP BY workspace_id, entity_type, kind
  ON CONFLICT (workspace_id, entity_type, kind) DO UPDATE SET n = EXCLUDED.n, n_up = EXCLUDED.n_up,
    avg_uplift = EXCLUDED.avg_uplift, updated_at = EXCLUDED.updated_at;
  -- Adiamentos que acabaram voltam a abrir
  UPDATE public.r360_alerts SET status = 'aberto', snoozed_until = NULL WHERE status = 'adiado' AND snoozed_until <= now();
END $$;

CREATE OR REPLACE FUNCTION public.r360_compute_lead(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  l record;
  inds jsonb := '[]'::jsonb;
  v_last timestamptz; v_days numeric; v_has_conv boolean; v_in30 int; v_unans int; v_unans_conv uuid;
  v_open_opps int; v_open_value numeric; v_open_props int; v_opp uuid; v_age int;
BEGIN
  SELECT id, workspace_id, name, email, assigned_to, status, archived_at, created_at, last_contact_at,
         NULLIF(icp_fit_score, 0) AS icp, NULLIF(pare_score, 0) AS pare, NULLIF(engagement_score, 0) AS engagement,
         NULLIF(conversion_probability, 0) AS prob, ai_temperature, NULLIF(lead_score, 0) AS lscore
    INTO l FROM public.leads WHERE id = p_id;
  -- Leads convertidas, fundidas ou arquivadas saem da avaliação
  IF l.id IS NULL OR l.archived_at IS NOT NULL OR l.status IN ('completed','merged')
     OR concat_ws(' ', l.name, l.email) ~* '(mailer-daemon|mail delivery|delivery status|postmaster|no-?reply|undeliverable)' THEN
    DELETE FROM public.r360_scores WHERE entity_type = 'lead' AND entity_id = p_id;
    DELETE FROM public.r360_snapshots WHERE entity_type = 'lead' AND entity_id = p_id;
    RETURN;
  END IF;

  -- Encaixe
  -- Três medidas da mesma coisa: usa a melhor disponível (cliente ideal, depois pontuação da lead, depois PARE)
  inds := inds || public.r360_ind('encaixe', 'icp', COALESCE(l.icp, l.lscore, l.pare),
    CASE WHEN l.icp IS NOT NULL THEN 'Encaixe no cliente ideal: ' || l.icp
         WHEN l.lscore IS NOT NULL THEN 'Pontuação da lead: ' || l.lscore
         WHEN l.pare IS NOT NULL THEN 'Pontuação PARE: ' || l.pare
         ELSE 'Encaixe ainda por avaliar' END);

  -- Interesse
  SELECT count(*) > 0, max(last_message_at) INTO v_has_conv, v_last FROM public.conversations WHERE lead_id = p_id;
  IF v_has_conv THEN
    SELECT count(*) INTO v_in30 FROM public.messages m JOIN public.conversations cv ON cv.id = m.conversation_id
      WHERE cv.lead_id = p_id AND m.created_at > now() - interval '30 days' AND m.direction = 'inbound';
    SELECT count(*), (array_agg(id ORDER BY last_message_at))[1] INTO v_unans, v_unans_conv FROM public.conversations
      WHERE lead_id = p_id AND last_message_direction = 'inbound' AND last_message_at < now() - interval '24 hours'
        AND COALESCE(status, '') NOT IN ('closed','resolved','archived');
  END IF;
  inds := inds || public.r360_ind('interesse', 'mensagens_lead', CASE WHEN v_has_conv THEN public.r360_lin(v_in30, 5, 0) END,
    CASE WHEN COALESCE(v_in30, 0) = 0 THEN 'Não nos escreveu nos últimos 30 dias' ELSE 'Escreveu-nos ' || public.r360_plural(v_in30, 'vez', 'vezes') || ' nos últimos 30 dias' END);
  inds := inds || public.r360_ind('interesse', 'temperatura',
    CASE l.ai_temperature WHEN 'hot' THEN 100 WHEN 'warm' THEN 65 WHEN 'cold' THEN 20 END,
    CASE l.ai_temperature WHEN 'hot' THEN 'A IA classifica-a como quente' WHEN 'warm' THEN 'A IA classifica-a como morna' WHEN 'cold' THEN 'A IA classifica-a como fria' ELSE 'Sem classificação da IA' END);
  inds := inds || public.r360_ind('interesse', 'envolvimento', l.engagement, 'Envolvimento: ' || COALESCE(l.engagement::text, '—'));

  -- Rapidez (a nossa)
  v_last := greatest(v_last, l.last_contact_at,
    (SELECT max(updated_at) FROM public.tasks WHERE related_type = 'lead' AND related_id = p_id AND status = 'completed'));
  v_days := CASE WHEN v_last IS NULL THEN NULL ELSE extract(epoch FROM now() - v_last) / 86400 END;
  inds := inds || public.r360_ind('rapidez', 'dias_sem_contacto_lead',
    CASE WHEN v_last IS NULL THEN public.r360_lin(extract(epoch FROM now() - l.created_at) / 86400, 1, 14) ELSE public.r360_lin(v_days, 2, 30) END,
    CASE WHEN v_last IS NULL THEN 'Ainda sem contacto, criada há ' || floor(extract(epoch FROM now() - l.created_at) / 86400) || ' dias'
         WHEN v_days < 1 THEN 'Contacto hoje' ELSE 'Último contacto há ' || floor(v_days) || ' dias' END);
  inds := inds || public.r360_ind('rapidez', 'sem_resposta', CASE WHEN v_has_conv THEN 100 - 50 * v_unans END,
    CASE WHEN COALESCE(v_unans, 0) = 0 THEN 'Nenhuma conversa à espera de resposta' ELSE public.r360_plural(v_unans, 'conversa', 'conversas') || ' à espera da nossa resposta há mais de 24 h' END,
    CASE WHEN v_unans_conv IS NOT NULL THEN jsonb_build_object('type','conversation','id',v_unans_conv) END);

  -- Intenção
  SELECT count(*) FILTER (WHERE status = 'open'), COALESCE(sum(value) FILTER (WHERE status = 'open'), 0),
         (array_agg(id) FILTER (WHERE status = 'open'))[1]
    INTO v_open_opps, v_open_value, v_opp FROM public.opportunities WHERE lead_id = p_id;
  SELECT count(*) INTO v_open_props FROM public.proposals WHERE lead_id = p_id AND status IN ('published','active','sent','viewed');
  inds := inds || public.r360_ind('intencao', 'intencao_lead',
    CASE WHEN v_open_props > 0 THEN 100 WHEN v_open_opps > 0 AND v_open_value > 0 THEN 90 WHEN v_open_opps > 0 THEN 70
         WHEN EXISTS (SELECT 1 FROM public.opportunities WHERE lead_id = p_id) THEN 30 ELSE 35 END,
    CASE WHEN v_open_props > 0 THEN public.r360_plural(v_open_props, 'proposta enviada', 'propostas enviadas')
         WHEN v_open_opps > 0 THEN public.r360_plural(v_open_opps, 'oportunidade aberta', 'oportunidades abertas') || CASE WHEN v_open_value > 0 THEN ', ' || public.r360_eur(v_open_value) ELSE '' END
         ELSE 'Sem oportunidade nem proposta' END,
    CASE WHEN v_opp IS NOT NULL THEN jsonb_build_object('type','opportunity','id',v_opp) END);
  inds := inds || public.r360_ind('intencao', 'probabilidade', l.prob, 'Probabilidade de conversão: ' || COALESCE(l.prob::text || '%', '—'));

  -- Frescura
  v_age := floor(extract(epoch FROM now() - l.created_at) / 86400);
  inds := inds || public.r360_ind('frescura', 'idade_lead', public.r360_lin(v_age, 14, 180),
    CASE WHEN v_age = 0 THEN 'Lead de hoje' ELSE 'Lead com ' || public.r360_plural(v_age, 'dia', 'dias') END);

  PERFORM public.r360_finalize(l.workspace_id, 'lead', p_id, l.name, l.assigned_to, inds);
END $$;

-- Respostas automáticas de email que já tinham nota saem do painel
DELETE FROM public.r360_scores s USING public.leads l
WHERE s.entity_type = 'lead' AND l.id = s.entity_id
  AND concat_ws(' ', l.name, l.email) ~* '(mailer-daemon|mail delivery|delivery status|postmaster|no-?reply|undeliverable)';
