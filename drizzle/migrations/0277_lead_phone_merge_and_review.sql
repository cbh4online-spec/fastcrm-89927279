-- ===== Tabelas =====
CREATE TABLE public.lead_merge_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  norm_phone text NOT NULL,
  principal_lead_id uuid NOT NULL,
  secondary_lead_id uuid NOT NULL,
  moved jsonb NOT NULL DEFAULT '{}'::jsonb,
  principal_before jsonb NOT NULL DEFAULT '{}'::jsonb,
  secondary_before jsonb NOT NULL DEFAULT '{}'::jsonb,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  merged_at timestamptz NOT NULL DEFAULT now(),
  undone_at timestamptz
);
CREATE INDEX lead_merge_log_ws_merged_idx ON public.lead_merge_log (workspace_id, merged_at DESC);
CREATE INDEX lead_merge_log_principal_idx ON public.lead_merge_log (principal_lead_id);
CREATE INDEX lead_merge_log_secondary_idx ON public.lead_merge_log (secondary_lead_id);
CREATE INDEX lead_merge_log_batch_idx ON public.lead_merge_log (batch_id);
GRANT SELECT ON public.lead_merge_log TO authenticated;
GRANT ALL ON public.lead_merge_log TO service_role;
ALTER TABLE public.lead_merge_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read lead merge log" ON public.lead_merge_log FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin((SELECT auth.uid()))));

CREATE TABLE public.lead_merge_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  kind text NOT NULL,
  result jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lead_merge_runs_ws_created_idx ON public.lead_merge_runs (workspace_id, created_at DESC);
GRANT ALL ON public.lead_merge_runs TO service_role;
ALTER TABLE public.lead_merge_runs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.lead_duplicate_review (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  norm_phone text NOT NULL,
  phone text,
  reason text NOT NULL,
  lead_count integer NOT NULL DEFAULT 0,
  lead_ids uuid[] NOT NULL DEFAULT '{}',
  leads jsonb NOT NULL DEFAULT '[]'::jsonb,
  decision text,
  decision_notes text,
  decided_by uuid,
  decided_at timestamptz,
  resolved_at timestamptz,
  generated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, norm_phone)
);
GRANT SELECT ON public.lead_duplicate_review TO authenticated;
GRANT ALL ON public.lead_duplicate_review TO service_role;
ALTER TABLE public.lead_duplicate_review ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read lead duplicate review" ON public.lead_duplicate_review FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin((SELECT auth.uid()))));

-- ===== Regras dos nomes =====
CREATE OR REPLACE FUNCTION public.lead_dedupe_name_norm(p_name text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
  SELECT btrim(regexp_replace(lower(public.unaccent_safe(COALESCE(p_name, ''))), '[^a-z0-9]+', ' ', 'g'))
$function$;

CREATE OR REPLACE FUNCTION public.lead_dedupe_name_generic(p_name text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
  SELECT COALESCE(p_name, '') !~ '[[:alpha:]]'
      OR public.lead_dedupe_name_norm(p_name) IN ('contacto ghl', 'ghl contact', 'contacto', 'sem nome', 'unknown', 'desconhecido')
$function$;

-- p_names: nomes normalizados, distintos, sem os genéricos.
CREATE OR REPLACE FUNCTION public.lead_dedupe_names_safe(p_names text[])
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
  SELECT COALESCE(cardinality(p_names), 0) <= 1 OR NOT EXISTS (
    SELECT 1 FROM unnest(p_names) x, unnest(p_names) y
     WHERE x < y
       AND NOT (string_to_array(x, ' ') <@ string_to_array(y, ' ') OR string_to_array(y, ' ') <@ string_to_array(x, ' '))
  )
$function$;

CREATE OR REPLACE FUNCTION public._lead_merge_require_privileged()
RETURNS void LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  IF COALESCE(auth.role(), '') = 'service_role' THEN RETURN; END IF;
  IF auth.uid() IS NOT NULL OR COALESCE(current_setting('role', true), 'none') IN ('authenticated', 'anon') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
END;
$function$;

-- ===== Classificação dos grupos =====
CREATE OR REPLACE FUNCTION public.lead_dedupe_classify(p_workspace uuid)
RETURNS TABLE(norm_phone text, lead_id uuid, lead_count integer, group_class text, review_reason text, is_principal boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH a AS (
    SELECT l.id, l.name, l.created_at, l.first_contacted_at, l.contact_paused, l.contact_pause_hard, l.is_blocked,
           public.sj_norm_phone(l.phone) AS np
      FROM public.leads l
     WHERE l.workspace_id = p_workspace AND l.archived_at IS NULL AND l.phone IS NOT NULL
  ), d AS (
    SELECT a.* FROM a WHERE a.np IN (SELECT np FROM a WHERE np IS NOT NULL GROUP BY np HAVING count(*) > 1)
  ), m AS (
    SELECT d.*,
           public.lead_dedupe_name_norm(d.name) AS nn,
           public.lead_dedupe_name_generic(d.name) AS generic,
           EXISTS (SELECT 1 FROM public.opportunities o WHERE o.lead_id = d.id) AS has_opp,
           EXISTS (SELECT 1 FROM public.task_sequence_enrollments e WHERE e.lead_id = d.id AND e.status IN ('active', 'paused')) AS has_enr,
           EXISTS (SELECT 1 FROM public.tasks t WHERE t.related_type = 'lead' AND t.related_id = d.id AND t.status = 'pending') AS has_pending,
           EXISTS (SELECT 1 FROM public.conversations c WHERE c.lead_id = d.id) AS has_conv
      FROM d
  ), r AS (
    SELECT m.*, row_number() OVER (PARTITION BY m.np
             ORDER BY m.has_opp DESC, m.has_enr DESC, m.has_pending DESC, m.has_conv DESC,
                      m.first_contacted_at DESC NULLS LAST, m.created_at ASC, m.id) AS rn
      FROM m
  ), g AS (
    SELECT r.np, count(*)::int AS n,
           COALESCE(array_agg(DISTINCT r.nn) FILTER (WHERE NOT r.generic), '{}') AS names,
           (count(DISTINCT COALESCE(r.contact_paused, false)) > 1
             OR count(DISTINCT COALESCE(r.contact_pause_hard, false)) > 1
             OR count(DISTINCT COALESCE(r.is_blocked, false)) > 1) AS pause_diff,
           (array_agg(r.id) FILTER (WHERE r.rn = 1))[1] AS principal
      FROM r GROUP BY r.np
  ), c AS (
    SELECT g.*,
           CASE
             WHEN NOT public.lead_dedupe_names_safe(g.names) THEN 'nomes_diferentes'
             WHEN g.pause_diff THEN 'pausa_ou_bloqueio_so_numa_lead'
             WHEN EXISTS (
               SELECT 1 FROM r r2 JOIN public.task_sequence_enrollments e2 ON e2.lead_id = r2.id AND e2.status IN ('active', 'paused')
                WHERE r2.np = g.np AND r2.rn > 1
                  AND NOT EXISTS (SELECT 1 FROM public.task_sequence_enrollments e1
                                   WHERE e1.lead_id = g.principal AND e1.sequence_id = e2.sequence_id AND e1.status IN ('active', 'paused'))
             ) THEN 'inscricao_ativa_noutra_lead'
           END AS reason
      FROM g
  )
  SELECT r.np, r.id, c.n, CASE WHEN c.reason IS NULL THEN 'safe' ELSE 'review' END, c.reason, (r.rn = 1)
    FROM r JOIN c ON c.np = r.np
$function$;
REVOKE EXECUTE ON FUNCTION public.lead_dedupe_classify(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lead_dedupe_classify(uuid) TO service_role;

-- ===== Fusão de um grupo =====
CREATE OR REPLACE FUNCTION public._lead_merge_apply(p_workspace uuid, p_norm_phone text, p_principal uuid, p_secondaries uuid[], p_batch uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  c_tables text[] := ARRAY['conversations','opportunities','calendar_events','crm_activities','meetings','invoices','form_submissions',
    'funnel_submissions','fastcrm_proposals','proposals','cloudtalk_calls','voice_call_logs','voice_callback_requests','marketing_events',
    'marketing_recipients','marketing_subscriptions','whatsapp_conversation_insights','whatsapp_scheduled_messages','whatsapp_campaign_recipients',
    'whatsapp_consents','whatsapp_product_shares','mymia_crm_lead_links','meta_leads','website_lead_captures','website_chat_sessions',
    'widget_conversations','client_entitlements','client_requirements','client_tickets','conversation_followups','conversation_journey',
    'conversation_sessions','inbox_action_logs','inbox_smart_alerts','product_signals','template_usage_events','campaign_attribution',
    'campaign_link_clicks','ebook_views','revenue_attribution_events','group_members','whatsapp_zapi_group_participants'];
  c_entity_tables text[] := ARRAY['entity_notes','entity_activities','entity_documents','crm_activities'];
  v_tables text[];
  v_entity_tables text[];
  p public.leads%ROWTYPE;
  s public.leads%ROWTYPE;
  v_sec uuid;
  v_t text;
  v_ids uuid[];
  v_moved jsonb;
  v_details jsonb;
  v_pb jsonb;
  v_sb jsonb;
  v_counts jsonb := '{}'::jsonb;
  v_key text;
  v_email text;
  v_tags text[];
  v_done int := 0;
BEGIN
  PERFORM public._lead_merge_require_privileged();

  SELECT COALESCE(array_agg(t), '{}') INTO v_tables FROM unnest(c_tables) t
   WHERE EXISTS (SELECT 1 FROM information_schema.columns k WHERE k.table_schema = 'public' AND k.table_name = t AND k.column_name = 'lead_id' AND k.data_type = 'uuid')
     AND EXISTS (SELECT 1 FROM information_schema.columns k WHERE k.table_schema = 'public' AND k.table_name = t AND k.column_name = 'id' AND k.data_type = 'uuid');
  SELECT COALESCE(array_agg(t), '{}') INTO v_entity_tables FROM unnest(c_entity_tables) t
   WHERE EXISTS (SELECT 1 FROM information_schema.columns k WHERE k.table_schema = 'public' AND k.table_name = t AND k.column_name = 'entity_id' AND k.data_type = 'uuid')
     AND EXISTS (SELECT 1 FROM information_schema.columns k WHERE k.table_schema = 'public' AND k.table_name = t AND k.column_name = 'entity_type')
     AND EXISTS (SELECT 1 FROM information_schema.columns k WHERE k.table_schema = 'public' AND k.table_name = t AND k.column_name = 'id' AND k.data_type = 'uuid');

  PERFORM 1 FROM public.leads WHERE id = p_principal AND workspace_id = p_workspace AND archived_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'principal_not_active'; END IF;

  FOREACH v_sec IN ARRAY p_secondaries LOOP
    SELECT * INTO s FROM public.leads WHERE id = v_sec AND workspace_id = p_workspace AND archived_at IS NULL FOR UPDATE;
    IF NOT FOUND OR v_sec = p_principal THEN CONTINUE; END IF;
    SELECT * INTO p FROM public.leads WHERE id = p_principal;
    IF public.sj_norm_phone(s.phone) IS DISTINCT FROM p_norm_phone OR public.sj_norm_phone(p.phone) IS DISTINCT FROM p_norm_phone THEN
      RAISE EXCEPTION 'phone_changed';
    END IF;

    v_moved := '{}'::jsonb;
    v_details := '{}'::jsonb;
    v_email := NULL;
    v_pb := jsonb_build_object('email', p.email, 'company_name', p.company_name, 'city', p.city, 'notes', p.notes,
      'tags', to_jsonb(p.tags), 'first_contacted_at', p.first_contacted_at, 'last_contact_at', p.last_contact_at);
    v_sb := jsonb_build_object('name', s.name, 'email', s.email, 'phone', s.phone, 'source', s.source, 'status', s.status,
      'archived_at', s.archived_at, 'archived_by', s.archived_by, 'archive_reason', s.archive_reason, 'tags', to_jsonb(s.tags));

    -- A. Sequências: a inscrição e as tarefas ligadas a ela não podem mudar de lead (regra de integridade).
    --    Tarefas pendentes dessa inscrição na secundária são canceladas e a inscrição ativa é parada
    --    (a principal tem a mesma sequência ativa, garantido pela classificação).
    WITH c AS (
      UPDATE public.tasks SET status = 'cancelled', sequence_stopped_at = COALESCE(sequence_stopped_at, now())
       WHERE workspace_id = p_workspace AND related_type = 'lead' AND related_id = v_sec
         AND status = 'pending' AND sequence_enrollment_id IS NOT NULL
      RETURNING id)
    SELECT COALESCE(array_agg(id), '{}') INTO v_ids FROM c;
    IF cardinality(v_ids) > 0 THEN
      v_details := v_details || jsonb_build_object('cancelled_tracked_tasks', to_jsonb(v_ids));
      UPDATE public.sequence_message_log SET status = 'skipped', error_message = 'Lead fundida noutra'
       WHERE workspace_id = p_workspace AND task_id = ANY(v_ids) AND status = 'scheduled';
    END IF;

    WITH e AS (
      UPDATE public.task_sequence_enrollments SET status = 'stopped', stop_reason = 'manual', stopped_at = now(), next_run_at = NULL
       WHERE workspace_id = p_workspace AND lead_id = v_sec AND status IN ('active', 'paused')
      RETURNING id)
    SELECT COALESCE(array_agg(id), '{}') INTO v_ids FROM e;
    IF cardinality(v_ids) > 0 THEN v_details := v_details || jsonb_build_object('stopped_enrollments', to_jsonb(v_ids)); END IF;

    -- B. Tarefas pendentes repetidas da mesma sequência (sem inscrição ligada): fica a da principal.
    WITH c AS (
      UPDATE public.tasks t SET status = 'cancelled'
       WHERE t.workspace_id = p_workspace AND t.related_type = 'lead' AND t.related_id = v_sec
         AND t.status = 'pending' AND t.sequence_enrollment_id IS NULL AND t.sequence_id IS NOT NULL
         AND EXISTS (SELECT 1 FROM public.tasks x WHERE x.workspace_id = p_workspace AND x.related_type = 'lead'
                      AND x.related_id = p_principal AND x.sequence_id = t.sequence_id AND x.status = 'pending')
      RETURNING t.id)
    SELECT COALESCE(array_agg(id), '{}') INTO v_ids FROM c;
    IF cardinality(v_ids) > 0 THEN v_details := v_details || jsonb_build_object('cancelled_repeated_tasks', to_jsonb(v_ids)); END IF;

    WITH mv AS (
      UPDATE public.tasks SET related_id = p_principal
       WHERE workspace_id = p_workspace AND related_type = 'lead' AND related_id = v_sec AND sequence_enrollment_id IS NULL
      RETURNING id)
    SELECT COALESCE(array_agg(id), '{}') INTO v_ids FROM mv;
    IF cardinality(v_ids) > 0 THEN v_moved := v_moved || jsonb_build_object('tasks.related_id', to_jsonb(v_ids)); END IF;

    -- C. Tabelas ligadas por lead_id
    FOREACH v_t IN ARRAY v_tables LOOP
      EXECUTE format('WITH mv AS (UPDATE public.%I SET lead_id = $1 WHERE lead_id = $2 RETURNING id) SELECT COALESCE(array_agg(id), ''{}'') FROM mv', v_t)
        INTO v_ids USING p_principal, v_sec;
      IF cardinality(v_ids) > 0 THEN v_moved := v_moved || jsonb_build_object(v_t || '.lead_id', to_jsonb(v_ids)); END IF;
    END LOOP;

    -- D. Cronologia e ligações por tipo + id
    FOREACH v_t IN ARRAY v_entity_tables LOOP
      EXECUTE format('WITH mv AS (UPDATE public.%I SET entity_id = $1 WHERE entity_type = ''lead'' AND entity_id = $2 RETURNING id) SELECT COALESCE(array_agg(id), ''{}'') FROM mv', v_t)
        INTO v_ids USING p_principal, v_sec;
      IF cardinality(v_ids) > 0 THEN v_moved := v_moved || jsonb_build_object(v_t || '.entity_id', to_jsonb(v_ids)); END IF;
    END LOOP;

    WITH mv AS (
      UPDATE public.custom_field_values v SET entity_id = p_principal
       WHERE v.entity_id = v_sec
         AND NOT EXISTS (SELECT 1 FROM public.custom_field_values x WHERE x.custom_field_id = v.custom_field_id AND x.entity_id = p_principal)
      RETURNING v.id)
    SELECT COALESCE(array_agg(id), '{}') INTO v_ids FROM mv;
    IF cardinality(v_ids) > 0 THEN v_moved := v_moved || jsonb_build_object('custom_field_values.entity_id', to_jsonb(v_ids)); END IF;

    WITH mv AS (
      UPDATE public.outreach_validations v SET entity_id = p_principal
       WHERE v.workspace_id = p_workspace AND v.entity_type = 'lead' AND v.entity_id = v_sec
         AND NOT EXISTS (SELECT 1 FROM public.outreach_validations x WHERE x.workspace_id = p_workspace AND x.entity_type = 'lead' AND x.entity_id = p_principal)
      RETURNING v.id)
    SELECT COALESCE(array_agg(id), '{}') INTO v_ids FROM mv;
    IF cardinality(v_ids) > 0 THEN v_moved := v_moved || jsonb_build_object('outreach_validations.entity_id', to_jsonb(v_ids)); END IF;

    WITH mv AS (
      UPDATE public.workspace_record_links SET target_id = p_principal
       WHERE entity_type = 'lead' AND target_id = v_sec
      RETURNING id)
    SELECT COALESCE(array_agg(id), '{}') INTO v_ids FROM mv;
    IF cardinality(v_ids) > 0 THEN v_moved := v_moved || jsonb_build_object('workspace_record_links.target_id', to_jsonb(v_ids)); END IF;

    WITH mv AS (
      UPDATE public.professional_prospecting_profiles SET converted_lead_id = p_principal WHERE converted_lead_id = v_sec RETURNING id)
    SELECT COALESCE(array_agg(id), '{}') INTO v_ids FROM mv;
    IF cardinality(v_ids) > 0 THEN v_moved := v_moved || jsonb_build_object('professional_prospecting_profiles.converted_lead_id', to_jsonb(v_ids)); END IF;

    -- E. Campos vazios da principal, etiquetas e datas de contacto
    IF NULLIF(btrim(COALESCE(p.email, '')), '') IS NULL AND NULLIF(btrim(COALESCE(s.email, '')), '') IS NOT NULL THEN
      v_email := s.email;
      UPDATE public.leads SET email = NULL WHERE id = v_sec; -- o email é único por workspace: passa para a principal
      UPDATE public.leads SET email = v_email WHERE id = p_principal;
      v_details := v_details || jsonb_build_object('email_moved', v_email);
    END IF;

    SELECT COALESCE(array_agg(q.t ORDER BY q.ord), '{}') INTO v_tags FROM (
      SELECT DISTINCT ON (lower(btrim(u.t))) u.t, u.ord
        FROM unnest(COALESCE(p.tags, '{}') || COALESCE(s.tags, '{}')) WITH ORDINALITY u(t, ord)
       WHERE btrim(COALESCE(u.t, '')) <> ''
       ORDER BY lower(btrim(u.t)), u.ord) q;
    IF v_tags IS DISTINCT FROM COALESCE(p.tags, '{}') AND cardinality(v_tags) > cardinality(COALESCE(p.tags, '{}')) THEN
      UPDATE public.leads SET tags = v_tags WHERE id = p_principal;
    END IF;

    UPDATE public.leads SET
      company_name = COALESCE(NULLIF(btrim(company_name), ''), NULLIF(btrim(s.company_name), ''), company_name),
      city = COALESCE(NULLIF(btrim(city), ''), NULLIF(btrim(s.city), ''), city),
      notes = COALESCE(NULLIF(btrim(notes), ''), NULLIF(btrim(s.notes), ''), notes),
      first_contacted_at = COALESCE(first_contacted_at, s.first_contacted_at),
      last_contact_at = GREATEST(last_contact_at, s.last_contact_at)
     WHERE id = p_principal
       AND ((NULLIF(btrim(COALESCE(company_name, '')), '') IS NULL AND NULLIF(btrim(COALESCE(s.company_name, '')), '') IS NOT NULL)
         OR (NULLIF(btrim(COALESCE(city, '')), '') IS NULL AND NULLIF(btrim(COALESCE(s.city, '')), '') IS NOT NULL)
         OR (NULLIF(btrim(COALESCE(notes, '')), '') IS NULL AND NULLIF(btrim(COALESCE(s.notes, '')), '') IS NOT NULL)
         OR (first_contacted_at IS NULL AND s.first_contacted_at IS NOT NULL)
         OR (s.last_contact_at IS NOT NULL AND (last_contact_at IS NULL OR last_contact_at < s.last_contact_at)));

    -- O que fica na secundária (histórico de sequências, que não pode mudar de lead)
    v_details := v_details || jsonb_build_object('left_on_secondary', jsonb_build_object(
      'enrollments', (SELECT count(*) FROM public.task_sequence_enrollments e WHERE e.lead_id = v_sec),
      'sequence_tasks', (SELECT count(*) FROM public.tasks t WHERE t.related_type = 'lead' AND t.related_id = v_sec),
      'sequence_messages', (SELECT count(*) FROM public.sequence_message_log m WHERE m.lead_id = v_sec)));

    -- F. Arquivar a secundária (nunca apagar)
    UPDATE public.leads SET archived_at = now(), archived_by = NULL, archive_reason = 'merged_duplicate', merged_into_lead_id = p_principal
     WHERE id = v_sec;

    INSERT INTO public.lead_merge_log (batch_id, workspace_id, norm_phone, principal_lead_id, secondary_lead_id, moved, principal_before, secondary_before, details)
    VALUES (p_batch, p_workspace, p_norm_phone, p_principal, v_sec, v_moved, v_pb, v_sb, v_details);

    v_done := v_done + 1;
    FOR v_key IN SELECT jsonb_object_keys(v_moved) LOOP
      v_counts := v_counts || jsonb_build_object(v_key, COALESCE((v_counts ->> v_key)::int, 0) + jsonb_array_length(v_moved -> v_key));
    END LOOP;
    FOR v_key IN SELECT unnest(ARRAY['cancelled_tracked_tasks', 'stopped_enrollments', 'cancelled_repeated_tasks']) LOOP
      IF v_details ? v_key THEN
        v_counts := v_counts || jsonb_build_object(v_key, COALESCE((v_counts ->> v_key)::int, 0) + jsonb_array_length(v_details -> v_key));
      END IF;
    END LOOP;
    IF v_details ? 'email_moved' THEN
      v_counts := v_counts || jsonb_build_object('email_moved', COALESCE((v_counts ->> 'email_moved')::int, 0) + 1);
    END IF;
  END LOOP;

  RETURN v_counts || jsonb_build_object('secondaries', v_done);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public._lead_merge_apply(uuid, text, uuid, uuid[], uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._lead_merge_apply(uuid, text, uuid, uuid[], uuid) TO service_role;

-- ===== Lote (com simulação revertida) =====
CREATE OR REPLACE FUNCTION public.lead_merge_safe_groups(p_workspace uuid, p_limit integer, p_dry_run boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_batch uuid := gen_random_uuid();
  g record;
  v_res jsonb;
  v_key text;
  v_totals jsonb := '{}'::jsonb;
  v_failed jsonb := '[]'::jsonb;
  v_groups int := 0;
  v_summary jsonb;
  v_before jsonb;
BEGIN
  PERFORM public._lead_merge_require_privileged();
  SELECT jsonb_build_object(
    'safe_groups', count(DISTINCT c.norm_phone) FILTER (WHERE c.group_class = 'safe'),
    'safe_leads', count(*) FILTER (WHERE c.group_class = 'safe'),
    'review_groups', count(DISTINCT c.norm_phone) FILTER (WHERE c.group_class = 'review'),
    'review_leads', count(*) FILTER (WHERE c.group_class = 'review'),
    'active_leads', (SELECT count(*) FROM public.leads WHERE workspace_id = p_workspace AND archived_at IS NULL),
    'merged_archived', (SELECT count(*) FROM public.leads WHERE workspace_id = p_workspace AND archive_reason = 'merged_duplicate'))
    INTO v_before FROM public.lead_dedupe_classify(p_workspace) c;

  BEGIN
    FOR g IN
      SELECT c.norm_phone,
             (array_agg(c.lead_id) FILTER (WHERE c.is_principal))[1] AS principal,
             array_agg(c.lead_id) FILTER (WHERE NOT c.is_principal) AS secondaries
        FROM public.lead_dedupe_classify(p_workspace) c
       WHERE c.group_class = 'safe'
       GROUP BY c.norm_phone ORDER BY c.norm_phone
       LIMIT GREATEST(COALESCE(p_limit, 100), 1)
    LOOP
      BEGIN
        v_res := public._lead_merge_apply(p_workspace, g.norm_phone, g.principal, g.secondaries, v_batch);
        v_groups := v_groups + 1;
        FOR v_key IN SELECT jsonb_object_keys(v_res) LOOP
          v_totals := v_totals || jsonb_build_object(v_key, COALESCE((v_totals ->> v_key)::int, 0) + (v_res ->> v_key)::int);
        END LOOP;
      EXCEPTION WHEN OTHERS THEN
        v_failed := v_failed || jsonb_build_object('norm_phone', g.norm_phone, 'error', SQLERRM);
      END;
    END LOOP;

    SELECT jsonb_build_object(
      'batch_id', v_batch, 'dry_run', p_dry_run, 'groups_merged', v_groups, 'totals', v_totals, 'failed', v_failed, 'before', v_before,
      'after', jsonb_build_object(
        'safe_groups', count(DISTINCT c.norm_phone) FILTER (WHERE c.group_class = 'safe'),
        'safe_leads', count(*) FILTER (WHERE c.group_class = 'safe'),
        'review_groups', count(DISTINCT c.norm_phone) FILTER (WHERE c.group_class = 'review'),
        'review_leads', count(*) FILTER (WHERE c.group_class = 'review'),
        'active_leads', (SELECT count(*) FROM public.leads WHERE workspace_id = p_workspace AND archived_at IS NULL),
        'merged_archived', (SELECT count(*) FROM public.leads WHERE workspace_id = p_workspace AND archive_reason = 'merged_duplicate')))
      INTO v_summary FROM public.lead_dedupe_classify(p_workspace) c;

    IF p_dry_run THEN
      RAISE EXCEPTION '%', v_summary::text USING ERRCODE = 'LMDRY';
    END IF;
  EXCEPTION WHEN SQLSTATE 'LMDRY' THEN
    RETURN SQLERRM::jsonb;
  END;
  RETURN v_summary;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.lead_merge_safe_groups(uuid, integer, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lead_merge_safe_groups(uuid, integer, boolean) TO service_role;

-- ===== Desfazer uma fusão =====
CREATE OR REPLACE FUNCTION public.lead_merge_undo(p_log_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  g public.lead_merge_log%ROWTYPE;
  v_key text;
  v_val jsonb;
  v_ids uuid[];
  v_n int;
  v_restored jsonb := '{}'::jsonb;
  v_notes jsonb := '[]'::jsonb;
  v_email text;
  v_task uuid;
BEGIN
  PERFORM public._lead_merge_require_privileged();
  SELECT * INTO g FROM public.lead_merge_log WHERE id = p_log_id AND undone_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'merge_log_not_found_or_already_undone'; END IF;

  -- Email que passou para a principal volta para a secundária.
  v_email := g.details ->> 'email_moved';
  IF v_email IS NOT NULL THEN
    UPDATE public.leads SET email = NULLIF(g.principal_before ->> 'email', '') WHERE id = g.principal_lead_id AND email = v_email;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    IF v_n = 0 THEN v_notes := v_notes || to_jsonb('O email da principal mudou depois da fusão e não foi alterado.'::text); v_email := NULL; END IF;
  END IF;

  UPDATE public.leads SET archived_at = NULL, archived_by = NULL, archive_reason = NULL, merged_into_lead_id = NULL,
         email = COALESCE(v_email, email)
   WHERE id = g.secondary_lead_id AND merged_into_lead_id = g.principal_lead_id;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 THEN RAISE EXCEPTION 'secondary_not_in_merged_state'; END IF;

  FOR v_key, v_val IN SELECT * FROM jsonb_each(g.moved) LOOP
    v_ids := ARRAY(SELECT jsonb_array_elements_text(v_val)::uuid);
    EXECUTE format('UPDATE public.%I SET %I = $1 WHERE id = ANY($2) AND %I = $3',
                   split_part(v_key, '.', 1), split_part(v_key, '.', 2), split_part(v_key, '.', 2))
      USING g.secondary_lead_id, v_ids, g.principal_lead_id;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    v_restored := v_restored || jsonb_build_object(v_key, v_n);
  END LOOP;

  -- Tarefas canceladas pela fusão voltam a pendentes quando as regras das sequências o permitem.
  FOR v_task IN
    SELECT x::uuid FROM jsonb_array_elements_text(COALESCE(g.details -> 'cancelled_repeated_tasks', '[]'::jsonb)
                                               || COALESCE(g.details -> 'cancelled_tracked_tasks', '[]'::jsonb)) x
  LOOP
    BEGIN
      UPDATE public.tasks SET status = 'pending' WHERE id = v_task AND status = 'cancelled';
    EXCEPTION WHEN OTHERS THEN
      v_notes := v_notes || to_jsonb(('Tarefa ' || v_task::text || ' não reaberta: ' || SQLERRM)::text);
    END;
  END LOOP;
  IF g.details ? 'stopped_enrollments' THEN
    v_notes := v_notes || to_jsonb('Inscrições paradas pela fusão não recomeçam sozinhas; voltar a inscrever a lead se for preciso.'::text);
  END IF;
  v_notes := v_notes || to_jsonb('Campos e etiquetas preenchidos na principal ficam como estão (valores anteriores em principal_before).'::text);

  UPDATE public.lead_merge_log SET undone_at = now() WHERE id = g.id;
  RETURN jsonb_build_object('log_id', g.id, 'principal', g.principal_lead_id, 'secondary', g.secondary_lead_id, 'restored', v_restored, 'notes', v_notes);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.lead_merge_undo(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lead_merge_undo(uuid) TO service_role;

-- ===== Lista para revisão =====
CREATE OR REPLACE FUNCTION public.lead_duplicate_review_refresh(p_workspace uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_n int;
BEGIN
  PERFORM public._lead_merge_require_privileged();

  INSERT INTO public.lead_duplicate_review (workspace_id, norm_phone, phone, reason, lead_count, lead_ids, leads, resolved_at, generated_at)
  SELECT p_workspace, c.norm_phone, min(l.phone), max(c.review_reason), count(*)::int,
         array_agg(l.id ORDER BY l.created_at),
         jsonb_agg(jsonb_build_object(
           'id', l.id, 'nome', l.name, 'email', l.email, 'telefone', l.phone, 'origem', l.source, 'estado', l.status,
           'criada_em', l.created_at, 'primeiro_contacto', l.first_contacted_at, 'ultimo_contacto', l.last_contact_at,
           'pausa_contacto', COALESCE(l.contact_paused, false), 'principal_sugerida', c.is_principal,
           'tarefas', (SELECT count(*) FROM public.tasks t WHERE t.related_type = 'lead' AND t.related_id = l.id),
           'tarefas_pendentes', (SELECT count(*) FROM public.tasks t WHERE t.related_type = 'lead' AND t.related_id = l.id AND t.status = 'pending'),
           'oportunidades', (SELECT count(*) FROM public.opportunities o WHERE o.lead_id = l.id),
           'conversas', (SELECT count(*) FROM public.conversations cv WHERE cv.lead_id = l.id),
           'inscricao_ativa', EXISTS (SELECT 1 FROM public.task_sequence_enrollments e WHERE e.lead_id = l.id AND e.status IN ('active', 'paused'))
         ) ORDER BY l.created_at),
         NULL, now()
    FROM public.lead_dedupe_classify(p_workspace) c JOIN public.leads l ON l.id = c.lead_id
   WHERE c.group_class = 'review'
   GROUP BY c.norm_phone
  ON CONFLICT (workspace_id, norm_phone) DO UPDATE
    SET phone = EXCLUDED.phone, reason = EXCLUDED.reason, lead_count = EXCLUDED.lead_count, lead_ids = EXCLUDED.lead_ids,
        leads = EXCLUDED.leads, resolved_at = NULL, generated_at = now();
  GET DIAGNOSTICS v_n = ROW_COUNT;

  UPDATE public.lead_duplicate_review r SET resolved_at = now()
   WHERE r.workspace_id = p_workspace AND r.resolved_at IS NULL
     AND NOT EXISTS (SELECT 1 FROM public.lead_dedupe_classify(p_workspace) c WHERE c.group_class = 'review' AND c.norm_phone = r.norm_phone);
  RETURN v_n;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.lead_duplicate_review_refresh(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lead_duplicate_review_refresh(uuid) TO service_role;

-- ===== Teste revertido das regras =====
CREATE OR REPLACE FUNCTION public.lead_dedupe_selftest(p_workspace uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_lead record;
  v_digits text;
  v_fmt text;
  v_found uuid;
  v_out jsonb := '{}'::jsonb;
  v_lookups jsonb := '{}'::jsonb;
  v_n int;
  v_free text;
BEGIN
  PERFORM public._lead_merge_require_privileged();
  BEGIN
    SELECT l.id, l.name, l.phone, public.sj_norm_phone(l.phone) AS np INTO v_lead
      FROM public.leads l
     WHERE l.workspace_id = p_workspace AND l.archived_at IS NULL AND l.phone IS NOT NULL
       AND public.sj_norm_phone(l.phone) LIKE '+351%' AND (l.phone ~ '\s' OR l.phone !~ '^\+')
     ORDER BY l.created_at DESC LIMIT 1;
    IF v_lead.id IS NULL THEN RAISE EXCEPTION '%', '{"error":"sem lead de teste"}' USING ERRCODE = 'LMDRY'; END IF;
    v_digits := right(regexp_replace(v_lead.np, '\D', '', 'g'), 9);
    v_out := v_out || jsonb_build_object('stored_phone_format', regexp_replace(v_lead.phone, '[0-9]', '9', 'g'));

    -- 1. Pesquisa usada pela página de marcação e pelo WhatsApp, em vários formatos
    FOREACH v_fmt IN ARRAY ARRAY[v_digits, '351' || v_digits, '+351' || v_digits, '00351' || v_digits,
        '+351 ' || substr(v_digits, 1, 3) || ' ' || substr(v_digits, 4, 3) || ' ' || substr(v_digits, 7, 3),
        substr(v_digits, 1, 3) || '-' || substr(v_digits, 4, 3) || '-' || substr(v_digits, 7, 3)] LOOP
      v_found := NULL;
      SELECT f.id INTO v_found FROM public.lead_find_existing(p_workspace, NULL, v_fmt) f;
      v_lookups := v_lookups || jsonb_build_object(regexp_replace(v_fmt, '[0-9]', '9', 'g'),
        CASE WHEN v_found IS NOT NULL AND public.sj_norm_phone((SELECT phone FROM public.leads WHERE id = v_found)) = v_lead.np THEN 'ok' ELSE 'FAIL' END);
    END LOOP;
    v_out := v_out || jsonb_build_object('lookup_formats', v_lookups);

    -- 2. Criação isolada com telefone repetido (outro formato): recusada
    BEGIN
      INSERT INTO public.leads (workspace_id, name, phone, source, status)
      VALUES (p_workspace, 'TESTE DEDUP', '00351' || v_digits, 'teste_dedupe', 'new');
      v_out := v_out || jsonb_build_object('single_insert', 'FAIL: inserida');
    EXCEPTION WHEN unique_violation THEN
      v_out := v_out || jsonb_build_object('single_insert', 'ok: recusada',
        'single_insert_message', regexp_replace(SQLERRM, ':.*$', ': <nome>'));
    END;

    -- 3. Importação com várias linhas: a repetida é ignorada e registada, a nova entra
    SELECT '+3519900' || lpad(n::text, 5, '0') INTO v_free FROM generate_series(1, 50) n
     WHERE NOT EXISTS (SELECT 1 FROM public.leads x WHERE x.workspace_id = p_workspace AND x.phone IS NOT NULL
                        AND public.sj_norm_phone(x.phone) = '+3519900' || lpad(n::text, 5, '0')) LIMIT 1;
    INSERT INTO public.leads (workspace_id, name, phone, source, status) VALUES
      (p_workspace, 'TESTE DEDUP A', '351' || v_digits, 'teste_dedupe', 'new'),
      (p_workspace, 'TESTE DEDUP B', v_free, 'teste_dedupe', 'new'),
      (p_workspace, 'TESTE DEDUP C', replace(v_free, '+351', '00351 '), 'teste_dedupe', 'new');
    SELECT count(*) INTO v_n FROM public.leads WHERE workspace_id = p_workspace AND source = 'teste_dedupe';
    v_out := v_out || jsonb_build_object('bulk_insert_3_rows_inserted', v_n, 'bulk_insert', CASE WHEN v_n = 1 THEN 'ok' ELSE 'FAIL' END);
    SELECT count(*) INTO v_n FROM public.lead_duplicate_skips k WHERE k.workspace_id = p_workspace AND k.attempted ->> 'source' = 'teste_dedupe';
    v_out := v_out || jsonb_build_object('bulk_rows_marked_duplicate', v_n);
    SELECT count(*) INTO v_n FROM public.leads WHERE workspace_id = p_workspace AND archived_at IS NULL AND phone IS NOT NULL AND public.sj_norm_phone(phone) = v_lead.np;
    v_out := v_out || jsonb_build_object('active_leads_with_test_phone', v_n);

    -- 4. Regras dos nomes
    v_out := v_out || jsonb_build_object('name_rules', jsonb_build_object(
      'igual_sem_acentos', public.lead_dedupe_names_safe(ARRAY(SELECT DISTINCT public.lead_dedupe_name_norm(x) FROM unnest(ARRAY['Ana  Súlva', 'ana sulva']) x)),
      'contido', public.lead_dedupe_names_safe(ARRAY(SELECT DISTINCT public.lead_dedupe_name_norm(x) FROM unnest(ARRAY['Adriana Silva', 'adriana silva lisboa']) x)),
      'generico_e_numero', public.lead_dedupe_name_generic('Contacto GHL') AND public.lead_dedupe_name_generic('912 345 678') AND NOT public.lead_dedupe_name_generic('Mara'),
      'pessoas_diferentes', NOT public.lead_dedupe_names_safe(ARRAY(SELECT DISTINCT public.lead_dedupe_name_norm(x) FROM unnest(ARRAY['Marilene Gomes', 'Jorge Manoel Santos']) x)),
      'parte_de_palavra_nao_conta', NOT public.lead_dedupe_names_safe(ARRAY(SELECT DISTINCT public.lead_dedupe_name_norm(x) FROM unnest(ARRAY['Mara', 'Amara Beauty Cabeleireiro']) x))));

    RAISE EXCEPTION '%', v_out::text USING ERRCODE = 'LMDRY';
  EXCEPTION WHEN SQLSTATE 'LMDRY' THEN
    RETURN SQLERRM::jsonb || jsonb_build_object('rolled_back', true);
  END;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.lead_dedupe_selftest(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lead_dedupe_selftest(uuid) TO service_role;