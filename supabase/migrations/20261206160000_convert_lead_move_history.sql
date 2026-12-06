-- Conversão de lead: transferir todo o histórico numa só transação, no servidor.
-- Substitui as ~30 atualizações feitas pelo navegador (que podiam falhar em parte, por RLS,
-- e a lead era apagada na mesma). Se algo falhar aqui, nada é alterado e o cliente mantém a lead.
-- As listas de tabelas espelham src/lib/leads/conversionHistory.ts (teste de paridade).

CREATE OR REPLACE FUNCTION public.convert_lead_move_history(
  p_lead_id uuid,
  p_target_type text,
  p_target_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_ws uuid;
  v_target_ws uuid;
  v_id_col text;
  v_table text;
  v_count integer;
  v_result jsonb := '{}'::jsonb;
  v_both text[] := ARRAY['conversations', 'crm_activities', 'calendar_events', 'meetings', 'opportunities', 'invoices', 'form_submissions', 'client_entitlements', 'client_requirements', 'fastcrm_proposals', 'cloudtalk_calls'];
  v_contact_only text[] := ARRAY['conversation_followups', 'conversation_journey', 'conversation_sessions', 'conversation_signals', 'lead_behavior_signals', 'product_signals', 'template_usage_events', 'inbox_action_logs', 'inbox_smart_alerts', 'marketing_recipients', 'marketing_subscriptions', 'voice_call_logs'];
BEGIN
  IF p_target_type NOT IN ('contact', 'company') THEN
    RAISE EXCEPTION 'invalid_target_type' USING ERRCODE = '22023';
  END IF;

  SELECT workspace_id INTO v_ws FROM public.leads WHERE id = p_lead_id;
  IF v_ws IS NULL THEN
    RAISE EXCEPTION 'lead_not_found' USING ERRCODE = 'P0002';
  END IF;

  IF NOT (v_ws IN (SELECT public.get_user_workspace_ids()) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  IF p_target_type = 'contact' THEN
    SELECT workspace_id INTO v_target_ws FROM public.contacts WHERE id = p_target_id;
    v_id_col := 'contact_id';
  ELSE
    SELECT workspace_id INTO v_target_ws FROM public.companies WHERE id = p_target_id;
    v_id_col := 'company_id';
  END IF;
  IF v_target_ws IS DISTINCT FROM v_ws THEN
    RAISE EXCEPTION 'target_not_in_workspace' USING ERRCODE = '42501';
  END IF;

  -- Tabelas com lead_id e contact_id/company_id.
  FOREACH v_table IN ARRAY v_both || (CASE WHEN p_target_type = 'contact' THEN v_contact_only ELSE ARRAY[]::text[] END) LOOP
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = v_table AND column_name = 'lead_id')
       AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = v_table AND column_name = v_id_col) THEN
      EXECUTE format('UPDATE public.%I SET %I = $1 WHERE lead_id = $2', v_table, v_id_col) USING p_target_id, p_lead_id;
      GET DIAGNOSTICS v_count = ROW_COUNT;
      IF v_count > 0 THEN v_result := v_result || jsonb_build_object(v_table, v_count); END IF;
    END IF;
  END LOOP;

  -- Cronologia (notas com os resultados de chamada, atividades).
  UPDATE public.entity_notes SET entity_type = p_target_type, entity_id = p_target_id
   WHERE entity_type = 'lead' AND entity_id = p_lead_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count > 0 THEN v_result := v_result || jsonb_build_object('entity_notes', v_count); END IF;

  UPDATE public.entity_activities SET entity_type = p_target_type, entity_id = p_target_id
   WHERE entity_type = 'lead' AND entity_id = p_lead_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count > 0 THEN v_result := v_result || jsonb_build_object('entity_activities', v_count); END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'crm_activities' AND column_name = 'entity_type') THEN
    UPDATE public.crm_activities SET entity_type = p_target_type, entity_id = p_target_id WHERE lead_id = p_lead_id;
  END IF;

  -- Tarefas (pendentes e concluídas).
  UPDATE public.tasks SET related_type = p_target_type, related_id = p_target_id
   WHERE related_type = 'lead' AND related_id = p_lead_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count > 0 THEN v_result := v_result || jsonb_build_object('tasks', v_count); END IF;

  RETURN v_result;
END;
$fn$;

REVOKE ALL ON FUNCTION public.convert_lead_move_history(uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.convert_lead_move_history(uuid, text, uuid) TO authenticated;
