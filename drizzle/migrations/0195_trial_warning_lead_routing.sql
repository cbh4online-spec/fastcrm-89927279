-- 1. Teste dos módulos: aviso 3 dias antes do fim e aviso quando termina (sininho dos owners/admins).
-- 2. Leads que pediram contacto (formulários Meta, site, landing, funil, agendamento):
--    a base legal (consentimento), a origem e os canais ficam preenchidos no «Contacto 1:1».
--    A validação humana continua a ser um clique do utilizador.
-- 3. Distribuição automática de leads que pediram contacto pelos gestores escolhidos (rotação),
--    desligada por defeito; o gestor recebe um aviso no sininho.
-- 4. Quadro de resposta às leads: leads.first_contacted_at e lead_response_stats().

-- ─── 1. Avisos do teste ──────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.module_trials_expire()
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count int;
  r record;
BEGIN
  -- Aviso 3 dias antes (uma vez por teste)
  FOR r IN
    SELECT wm.id, wm.workspace_id, wm.trial_ends_at, mm.name, mm.slug
      FROM public.workspace_modules wm
      JOIN public.marketplace_modules mm ON mm.id = wm.module_id
     WHERE wm.status IN ('trial', 'trialing')
       AND wm.stripe_sub_id IS NULL
       AND wm.trial_ends_at > now()
       AND wm.trial_ends_at <= now() + interval '3 days'
       AND COALESCE(wm.last_alert_shown, '') NOT IN ('trial_3d', 'trial_expired')
  LOOP
    INSERT INTO public.admin_notifications (workspace_id, user_id, type, title, message, metadata)
    SELECT r.workspace_id, m.user_id, 'trial_expiring',
           'O teste de «' || r.name || '» termina ' ||
             CASE WHEN r.trial_ends_at::date = (now() AT TIME ZONE 'Europe/Lisbon')::date THEN 'hoje'
                  WHEN r.trial_ends_at - now() < interval '36 hours' THEN 'amanhã'
                  ELSE 'a ' || to_char(r.trial_ends_at AT TIME ZONE 'Europe/Lisbon', 'DD/MM') END,
           'Ative o módulo para o continuar a usar. O que criou durante o teste mantém-se.',
           jsonb_build_object('source', 'module_trial', 'module_slug', r.slug, 'trial_ends_at', r.trial_ends_at,
                              'link', '/dashboard/marketplace?module=' || r.slug)
      FROM public.workspace_members m
     WHERE m.workspace_id = r.workspace_id AND m.role::text IN ('owner', 'admin');
    UPDATE public.workspace_modules SET last_alert_shown = 'trial_3d', last_alert_at = now() WHERE id = r.id;
  END LOOP;

  CREATE TEMP TABLE IF NOT EXISTS pg_temp.mte_expired (workspace_id uuid, module_id uuid) ON COMMIT DROP;
  TRUNCATE pg_temp.mte_expired;

  WITH e AS (
    UPDATE public.workspace_modules
       SET status = 'expired', updated_at = now(), last_alert_shown = 'trial_expired', last_alert_at = now()
     WHERE status IN ('trial', 'trialing')
       AND trial_ends_at IS NOT NULL
       AND trial_ends_at < now()
       AND stripe_sub_id IS NULL
    RETURNING workspace_id, module_id
  )
  INSERT INTO pg_temp.mte_expired SELECT * FROM e;
  GET DIAGNOSTICS v_count = ROW_COUNT;

  -- Aviso de fim do teste
  INSERT INTO public.admin_notifications (workspace_id, user_id, type, title, message, metadata)
  SELECT x.workspace_id, m.user_id, 'trial_expiring',
         'O teste de «' || mm.name || '» terminou',
         'Ative o módulo para voltar a usá-lo. O que criou durante o teste não se perdeu.',
         jsonb_build_object('source', 'module_trial', 'module_slug', mm.slug, 'link', '/dashboard/marketplace?module=' || mm.slug)
    FROM pg_temp.mte_expired x
    JOIN public.marketplace_modules mm ON mm.id = x.module_id
    JOIN public.workspace_members m ON m.workspace_id = x.workspace_id AND m.role::text IN ('owner', 'admin');

  -- Desliga as funcionalidades do módulo, se nenhum outro módulo ativo as fornecer
  UPDATE public.workspace_feature_flags f
     SET enabled = false
    FROM pg_temp.mte_expired x
    JOIN public.marketplace_modules mm ON mm.id = x.module_id
   WHERE f.workspace_id = x.workspace_id
     AND jsonb_typeof(mm.manifest_json -> 'feature_flags') = 'array'
     AND f.flag_key IN (SELECT jsonb_array_elements_text(mm.manifest_json -> 'feature_flags'))
     AND NOT EXISTS (
       SELECT 1
         FROM public.workspace_modules wm2
         JOIN public.marketplace_modules mm2 ON mm2.id = wm2.module_id
        WHERE wm2.workspace_id = x.workspace_id
          AND wm2.module_id <> x.module_id
          AND wm2.status IN ('active', 'trial', 'trialing')
          AND jsonb_typeof(mm2.manifest_json -> 'feature_flags') = 'array'
          AND mm2.manifest_json -> 'feature_flags' ? f.flag_key
     );

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.module_trials_expire() FROM PUBLIC, anon, authenticated;

-- ─── Origens em que a pessoa pediu para ser contactada ───────────────────────

CREATE OR REPLACE FUNCTION public.lead_is_inbound_request(p_source text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lower(COALESCE(p_source, '')) IN ('meta_lead_ads', 'form', 'landing', 'funnel', 'public_booking', 'lead facebook');
$$;

-- ─── 3. Distribuição automática ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.lead_routing_settings (
  workspace_id uuid PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  member_user_ids uuid[] NOT NULL DEFAULT '{}',
  last_assigned_user uuid,
  notify_assignee boolean NOT NULL DEFAULT true,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.lead_routing_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.lead_routing_settings TO authenticated;
GRANT ALL ON public.lead_routing_settings TO service_role;

DROP POLICY IF EXISTS "lead_routing_settings_members_read" ON public.lead_routing_settings;
CREATE POLICY "lead_routing_settings_members_read" ON public.lead_routing_settings
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));

-- Escrita só por RPC (owner/admin), com validação dos membros
CREATE OR REPLACE FUNCTION public.save_lead_routing(p_workspace uuid, p_enabled boolean, p_members uuid[], p_notify boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_members uuid[];
BEGIN
  IF NOT public.is_super_admin(auth.uid()) AND NOT EXISTS (
    SELECT 1 FROM public.workspace_members
     WHERE workspace_id = p_workspace AND user_id = auth.uid() AND role::text IN ('owner', 'admin')
  ) THEN
    RAISE EXCEPTION 'Só o dono ou um administrador pode alterar a distribuição de leads.' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(array_agg(DISTINCT m.user_id), '{}') INTO v_members
    FROM public.workspace_members m
   WHERE m.workspace_id = p_workspace AND m.user_id = ANY (COALESCE(p_members, '{}'));

  IF p_enabled AND cardinality(v_members) = 0 THEN
    RAISE EXCEPTION 'Escolha pelo menos um gestor para receber as leads.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.lead_routing_settings (workspace_id, enabled, member_user_ids, notify_assignee, updated_by, updated_at)
  VALUES (p_workspace, p_enabled, v_members, COALESCE(p_notify, true), auth.uid(), now())
  ON CONFLICT (workspace_id) DO UPDATE SET
    enabled = EXCLUDED.enabled,
    member_user_ids = EXCLUDED.member_user_ids,
    notify_assignee = EXCLUDED.notify_assignee,
    updated_by = EXCLUDED.updated_by,
    updated_at = now();

  RETURN jsonb_build_object('enabled', p_enabled, 'members', to_jsonb(v_members));
END;
$$;

REVOKE ALL ON FUNCTION public.save_lead_routing(uuid, boolean, uuid[], boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_lead_routing(uuid, boolean, uuid[], boolean) TO authenticated;

-- Antes de gravar a lead: escolhe o próximo gestor da rotação
CREATE OR REPLACE FUNCTION public.leads_route_inbound()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  s public.lead_routing_settings%ROWTYPE;
  v_active uuid[];
  v_pos int;
  v_next uuid;
BEGIN
  IF NEW.assigned_to IS NOT NULL OR NOT public.lead_is_inbound_request(NEW.source) THEN
    RETURN NEW;
  END IF;

  SELECT * INTO s FROM public.lead_routing_settings WHERE workspace_id = NEW.workspace_id AND enabled FOR UPDATE;
  IF NOT FOUND THEN RETURN NEW; END IF;

  -- Só quem ainda é membro, pela ordem escolhida
  SELECT COALESCE(array_agg(u ORDER BY ord), '{}') INTO v_active
    FROM unnest(s.member_user_ids) WITH ORDINALITY AS t(u, ord)
   WHERE EXISTS (SELECT 1 FROM public.workspace_members m WHERE m.workspace_id = NEW.workspace_id AND m.user_id = t.u);
  IF cardinality(v_active) = 0 THEN RETURN NEW; END IF;

  v_pos := COALESCE(array_position(v_active, s.last_assigned_user), 0);
  v_next := v_active[(v_pos % cardinality(v_active)) + 1];

  NEW.assigned_to := v_next;
  UPDATE public.lead_routing_settings SET last_assigned_user = v_next WHERE workspace_id = NEW.workspace_id;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW; -- a lead entra sempre
END;
$$;

DROP TRIGGER IF EXISTS leads_route_inbound ON public.leads;
CREATE TRIGGER leads_route_inbound
  BEFORE INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_route_inbound();

-- ─── 2 + aviso ao gestor: depois de gravar a lead ────────────────────────────

CREATE OR REPLACE FUNCTION public.leads_inbound_followup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_channels text[] := '{}';
  v_form text;
  v_source_label text;
  v_notify boolean;
BEGIN
  IF NOT public.lead_is_inbound_request(NEW.source) THEN
    RETURN NEW;
  END IF;

  BEGIN
    IF NULLIF(btrim(COALESCE(NEW.email, '')), '') IS NOT NULL THEN v_channels := array_append(v_channels, 'email'); END IF;
    IF NULLIF(regexp_replace(COALESCE(NEW.phone, ''), '\D', '', 'g'), '') IS NOT NULL THEN v_channels := array_append(v_channels, 'whatsapp'); END IF;
    v_form := substring(COALESCE(NEW.notes, '') FROM 'Respostas do formulário Meta: ([^\n]+)');
    v_source_label := CASE lower(NEW.source)
      WHEN 'meta_lead_ads' THEN 'formulário Meta' || COALESCE(' «' || btrim(v_form) || '»', '')
      WHEN 'lead facebook' THEN 'formulário Meta'
      WHEN 'form' THEN 'formulário do site'
      WHEN 'landing' THEN 'landing page'
      WHEN 'funnel' THEN 'funil'
      WHEN 'public_booking' THEN 'agendamento online'
      ELSE NEW.source END;

    INSERT INTO public.outreach_validations (
      workspace_id, entity_type, entity_id, is_validated, legal_basis, consent_source, consent_recorded_at,
      allowed_channels, recipient_category, relationship_kind, notes
    ) VALUES (
      NEW.workspace_id, 'lead', NEW.id, false, 'consent',
      left('Pediu contacto através de ' || v_source_label, 500), NEW.created_at,
      v_channels, 'individual', 'new',
      'Preenchido automaticamente porque a pessoa deixou os dados para ser contactada. Confirme antes de contactar.'
    )
    ON CONFLICT (workspace_id, entity_type, entity_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  BEGIN
    IF NEW.assigned_to IS NOT NULL THEN
      SELECT notify_assignee INTO v_notify FROM public.lead_routing_settings WHERE workspace_id = NEW.workspace_id AND enabled;
      IF COALESCE(v_notify, false) THEN
        INSERT INTO public.admin_notifications (workspace_id, user_id, type, title, message, metadata)
        VALUES (NEW.workspace_id, NEW.assigned_to, 'lead',
          'Nova lead para si: ' || COALESCE(NULLIF(btrim(NEW.name), ''), NEW.email, NEW.phone, 'sem nome'),
          'Pediu contacto através de ' || COALESCE(v_source_label, NEW.source) || '. Responda o mais depressa possível.',
          jsonb_build_object('lead_id', NEW.id, 'source', NEW.source, 'routed', true));
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS leads_inbound_followup ON public.leads;
CREATE TRIGGER leads_inbound_followup
  AFTER INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_inbound_followup();

-- Leads de formulário já existentes (últimos 180 dias) sem registo no «Contacto 1:1»
INSERT INTO public.outreach_validations (
  workspace_id, entity_type, entity_id, is_validated, legal_basis, consent_source, consent_recorded_at,
  allowed_channels, recipient_category, relationship_kind, notes
)
SELECT l.workspace_id, 'lead', l.id, false, 'consent',
       left('Pediu contacto através de ' || CASE lower(l.source)
         WHEN 'meta_lead_ads' THEN 'formulário Meta' || COALESCE(' «' || btrim(substring(COALESCE(l.notes, '') FROM 'Respostas do formulário Meta: ([^\n]+)')) || '»', '')
         WHEN 'lead facebook' THEN 'formulário Meta'
         WHEN 'form' THEN 'formulário do site'
         WHEN 'landing' THEN 'landing page'
         WHEN 'funnel' THEN 'funil'
         WHEN 'public_booking' THEN 'agendamento online'
         ELSE l.source END, 500),
       l.created_at,
       ARRAY(SELECT c FROM unnest(ARRAY[
         CASE WHEN NULLIF(btrim(COALESCE(l.email, '')), '') IS NOT NULL THEN 'email' END,
         CASE WHEN NULLIF(regexp_replace(COALESCE(l.phone, ''), '\D', '', 'g'), '') IS NOT NULL THEN 'whatsapp' END
       ]) c WHERE c IS NOT NULL),
       'individual', 'new',
       'Preenchido automaticamente porque a pessoa deixou os dados para ser contactada. Confirme antes de contactar.'
  FROM public.leads l
 WHERE public.lead_is_inbound_request(l.source)
   AND l.created_at > now() - interval '180 days'
ON CONFLICT (workspace_id, entity_type, entity_id) DO NOTHING;

-- ─── 4. Quadro de resposta às leads ──────────────────────────────────────────

ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS first_contacted_at timestamptz;

CREATE OR REPLACE FUNCTION public.leads_mark_first_contact()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.first_contacted_at IS NULL
     AND COALESCE(OLD.status::text, 'new') = 'new'
     AND COALESCE(NEW.status::text, 'new') <> 'new' THEN
    NEW.first_contacted_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS leads_mark_first_contact ON public.leads;
CREATE TRIGGER leads_mark_first_contact
  BEFORE UPDATE OF status ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_mark_first_contact();

CREATE INDEX IF NOT EXISTS idx_leads_workspace_created ON public.leads (workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_lead_id ON public.conversations (lead_id) WHERE lead_id IS NOT NULL;

-- Primeiro contacto = o mais cedo entre: lead deixou de estar «Novo», primeira mensagem enviada
-- numa conversa da lead, primeira tarefa concluída da lead, primeiro envio assistido do «Contacto 1:1».
CREATE OR REPLACE FUNCTION public.lead_response_stats(p_workspace uuid, p_days int DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days int := LEAST(GREATEST(COALESCE(p_days, 30), 7), 90);
  v_from timestamptz := date_trunc('day', now() AT TIME ZONE 'Europe/Lisbon') AT TIME ZONE 'Europe/Lisbon' - make_interval(days => v_days - 1);
  v_result jsonb;
BEGIN
  IF NOT public.is_super_admin(auth.uid()) AND NOT EXISTS (
    SELECT 1 FROM public.workspace_members WHERE workspace_id = p_workspace AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Sem acesso a este workspace.' USING ERRCODE = '42501';
  END IF;

  WITH base AS (
    SELECT l.id, l.name, l.source, l.created_at, l.assigned_to, l.status::text AS status,
           public.lead_is_inbound_request(l.source) AS inbound,
           LEAST(
             l.first_contacted_at,
             (SELECT min(m.created_at) FROM public.conversations c JOIN public.messages m ON m.conversation_id = c.id
               WHERE c.lead_id = l.id AND m.direction = 'outbound'),
             (SELECT min(t.updated_at) FROM public.tasks t
               WHERE t.related_type = 'lead' AND t.related_id = l.id AND t.status = 'completed'),
             (SELECT min(e.created_at) FROM public.outreach_events e
               WHERE e.workspace_id = p_workspace AND e.entity_type = 'lead' AND e.entity_id = l.id AND e.event_type = 'assisted_send')
           ) AS first_contact
      FROM public.leads l
     WHERE l.workspace_id = p_workspace
       AND l.created_at >= v_from
       AND l.archived_at IS NULL
  ),
  b AS (
    -- Leads que já saíram de «Novo» antes de existir first_contacted_at: contactadas, sem hora conhecida
    SELECT *, (first_contact IS NULL AND status <> 'new') AS contacted_without_time
      FROM base
  ),
  days AS (
    SELECT d::date AS day
      FROM generate_series((v_from AT TIME ZONE 'Europe/Lisbon')::date, (now() AT TIME ZONE 'Europe/Lisbon')::date, interval '1 day') d
  ),
  by_day AS (
    SELECT days.day,
           count(b.id) AS total,
           count(b.id) FILTER (WHERE b.inbound) AS inbound
      FROM days
      LEFT JOIN b ON (b.created_at AT TIME ZONE 'Europe/Lisbon')::date = days.day
     GROUP BY days.day
  ),
  timed AS (
    SELECT EXTRACT(EPOCH FROM (first_contact - created_at)) / 60.0 AS minutes
      FROM b WHERE inbound AND first_contact IS NOT NULL AND first_contact >= created_at
  ),
  pending AS (
    SELECT b.id, b.name, b.source, b.created_at, b.assigned_to,
           COALESCE(NULLIF(p.full_name, ''), p.email) AS assignee_name
      FROM b
      LEFT JOIN public.profiles p ON p.user_id = b.assigned_to
     WHERE b.inbound AND b.first_contact IS NULL AND NOT b.contacted_without_time
       AND b.created_at < now() - interval '24 hours'
     ORDER BY b.created_at ASC
     LIMIT 100
  )
  SELECT jsonb_build_object(
    'days', v_days,
    'by_day', (SELECT COALESCE(jsonb_agg(jsonb_build_object('day', day, 'total', total, 'inbound', inbound) ORDER BY day), '[]') FROM by_day),
    'total', (SELECT count(*) FROM b),
    'inbound', (SELECT count(*) FROM b WHERE inbound),
    'inbound_contacted', (SELECT count(*) FROM b WHERE inbound AND (first_contact IS NOT NULL OR contacted_without_time)),
    'median_minutes', (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY minutes) FROM timed),
    'within_1h', (SELECT count(*) FROM timed WHERE minutes <= 60),
    'within_24h', (SELECT count(*) FROM timed WHERE minutes <= 1440),
    'timed', (SELECT count(*) FROM timed),
    'waiting_under_24h', (SELECT count(*) FROM b WHERE inbound AND first_contact IS NULL AND NOT contacted_without_time AND created_at >= now() - interval '24 hours'),
    'pending_over_24h_count', (SELECT count(*) FROM b WHERE inbound AND first_contact IS NULL AND NOT contacted_without_time AND created_at < now() - interval '24 hours'),
    'pending_over_24h', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'source', source, 'created_at', created_at,
        'assigned_to', assigned_to, 'assignee_name', assignee_name)), '[]') FROM pending),
    'unassigned', (SELECT count(*) FROM b WHERE inbound AND assigned_to IS NULL)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.lead_response_stats(uuid, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lead_response_stats(uuid, int) TO authenticated;
