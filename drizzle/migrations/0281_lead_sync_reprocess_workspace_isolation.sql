CREATE OR REPLACE FUNCTION public.crm_sync_reprocess_unlinked_leads(p_buyer uuid, p_dry_run boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  l record; s public.leads; v_tgt uuid;
  v_pending int := 0; v_linked int := 0; v_created int := 0; v_failed int := 0;
  v_errors jsonb := '[]'::jsonb;
  v_previous_skip text := current_setting('fastcrm.merge_skip_crm_sync_workspace', true);
BEGIN
  PERFORM public._lead_merge_require_privileged();
  PERFORM set_config('fastcrm.merge_skip_crm_sync_workspace', p_buyer::text, true);
  FOR l IN SELECT * FROM public.workspace_supply_links WHERE buyer_workspace_id = p_buyer AND active AND sync_crm LOOP
    FOR s IN SELECT x.* FROM public.leads x
              WHERE x.workspace_id = l.supplier_workspace_id
                AND NOT EXISTS (SELECT 1 FROM public.workspace_record_links r
                                 WHERE r.link_id = l.id AND r.entity_type = 'lead' AND r.source_id = x.id)
              ORDER BY x.created_at LOOP
      v_pending := v_pending + 1;
      v_tgt := public.crm_sync_lead_resolve(l.buyer_workspace_id, s);
      IF p_dry_run THEN
        IF v_tgt IS NULL THEN v_created := v_created + 1; ELSE v_linked := v_linked + 1; END IF;
        CONTINUE;
      END IF;
      BEGIN
        IF v_tgt IS NULL THEN v_created := v_created + 1; ELSE v_linked := v_linked + 1; END IF;
        v_tgt := public.crm_sync_lead_apply(l.buyer_workspace_id, l.origin_label, s, v_tgt);
        INSERT INTO public.workspace_record_links (link_id, entity_type, source_id, target_id)
        VALUES (l.id, 'lead', s.id, v_tgt) ON CONFLICT (link_id, entity_type, source_id) DO NOTHING;
      EXCEPTION WHEN OTHERS THEN
        v_failed := v_failed + 1;
        IF jsonb_array_length(v_errors) < 20 THEN
          v_errors := v_errors || jsonb_build_object('source_lead_id', s.id, 'sqlstate', SQLSTATE);
        END IF;
      END;
    END LOOP;
  END LOOP;
  PERFORM set_config('fastcrm.merge_skip_crm_sync_workspace', COALESCE(v_previous_skip, ''), true);
  RETURN jsonb_build_object('dry_run', p_dry_run, 'pending', v_pending,
    'linked_to_existing', v_linked, 'created_new', v_created, 'failed', v_failed, 'errors', v_errors);
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('fastcrm.merge_skip_crm_sync_workspace', COALESCE(v_previous_skip, ''), true);
  RAISE;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.crm_sync_reprocess_unlinked_leads(uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crm_sync_reprocess_unlinked_leads(uuid, boolean) TO service_role;