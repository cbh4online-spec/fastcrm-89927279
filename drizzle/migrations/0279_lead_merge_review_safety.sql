DO $patch$
DECLARE def text; old text; next_def text;
BEGIN
  SELECT pg_get_functiondef('public.crm_sync_to_linked_workspace()'::regprocedure) INTO def;
  old := 'IF pg_trigger_depth() > 1 THEN RETURN NEW; END IF;';
  IF position(old IN def) = 0 THEN RAISE EXCEPTION 'sync_guard_anchor_missing'; END IF;
  next_def := replace(def, old, old || E'\n  IF TG_TABLE_NAME = ''leads'' AND current_setting(''fastcrm.merge_skip_crm_sync_workspace'', true) = NEW.workspace_id::text THEN RETURN NEW; END IF;');
  EXECUTE next_def;

  SELECT pg_get_functiondef('public._lead_merge_apply(uuid,text,uuid,uuid[],uuid)'::regprocedure) INTO def;
  old := 'v_done int := 0;';
  IF position(old IN def) = 0 THEN RAISE EXCEPTION 'merge_declaration_anchor_missing'; END IF;
  def := replace(def, old, old || E'\n  v_previous_sync_workspace text := COALESCE(current_setting(''fastcrm.merge_skip_crm_sync_workspace'', true), '''');');
  old := 'PERFORM public._lead_merge_require_privileged();';
  IF position(old IN def) = 0 THEN RAISE EXCEPTION 'merge_auth_anchor_missing'; END IF;
  def := replace(def, old, old || E'\n  PERFORM set_config(''fastcrm.merge_skip_crm_sync_workspace'', p_workspace::text, true);');
  old := 'SELECT * INTO p FROM public.leads WHERE id = p_principal;';
  IF position(old IN def) = 0 THEN RAISE EXCEPTION 'merge_lock_anchor_missing'; END IF;
  def := replace(def, old, old || E'\n    IF EXISTS (SELECT 1 FROM public.task_sequence_enrollments WHERE workspace_id = p_workspace AND lead_id = v_sec AND status IN (''active'', ''paused'')) THEN RAISE EXCEPTION ''inscricao_ativa_noutra_lead''; END IF;');
  old := 'RETURN v_counts || jsonb_build_object(''secondaries'', v_done);';
  IF position(old IN def) = 0 THEN RAISE EXCEPTION 'merge_return_anchor_missing'; END IF;
  def := replace(def, old, E'PERFORM set_config(''fastcrm.merge_skip_crm_sync_workspace'', v_previous_sync_workspace, true);\n  ' || old);
  EXECUTE def;

  SELECT pg_get_functiondef('public.lead_merge_undo(uuid)'::regprocedure) INTO def;
  old := 'v_task uuid;';
  IF position(old IN def) = 0 THEN RAISE EXCEPTION 'undo_declaration_anchor_missing'; END IF;
  def := replace(def, old, old || E'\n  v_previous_sync_workspace text := COALESCE(current_setting(''fastcrm.merge_skip_crm_sync_workspace'', true), '''');');
  old := 'IF NOT FOUND THEN RAISE EXCEPTION ''merge_log_not_found_or_already_undone''; END IF;';
  IF position(old IN def) = 0 THEN RAISE EXCEPTION 'undo_lock_anchor_missing'; END IF;
  def := replace(def, old, old || E'\n  PERFORM set_config(''fastcrm.merge_skip_crm_sync_workspace'', g.workspace_id::text, true);');
  old := 'RETURN jsonb_build_object(''log_id'', g.id,';
  IF position(old IN def) = 0 THEN RAISE EXCEPTION 'undo_return_anchor_missing'; END IF;
  def := replace(def, old, E'PERFORM set_config(''fastcrm.merge_skip_crm_sync_workspace'', v_previous_sync_workspace, true);\n  ' || old);
  EXECUTE def;

  SELECT pg_get_functiondef('public.lead_dedupe_classify(uuid)'::regprocedure) INTO def;
  old := E'                  AND NOT EXISTS (SELECT 1 FROM public.task_sequence_enrollments e1\n                                   WHERE e1.lead_id = g.principal AND e1.sequence_id = e2.sequence_id AND e1.status IN (''active'', ''paused''))';
  IF position(old IN def) = 0 THEN RAISE EXCEPTION 'classify_exemption_anchor_missing'; END IF;
  EXECUTE replace(def, old, '');
END;
$patch$;