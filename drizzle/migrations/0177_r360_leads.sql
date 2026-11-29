-- Cliente 360º: leads como terceira avaliação, empresas = clientes, e afinações da fase 1.
-- - Leads: encaixe, interesse, rapidez, intenção e frescura (sem alertas; convertidas/arquivadas saem).
-- - Oportunidades de 0 € deixam de contar como valor pleno; textos sem «(s)».
-- - Relação do contacto conta compras e tarefas concluídas; última compra registada no contacto quando não há faturas.

ALTER TABLE public.r360_models DROP CONSTRAINT IF EXISTS r360_models_entity_type_check;
ALTER TABLE public.r360_models ADD CONSTRAINT r360_models_entity_type_check CHECK (entity_type IN ('contact','company','lead'));
ALTER TABLE public.r360_scores DROP CONSTRAINT IF EXISTS r360_scores_entity_type_check;
ALTER TABLE public.r360_scores ADD CONSTRAINT r360_scores_entity_type_check CHECK (entity_type IN ('contact','company','lead'));
ALTER TABLE public.r360_dirty DROP CONSTRAINT IF EXISTS r360_dirty_entity_type_check;
ALTER TABLE public.r360_dirty ADD CONSTRAINT r360_dirty_entity_type_check CHECK (entity_type IN ('contact','company','lead'));

CREATE OR REPLACE FUNCTION public.r360_can_see(p_workspace uuid, p_type text, p_id uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.workspace_members WHERE workspace_id = p_workspace AND user_id = v_uid) THEN
    RETURN false;
  END IF;
  IF public.r360_sees_all(p_workspace) THEN RETURN true; END IF;
  IF p_type = 'contact' THEN
    RETURN EXISTS (SELECT 1 FROM public.contacts WHERE id = p_id AND workspace_id = p_workspace AND assigned_to = v_uid);
  END IF;
  IF p_type = 'lead' THEN
    RETURN EXISTS (SELECT 1 FROM public.leads WHERE id = p_id AND workspace_id = p_workspace AND assigned_to = v_uid);
  END IF;
  RETURN EXISTS (SELECT 1 FROM public.companies WHERE id = p_id AND workspace_id = p_workspace AND assigned_to = v_uid)
      OR EXISTS (SELECT 1 FROM public.contacts WHERE company_id = p_id AND workspace_id = p_workspace AND assigned_to = v_uid);
END $$;

CREATE OR REPLACE FUNCTION public.r360_my_entities()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.contacts WHERE assigned_to = (SELECT auth.uid())
  UNION SELECT id FROM public.companies WHERE assigned_to = (SELECT auth.uid())
  UNION SELECT company_id FROM public.contacts WHERE assigned_to = (SELECT auth.uid()) AND company_id IS NOT NULL
  UNION SELECT id FROM public.leads WHERE assigned_to = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.r360_mark_dirty()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r jsonb := to_jsonb(COALESCE(NEW, OLD));
  v_ws uuid := NULLIF(r->>'workspace_id','')::uuid;
  v_contact uuid;
  v_company uuid;
  v_lead uuid;
BEGIN
  IF v_ws IS NULL OR NOT public.r360_enabled(v_ws) THEN RETURN NULL; END IF;
  IF TG_TABLE_NAME = 'contacts' THEN
    v_contact := (r->>'id')::uuid;
    v_company := NULLIF(r->>'company_id','')::uuid;
  ELSIF TG_TABLE_NAME = 'companies' THEN
    v_company := (r->>'id')::uuid;
  ELSIF TG_TABLE_NAME = 'leads' THEN
    v_lead := (r->>'id')::uuid;
  ELSIF TG_TABLE_NAME = 'messages' THEN
    SELECT c.contact_id, c.company_id, c.lead_id INTO v_contact, v_company, v_lead FROM public.conversations c WHERE c.id = NULLIF(r->>'conversation_id','')::uuid;
  ELSIF TG_TABLE_NAME = 'tasks' THEN
    IF r->>'related_type' = 'contact' THEN v_contact := NULLIF(r->>'related_id','')::uuid;
    ELSIF r->>'related_type' = 'company' THEN v_company := NULLIF(r->>'related_id','')::uuid;
    ELSIF r->>'related_type' = 'lead' THEN v_lead := NULLIF(r->>'related_id','')::uuid; END IF;
  ELSE
    v_contact := NULLIF(r->>'contact_id','')::uuid;
    v_company := NULLIF(r->>'company_id','')::uuid;
    v_lead := NULLIF(r->>'lead_id','')::uuid;
  END IF;
  IF v_contact IS NOT NULL THEN PERFORM public.r360_enqueue('contact', v_contact, v_ws); END IF;
  IF v_company IS NOT NULL THEN PERFORM public.r360_enqueue('company', v_company, v_ws); END IF;
  IF v_lead IS NOT NULL THEN PERFORM public.r360_enqueue('lead', v_lead, v_ws); END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL; -- o 360º nunca pode bloquear uma escrita no CRM
END $$;

CREATE OR REPLACE FUNCTION public.r360_default_weights(p_type text)
RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_type
    WHEN 'contact' THEN '{"relacao":25,"valor":25,"compra":20,"satisfacao":15,"risco_financeiro":15}'::jsonb
    WHEN 'lead' THEN '{"encaixe":25,"interesse":25,"rapidez":20,"intencao":20,"frescura":10}'::jsonb
    ELSE '{"saude_contactos":25,"valor_conta":25,"cobertura":20,"expansao":15,"risco":15}'::jsonb
  END;
$$;

CREATE OR REPLACE FUNCTION public.r360_dimension_label(p_key text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_key
    WHEN 'relacao' THEN 'Relação' WHEN 'valor' THEN 'Valor' WHEN 'compra' THEN 'Compra'
    WHEN 'satisfacao' THEN 'Satisfação' WHEN 'risco_financeiro' THEN 'Risco financeiro'
    WHEN 'saude_contactos' THEN 'Saúde dos contactos' WHEN 'valor_conta' THEN 'Valor da conta'
    WHEN 'cobertura' THEN 'Cobertura' WHEN 'expansao' THEN 'Expansão' WHEN 'risco' THEN 'Risco'
    WHEN 'encaixe' THEN 'Encaixe' WHEN 'interesse' THEN 'Interesse' WHEN 'rapidez' THEN 'Rapidez'
    WHEN 'intencao' THEN 'Intenção' WHEN 'frescura' THEN 'Frescura'
    ELSE p_key END;
$$;

CREATE OR REPLACE FUNCTION public.r360_lcfirst(t text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN t IS NULL THEN NULL ELSE lower(left(t, 1)) || substr(t, 2) END;
$$;

CREATE OR REPLACE FUNCTION public.r360_plural(n numeric, one text, many text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT n || ' ' || CASE WHEN n = 1 THEN one ELSE many END;
$$;

CREATE OR REPLACE FUNCTION public.r360_action_for(p_key text, p_type text)
RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN p_key IN ('dias_sem_contacto','mensagens_30d','contactos_ativos') THEN '{"kind":"contactar","label":"Contactar hoje","task":"Retomar o contacto"}'::jsonb
    WHEN p_key = 'sem_resposta' THEN '{"kind":"responder","label":"Responder à conversa pendente","task":"Responder à conversa pendente"}'::jsonb
    WHEN p_key IN ('faturas_vencidas','dias_pagamento') THEN '{"kind":"cobrar","label":"Lembrar a fatura vencida","task":"Lembrar o pagamento da fatura vencida"}'::jsonb
    WHEN p_key IN ('ciclo_compra','tendencia_90d','faturacao_12m','crescimento') THEN '{"kind":"propor","label":"Propor nova compra","task":"Preparar proposta de nova compra"}'::jsonb
    WHEN p_key IN ('tickets_abertos','avaliacao_suporte','sentimento') THEN '{"kind":"resolver","label":"Resolver o que o incomoda","task":"Ligar para perceber e resolver a insatisfação"}'::jsonb
    WHEN p_key = 'renovacoes' THEN '{"kind":"renovar","label":"Preparar a renovação","task":"Preparar a renovação"}'::jsonb
    WHEN p_key IN ('contactos_parados','saude_media') THEN '{"kind":"contactar","label":"Reativar os contactos parados","task":"Reativar os contactos parados da conta"}'::jsonb
    WHEN p_key IN ('dias_sem_contacto_lead','temperatura','mensagens_lead') THEN '{"kind":"contactar","label":"Contactar hoje","task":"Contactar a lead"}'::jsonb
    WHEN p_key IN ('intencao_lead','probabilidade') THEN '{"kind":"proposta","label":"Enviar proposta","task":"Preparar e enviar proposta"}'::jsonb
    WHEN p_key IN ('idade_lead') THEN '{"kind":"qualificar","label":"Qualificar ou arquivar","task":"Qualificar a lead ou arquivar"}'::jsonb
    WHEN p_key IN ('icp','pare') THEN '{"kind":"qualificar","label":"Confirmar se encaixa","task":"Confirmar se a lead encaixa no cliente ideal"}'::jsonb
    WHEN p_key = 'oportunidades' THEN '{"kind":"oportunidade","label":"Abrir uma oportunidade","task":"Identificar uma nova oportunidade"}'::jsonb
    ELSE '{"kind":"rever","label":"Rever a conta","task":"Rever a conta"}'::jsonb
  END;
$$;

CREATE OR REPLACE FUNCTION public.r360_finalize(p_workspace uuid, p_type text, p_id uuid, p_name text, p_owner uuid, p_inds jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
  v_old int;
  v_label text := CASE p_type WHEN 'contact' THEN 'Contacto' WHEN 'lead' THEN 'Lead' ELSE 'Cliente' END;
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
    WHEN 'saudavel' THEN v_label || CASE WHEN p_type = 'lead' THEN ' quente' ELSE ' saudável' END || COALESCE(': ' || public.r360_lcfirst(v_up->0->>'text'), '') || '.'
    WHEN 'atencao' THEN v_label || CASE WHEN p_type = 'lead' THEN ' morna' ELSE ' a precisar de atenção' END || COALESCE(': ' || public.r360_lcfirst(v_down->0->>'text'), '') || '.'
    ELSE v_label || CASE WHEN p_type = 'lead' THEN ' fria' ELSE ' em risco' END || COALESCE(': ' || public.r360_lcfirst(v_down->0->>'text'), '') || '.'
  END;
  v_action := CASE
    WHEN v_state = 'sem_dados' THEN '{"kind":"contactar","label":"Registar o próximo contacto","task":"Fazer o primeiro contacto e registar no CRM"}'::jsonb
    WHEN jsonb_array_length(v_down) > 0 THEN public.r360_action_for(v_down->0->>'key', p_type) || jsonb_build_object('because', v_down->0->>'text')
    WHEN v_state = 'saudavel' AND p_type = 'lead' THEN '{"kind":"proposta","label":"Avançar para proposta","task":"Avançar a lead para proposta"}'::jsonb
    WHEN v_state = 'saudavel' THEN '{"kind":"expandir","label":"Pedir uma recomendação ou propor mais","task":"Pedir recomendação ou propor expansão"}'::jsonb
    ELSE public.r360_action_for('outro', p_type)
  END;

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
  IF p_type <> 'lead' AND v_state = 'risco' AND v_level <> 'baixa' AND COALESCE(v_prev_state, '') <> 'risco'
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

CREATE OR REPLACE FUNCTION public.r360_compute_contact(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c record;
  inds jsonb := '[]'::jsonb;
  v_last timestamptz; v_days numeric; v_has_conv boolean; v_msgs int; v_unans int; v_unans_conv uuid;
  v_rev12 numeric; v_ref numeric; v_open_opps int; v_open_value numeric; v_has_opps boolean;
  v_inv_count int; v_last_buy date; v_gap numeric; v_rev90 numeric; v_rev_prev90 numeric; v_last_inv uuid;
  v_has_tickets boolean; v_open_tickets int; v_rating numeric; v_ticket uuid; v_sent numeric; v_sent_n int;
  v_overdue int; v_overdue_inv uuid; v_paydays numeric; v_overdue_days int;
BEGIN
  SELECT id, workspace_id, name, assigned_to, last_contact_at, last_email_at, last_call_at, icp_fit_score
    INTO c FROM public.contacts WHERE id = p_id AND deleted_at IS NULL;
  IF c.id IS NULL THEN
    DELETE FROM public.r360_scores WHERE entity_type = 'contact' AND entity_id = p_id;
    DELETE FROM public.r360_snapshots WHERE entity_type = 'contact' AND entity_id = p_id;
    DELETE FROM public.r360_alerts WHERE entity_type = 'contact' AND entity_id = p_id;
    RETURN;
  END IF;

  -- Relação
  SELECT max(last_message_at), count(*) > 0 INTO v_last, v_has_conv FROM public.conversations WHERE contact_id = p_id;
  v_last := greatest(v_last, c.last_contact_at, c.last_email_at, c.last_call_at,
    (SELECT max(issue_date)::timestamptz FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed')),
    (SELECT max(updated_at) FROM public.tasks WHERE related_type = 'contact' AND related_id = p_id AND status = 'completed'));
  v_days := CASE WHEN v_last IS NULL THEN NULL ELSE extract(epoch FROM now() - v_last) / 86400 END;
  inds := inds || public.r360_ind('relacao', 'dias_sem_contacto', public.r360_lin(v_days, 7, 90),
    CASE WHEN v_days IS NULL THEN 'Sem interações registadas' WHEN v_days < 1 THEN 'Interação hoje' WHEN floor(v_days) = 1 THEN 'Última interação há 1 dia' ELSE 'Última interação há ' || floor(v_days) || ' dias' END);
  IF v_has_conv THEN
    SELECT count(*) INTO v_msgs FROM public.messages m JOIN public.conversations cv ON cv.id = m.conversation_id
      WHERE cv.contact_id = p_id AND m.created_at > now() - interval '30 days';
    SELECT count(*), (array_agg(id ORDER BY last_message_at))[1] INTO v_unans, v_unans_conv FROM public.conversations
      WHERE contact_id = p_id AND last_message_direction = 'inbound' AND last_message_at < now() - interval '24 hours'
        AND COALESCE(status, '') NOT IN ('closed','resolved','archived');
  END IF;
  inds := inds || public.r360_ind('relacao', 'mensagens_30d', CASE WHEN v_has_conv THEN public.r360_lin(v_msgs, 10, 0) END,
    v_msgs || ' mensagens nos últimos 30 dias');
  inds := inds || public.r360_ind('relacao', 'sem_resposta', CASE WHEN v_has_conv THEN 100 - 50 * v_unans END,
    CASE WHEN v_unans = 0 THEN 'Nenhuma conversa à espera de resposta' WHEN v_unans = 1 THEN '1 conversa à espera da nossa resposta há mais de 24 h' ELSE v_unans || ' conversas à espera da nossa resposta' END,
    CASE WHEN v_unans_conv IS NOT NULL THEN jsonb_build_object('type','conversation','id',v_unans_conv) END);

  -- Valor (faturação relativa ao 90.º percentil da organização)
  SELECT COALESCE(sum(total), 0), count(*), max(issue_date) INTO v_rev12, v_inv_count, v_last_buy
    FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed') AND issue_date >= current_date - 365;
  v_ref := public.r360_ref(c.workspace_id, 'contact');
  inds := inds || public.r360_ind('valor', 'faturacao_12m',
    CASE WHEN v_inv_count > 0 AND v_ref > 0 THEN 100 * ln(1 + v_rev12) / ln(1 + v_ref) END,
    'Faturação de ' || public.r360_eur(v_rev12) || ' em 12 meses');
  SELECT count(*) > 0, count(*) FILTER (WHERE status = 'open'), COALESCE(sum(value) FILTER (WHERE status = 'open'), 0)
    INTO v_has_opps, v_open_opps, v_open_value FROM public.opportunities WHERE contact_id = p_id;
  inds := inds || public.r360_ind('valor', 'oportunidades',
    CASE WHEN v_has_opps THEN CASE WHEN v_open_opps > 0 AND v_open_value > 0 THEN 100 WHEN v_open_opps > 0 THEN 65 ELSE 40 END END,
    CASE WHEN v_open_opps = 0 THEN 'Sem oportunidades abertas'
         ELSE public.r360_plural(v_open_opps, 'oportunidade aberta', 'oportunidades abertas') || CASE WHEN v_open_value > 0 THEN ', ' || public.r360_eur(v_open_value) ELSE ' sem valor indicado' END END);
  inds := inds || public.r360_ind('valor', 'icp', NULLIF(c.icp_fit_score, 0), 'Encaixe no cliente ideal: ' || COALESCE(NULLIF(c.icp_fit_score, 0)::text, '—'));

  -- Compra: ritmo habitual
  SELECT count(*), max(issue_date), (array_agg(id ORDER BY issue_date DESC))[1],
         CASE WHEN count(*) >= 2 THEN (max(issue_date) - min(issue_date))::numeric / (count(*) - 1) END
    INTO v_inv_count, v_last_buy, v_last_inv, v_gap
    FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed') AND issue_date >= current_date - 730;
  IF v_inv_count = 0 THEN
    SELECT last_purchase_date INTO v_last_buy FROM public.contacts WHERE id = p_id;
  END IF;
  inds := inds || public.r360_ind('compra', 'ciclo_compra',
    CASE WHEN v_inv_count = 0 AND v_last_buy IS NOT NULL THEN public.r360_lin(current_date - v_last_buy, 60, 365)
         WHEN v_inv_count = 0 THEN NULL
         WHEN v_gap IS NULL OR v_gap < 1 THEN public.r360_lin(current_date - v_last_buy, 60, 365)
         ELSE public.r360_lin((current_date - v_last_buy) / v_gap, 1, 3) END,
    CASE WHEN v_inv_count = 0 AND v_last_buy IS NOT NULL THEN 'Última compra há ' || (current_date - v_last_buy) || ' dias'
         WHEN v_inv_count = 0 THEN 'Sem compras registadas'
         WHEN v_gap IS NULL OR v_gap < 1 THEN 'Última compra há ' || (current_date - v_last_buy) || ' dias'
         ELSE 'Última compra há ' || (current_date - v_last_buy) || ' dias; costuma comprar a cada ' || round(v_gap) || ' dias' END,
    CASE WHEN v_last_inv IS NOT NULL THEN jsonb_build_object('type','invoice','id',v_last_inv) END);
  SELECT COALESCE(sum(total) FILTER (WHERE issue_date >= current_date - 90), 0),
         COALESCE(sum(total) FILTER (WHERE issue_date < current_date - 90 AND issue_date >= current_date - 180), 0)
    INTO v_rev90, v_rev_prev90 FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed') AND issue_date >= current_date - 180;
  inds := inds || public.r360_ind('compra', 'tendencia_90d',
    CASE WHEN v_rev_prev90 > 0 THEN public.r360_lin(v_rev90 / v_rev_prev90, 1.1, 0.3) WHEN v_rev90 > 0 THEN 100 END,
    CASE WHEN v_rev_prev90 > 0 THEN 'Compras dos últimos 90 dias a ' || round(100 * v_rev90 / v_rev_prev90) || '% dos 90 anteriores' ELSE 'Compras a começar nos últimos 90 dias' END);

  -- Satisfação
  IF to_regclass('public.support_tickets') IS NOT NULL THEN
    SELECT count(*) > 0, count(*) FILTER (WHERE status::text NOT IN ('closed','resolved')),
           avg(satisfaction_rating) FILTER (WHERE satisfaction_rating IS NOT NULL AND created_at > now() - interval '365 days'),
           (array_agg(id ORDER BY created_at) FILTER (WHERE status::text NOT IN ('closed','resolved')))[1]
      INTO v_has_tickets, v_open_tickets, v_rating, v_ticket FROM public.support_tickets WHERE contact_id = p_id;
  END IF;
  inds := inds || public.r360_ind('satisfacao', 'tickets_abertos', CASE WHEN v_has_tickets THEN 100 - 34 * v_open_tickets END,
    CASE WHEN COALESCE(v_open_tickets, 0) = 0 THEN 'Sem pedidos de suporte por resolver' ELSE public.r360_plural(v_open_tickets, 'pedido de suporte por resolver', 'pedidos de suporte por resolver') END,
    CASE WHEN v_ticket IS NOT NULL THEN jsonb_build_object('type','ticket','id',v_ticket) END);
  inds := inds || public.r360_ind('satisfacao', 'avaliacao_suporte', CASE WHEN v_rating IS NOT NULL THEN (v_rating - 1) / 4 * 100 END,
    'Avaliação do suporte: ' || COALESCE(round(v_rating, 1)::text || ' em 5', '—'));
  SELECT avg(CASE ai_sentiment WHEN 'positive' THEN 100 WHEN 'neutral' THEN 60 WHEN 'negative' THEN 0 END), count(ai_sentiment)
    INTO v_sent, v_sent_n FROM public.conversations WHERE contact_id = p_id AND ai_sentiment IN ('positive','neutral','negative') AND last_message_at > now() - interval '90 days';
  inds := inds || public.r360_ind('satisfacao', 'sentimento', CASE WHEN v_sent_n > 0 THEN v_sent END,
    CASE WHEN v_sent IS NULL THEN 'Sem conversas analisadas' WHEN v_sent >= 70 THEN 'Conversas recentes em tom positivo' WHEN v_sent >= 40 THEN 'Conversas recentes em tom neutro' ELSE 'Conversas recentes em tom negativo' END);

  -- Risco financeiro
  SELECT count(*) FILTER (WHERE status = 'overdue' OR (status = 'sent' AND due_date < current_date AND COALESCE(amount_paid, 0) < total)),
         (array_agg(id ORDER BY due_date) FILTER (WHERE status = 'overdue' OR (status = 'sent' AND due_date < current_date AND COALESCE(amount_paid, 0) < total)))[1],
         current_date - min(due_date) FILTER (WHERE status = 'overdue' OR (status = 'sent' AND due_date < current_date AND COALESCE(amount_paid, 0) < total)),
         avg(GREATEST(0, paid_at::date - issue_date)) FILTER (WHERE paid_at IS NOT NULL AND issue_date >= current_date - 365)
    INTO v_overdue, v_overdue_inv, v_overdue_days, v_paydays
    FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed');
  inds := inds || public.r360_ind('risco_financeiro', 'faturas_vencidas',
    CASE WHEN EXISTS (SELECT 1 FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed')) THEN CASE WHEN v_overdue = 0 THEN 100 ELSE least(100 - 34 * v_overdue, public.r360_lin(v_overdue_days, 0, 120)) END END,
    CASE WHEN v_overdue = 0 THEN 'Sem faturas vencidas' WHEN v_overdue = 1 THEN '1 fatura vencida há ' || v_overdue_days || ' dias' ELSE v_overdue || ' faturas vencidas, a mais antiga há ' || v_overdue_days || ' dias' END,
    CASE WHEN v_overdue_inv IS NOT NULL THEN jsonb_build_object('type','invoice','id',v_overdue_inv) END);
  inds := inds || public.r360_ind('risco_financeiro', 'dias_pagamento', public.r360_lin(v_paydays, 30, 90),
    'Paga em média em ' || COALESCE(round(v_paydays)::text || ' dias', '—'));

  PERFORM public.r360_finalize(c.workspace_id, 'contact', p_id, c.name, c.assigned_to, inds);
END $$;

CREATE OR REPLACE FUNCTION public.r360_compute_company(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  co record;
  inds jsonb := '[]'::jsonb;
  v_avg numeric; v_n_scored int; v_worst uuid;
  v_rev12 numeric; v_rev_prev numeric; v_ref numeric; v_has_inv boolean; v_open_props int;
  v_contacts int; v_active int; v_stale int; v_stale_id uuid;
  v_has_opps boolean; v_open_opps int; v_won int;
  v_overdue int; v_overdue_inv uuid; v_renew int; v_renew_opp uuid; v_overdue_days int;
BEGIN
  SELECT id, workspace_id, name, assigned_to INTO co FROM public.companies WHERE id = p_id AND deleted_at IS NULL;
  IF co.id IS NULL THEN
    DELETE FROM public.r360_scores WHERE entity_type = 'company' AND entity_id = p_id;
    DELETE FROM public.r360_snapshots WHERE entity_type = 'company' AND entity_id = p_id;
    DELETE FROM public.r360_alerts WHERE entity_type = 'company' AND entity_id = p_id;
    RETURN;
  END IF;

  -- Saúde dos contactos (nota média dos contactos com dados suficientes)
  SELECT avg(s.score), count(s.score), (array_agg(s.entity_id ORDER BY s.score))[1] INTO v_avg, v_n_scored, v_worst
    FROM public.r360_scores s JOIN public.contacts ct ON ct.id = s.entity_id
    WHERE s.entity_type = 'contact' AND ct.company_id = p_id AND ct.deleted_at IS NULL AND s.state <> 'sem_dados';
  inds := inds || public.r360_ind('saude_contactos', 'saude_media', v_avg,
    CASE WHEN v_n_scored = 0 THEN 'Nenhum contacto com dados suficientes' ELSE 'Nota média de ' || public.r360_plural(v_n_scored, 'contacto', 'contactos') || ': ' || round(v_avg) END,
    CASE WHEN v_worst IS NOT NULL THEN jsonb_build_object('type','contact','id',v_worst) END);

  -- Valor da conta
  SELECT count(*) > 0,
         COALESCE(sum(total) FILTER (WHERE issue_date >= current_date - 365), 0),
         COALESCE(sum(total) FILTER (WHERE issue_date < current_date - 365), 0)
    INTO v_has_inv, v_rev12, v_rev_prev
    FROM public.invoices i
    WHERE (i.company_id = p_id OR i.contact_id IN (SELECT id FROM public.contacts WHERE company_id = p_id))
      AND i.status NOT IN ('draft','cancelled','failed') AND i.issue_date >= current_date - 730;
  v_ref := public.r360_ref(co.workspace_id, 'company');
  inds := inds || public.r360_ind('valor_conta', 'faturacao_12m',
    CASE WHEN v_has_inv AND COALESCE(v_ref, 0) > 0 THEN 100 * ln(1 + v_rev12) / ln(1 + greatest(v_ref, v_rev12)) WHEN v_has_inv THEN CASE WHEN v_rev12 > 0 THEN 70 ELSE 0 END END,
    'Faturação de ' || public.r360_eur(v_rev12) || ' em 12 meses');
  inds := inds || public.r360_ind('valor_conta', 'crescimento',
    CASE WHEN v_rev_prev > 0 THEN public.r360_lin(v_rev12 / v_rev_prev, 1.2, 0.5) END,
    CASE WHEN v_rev_prev > 0 AND v_rev12 >= 2 * v_rev_prev THEN 'Faturação mais do dobro do ano anterior'
         WHEN v_rev_prev > 0 THEN 'Faturação a ' || round(100 * v_rev12 / v_rev_prev) || '% do ano anterior' ELSE 'Sem ano anterior para comparar' END);
  SELECT count(*) INTO v_open_props FROM public.proposals WHERE company_id = p_id AND status IN ('published','active','sent','viewed');
  inds := inds || public.r360_ind('valor_conta', 'propostas', CASE WHEN v_open_props > 0 THEN 100 END,
    public.r360_plural(v_open_props, 'proposta em aberto', 'propostas em aberto'));

  -- Cobertura: dependemos de uma só pessoa?
  SELECT count(*),
         count(*) FILTER (WHERE greatest(last_contact_at, last_email_at, last_call_at) > now() - interval '60 days'),
         count(*) FILTER (WHERE greatest(last_contact_at, last_email_at, last_call_at) IS NULL OR greatest(last_contact_at, last_email_at, last_call_at) <= now() - interval '60 days'),
         (array_agg(id) FILTER (WHERE greatest(last_contact_at, last_email_at, last_call_at) <= now() - interval '60 days'))[1]
    INTO v_contacts, v_active, v_stale, v_stale_id
    FROM public.contacts WHERE company_id = p_id AND deleted_at IS NULL;
  inds := inds || public.r360_ind('cobertura', 'contactos_ativos',
    CASE WHEN v_contacts > 0 THEN CASE v_active WHEN 0 THEN 0 WHEN 1 THEN 40 WHEN 2 THEN 70 ELSE 100 END END,
    CASE WHEN v_contacts = 0 THEN 'Sem contactos na empresa' WHEN v_active = 1 THEN 'Só 1 contacto ativo nos últimos 60 dias' ELSE public.r360_plural(v_active, 'contacto ativo', 'contactos ativos') || ' nos últimos 60 dias' END);
  inds := inds || public.r360_ind('cobertura', 'contactos_parados',
    CASE WHEN v_contacts > 0 THEN 100 * (1 - v_stale::numeric / v_contacts) END,
    v_stale || ' de ' || public.r360_plural(v_contacts, 'contacto', 'contactos') || ' sem relação há mais de 60 dias',
    CASE WHEN v_stale_id IS NOT NULL THEN jsonb_build_object('type','contact','id',v_stale_id) END);

  -- Expansão
  SELECT count(*) > 0, count(*) FILTER (WHERE status = 'open'), count(*) FILTER (WHERE status = 'won')
    INTO v_has_opps, v_open_opps, v_won FROM public.opportunities WHERE company_id = p_id;
  inds := inds || public.r360_ind('expansao', 'oportunidades',
    CASE WHEN v_has_opps THEN CASE WHEN v_open_opps > 0 THEN 100 WHEN v_won > 0 THEN 55 ELSE 30 END END,
    CASE WHEN v_open_opps > 0 THEN public.r360_plural(v_open_opps, 'oportunidade aberta', 'oportunidades abertas') ELSE 'Sem oportunidades abertas' END);

  -- Risco
  SELECT count(*) FILTER (WHERE status = 'overdue' OR (status = 'sent' AND due_date < current_date AND COALESCE(amount_paid, 0) < total)),
         (array_agg(id ORDER BY due_date) FILTER (WHERE status = 'overdue' OR (status = 'sent' AND due_date < current_date AND COALESCE(amount_paid, 0) < total)))[1],
         current_date - min(due_date) FILTER (WHERE status = 'overdue' OR (status = 'sent' AND due_date < current_date AND COALESCE(amount_paid, 0) < total))
    INTO v_overdue, v_overdue_inv, v_overdue_days
    FROM public.invoices i
    WHERE (i.company_id = p_id OR i.contact_id IN (SELECT id FROM public.contacts WHERE company_id = p_id))
      AND i.status NOT IN ('draft','cancelled','failed');
  inds := inds || public.r360_ind('risco', 'faturas_vencidas', CASE WHEN v_has_inv THEN CASE WHEN v_overdue = 0 THEN 100 ELSE least(100 - 34 * v_overdue, public.r360_lin(v_overdue_days, 0, 120)) END END,
    CASE WHEN v_overdue = 0 THEN 'Sem faturas vencidas' WHEN v_overdue = 1 THEN '1 fatura vencida há ' || v_overdue_days || ' dias' ELSE v_overdue || ' faturas vencidas, a mais antiga há ' || v_overdue_days || ' dias' END,
    CASE WHEN v_overdue_inv IS NOT NULL THEN jsonb_build_object('type','invoice','id',v_overdue_inv) END);
  SELECT count(*), (array_agg(id ORDER BY renewal_date))[1] INTO v_renew, v_renew_opp FROM public.opportunities
    WHERE company_id = p_id AND renewal_date BETWEEN current_date AND current_date + 60;
  inds := inds || public.r360_ind('risco', 'renovacoes',
    CASE WHEN EXISTS (SELECT 1 FROM public.opportunities WHERE company_id = p_id AND renewal_date IS NOT NULL) THEN CASE WHEN v_renew > 0 THEN 45 ELSE 100 END END,
    CASE WHEN v_renew > 0 THEN public.r360_plural(v_renew, 'renovação', 'renovações') || ' nos próximos 60 dias' ELSE 'Sem renovações próximas' END,
    CASE WHEN v_renew_opp IS NOT NULL THEN jsonb_build_object('type','opportunity','id',v_renew_opp) END);

  PERFORM public.r360_finalize(co.workspace_id, 'company', p_id, co.name, co.assigned_to, inds);
END $$;

CREATE OR REPLACE FUNCTION public.r360_compute_lead(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  l record;
  inds jsonb := '[]'::jsonb;
  v_last timestamptz; v_days numeric; v_has_conv boolean; v_in30 int; v_unans int; v_unans_conv uuid;
  v_open_opps int; v_open_value numeric; v_open_props int; v_opp uuid; v_age int;
BEGIN
  SELECT id, workspace_id, name, assigned_to, status, archived_at, created_at, last_contact_at,
         NULLIF(icp_fit_score, 0) AS icp, NULLIF(pare_score, 0) AS pare, NULLIF(engagement_score, 0) AS engagement,
         NULLIF(conversion_probability, 0) AS prob, ai_temperature
    INTO l FROM public.leads WHERE id = p_id;
  -- Leads convertidas, fundidas ou arquivadas saem da avaliação
  IF l.id IS NULL OR l.archived_at IS NOT NULL OR l.status IN ('completed','merged') THEN
    DELETE FROM public.r360_scores WHERE entity_type = 'lead' AND entity_id = p_id;
    DELETE FROM public.r360_snapshots WHERE entity_type = 'lead' AND entity_id = p_id;
    RETURN;
  END IF;

  -- Encaixe
  inds := inds || public.r360_ind('encaixe', 'icp', l.icp, 'Encaixe no cliente ideal: ' || COALESCE(l.icp::text, '—'));
  inds := inds || public.r360_ind('encaixe', 'pare', l.pare, 'Pontuação PARE: ' || COALESCE(l.pare::text, '—'));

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
         WHEN EXISTS (SELECT 1 FROM public.opportunities WHERE lead_id = p_id) THEN 30 END,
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

CREATE OR REPLACE FUNCTION public.r360_process_dirty(p_limit int DEFAULT 300)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; n int := 0; v_company uuid;
BEGIN
  -- contactos primeiro: a nota da empresa usa a dos contactos
  FOR r IN
    DELETE FROM public.r360_dirty d
    WHERE (d.entity_type, d.entity_id) IN (
      SELECT entity_type, entity_id FROM public.r360_dirty
      ORDER BY (entity_type = 'company'), queued_at LIMIT p_limit FOR UPDATE SKIP LOCKED)
    RETURNING d.entity_type, d.entity_id, d.workspace_id
  LOOP
    BEGIN
      IF r.entity_type = 'contact' THEN
        PERFORM public.r360_compute_contact(r.entity_id);
        SELECT company_id INTO v_company FROM public.contacts WHERE id = r.entity_id;
        IF v_company IS NOT NULL THEN PERFORM public.r360_enqueue('company', v_company, r.workspace_id); END IF;
      ELSIF r.entity_type = 'lead' THEN
        PERFORM public.r360_compute_lead(r.entity_id);
      ELSE
        PERFORM public.r360_compute_company(r.entity_id);
      END IF;
      n := n + 1;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'r360 % % falhou: %', r.entity_type, r.entity_id, SQLERRM;
    END;
  END LOOP;
  RETURN n;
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
  -- Leads que saíram (convertidas, fundidas, arquivadas): saem do painel
  DELETE FROM public.r360_scores s WHERE s.entity_type = 'lead' AND NOT EXISTS (
    SELECT 1 FROM public.leads l WHERE l.id = s.entity_id AND l.archived_at IS NULL AND l.status NOT IN ('completed','merged'));
  -- Módulo desligado: sai da fila e deixa de ser calculado (nada no CRM é alterado)
  DELETE FROM public.r360_dirty d WHERE NOT public.r360_enabled(d.workspace_id);
  -- Fotografias: diárias durante 24 meses, depois só a primeira de cada mês
  DELETE FROM public.r360_snapshots WHERE day < current_date - interval '24 months' AND extract(day FROM day) <> 1;
  -- Adiamentos que acabaram voltam a abrir
  UPDATE public.r360_alerts SET status = 'aberto', snoozed_until = NULL WHERE status = 'adiado' AND snoozed_until <= now();
END $$;

CREATE OR REPLACE FUNCTION public.r360_refresh(p_type text, p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_ws uuid;
BEGIN
  IF p_type = 'contact' THEN SELECT workspace_id INTO v_ws FROM public.contacts WHERE id = p_id;
  ELSIF p_type = 'company' THEN SELECT workspace_id INTO v_ws FROM public.companies WHERE id = p_id;
  ELSIF p_type = 'lead' THEN SELECT workspace_id INTO v_ws FROM public.leads WHERE id = p_id;
  ELSE RAISE EXCEPTION 'tipo inválido'; END IF;
  IF v_ws IS NULL OR NOT public.r360_can_see(v_ws, p_type, p_id) THEN RAISE EXCEPTION 'sem acesso'; END IF;
  IF NOT public.r360_enabled(v_ws) THEN RAISE EXCEPTION 'módulo Cliente 360º não está ativo'; END IF;
  IF p_type = 'contact' THEN PERFORM public.r360_compute_contact(p_id);
  ELSIF p_type = 'lead' THEN PERFORM public.r360_compute_lead(p_id);
  ELSE PERFORM public.r360_compute_company(p_id); END IF;
END $$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['contacts','companies','leads','invoices','conversations','messages','opportunities','proposals','support_tickets','tasks'] LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('DROP TRIGGER IF EXISTS r360_mark_dirty ON public.%I', t);
      EXECUTE format('CREATE TRIGGER r360_mark_dirty AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.r360_mark_dirty()', t);
    END IF;
  END LOOP;
END $$;


REVOKE ALL ON FUNCTION public.r360_compute_lead(uuid) FROM PUBLIC, anon, authenticated;

-- Recalcula tudo (contactos, empresas e leads) nas organizações com o módulo ativo
SELECT public.r360_nightly();
