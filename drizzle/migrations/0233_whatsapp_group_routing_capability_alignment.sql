CREATE OR REPLACE FUNCTION public.set_whatsapp_group_workspace_route(
  p_actor_workspace_id uuid,
  p_instance_id text,
  p_group_id text,
  p_target_workspace_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_instance_id IS NULL OR char_length(trim(p_instance_id)) NOT BETWEEN 1 AND 120
     OR p_group_id IS NULL OR char_length(trim(p_group_id)) NOT BETWEEN 3 AND 120 THEN
    RAISE EXCEPTION 'Invalid instance or group identifier' USING ERRCODE = '22023';
  END IF;
  IF NOT public.has_workspace_capability(v_uid, p_actor_workspace_id, 'integrations.manage')
     OR NOT public.has_workspace_capability(v_uid, p_target_workspace_id, 'integrations.manage') THEN
    RAISE EXCEPTION 'Integration management permission required in both workspaces' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.whatsapp_zapi_connections
    WHERE instance_id = p_instance_id AND workspace_id = p_actor_workspace_id
  ) OR NOT EXISTS (
    SELECT 1 FROM public.whatsapp_zapi_connections
    WHERE instance_id = p_instance_id AND workspace_id = p_target_workspace_id
  ) THEN
    RAISE EXCEPTION 'Both workspaces must share this Z-API instance' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.whatsapp_group_workspace_routes (
    instance_id, group_id, target_workspace_id, created_by
  ) VALUES (
    p_instance_id, trim(p_group_id), p_target_workspace_id, v_uid
  )
  ON CONFLICT (instance_id, group_id) DO UPDATE SET
    target_workspace_id = EXCLUDED.target_workspace_id,
    updated_at = now()
  RETURNING id INTO v_id;

  INSERT INTO public.activity_logs (
    workspace_id, user_id, table_name, record_id, action,
    old_data, new_data, changed_fields, module
  ) VALUES (
    p_target_workspace_id, v_uid, 'whatsapp_group_workspace_routes', v_id,
    'group_workspace_route_saved',
    jsonb_build_object('actor_workspace_id', p_actor_workspace_id),
    jsonb_build_object('instance_id', p_instance_id, 'group_id', trim(p_group_id), 'target_workspace_id', p_target_workspace_id),
    ARRAY['target_workspace_id'], 'WhatsApp'
  );
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_whatsapp_group_workspace_route(
  p_actor_workspace_id uuid,
  p_instance_id text,
  p_group_id text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_route public.whatsapp_group_workspace_routes%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_route
  FROM public.whatsapp_group_workspace_routes
  WHERE instance_id = p_instance_id AND group_id = trim(p_group_id);
  IF NOT FOUND THEN RETURN false; END IF;
  IF NOT public.has_workspace_capability(v_uid, p_actor_workspace_id, 'integrations.manage')
     OR NOT public.has_workspace_capability(v_uid, v_route.target_workspace_id, 'integrations.manage') THEN
    RAISE EXCEPTION 'Integration management permission required in both workspaces' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.whatsapp_zapi_connections
    WHERE instance_id = p_instance_id AND workspace_id = p_actor_workspace_id
  ) THEN
    RAISE EXCEPTION 'Workspace does not use this Z-API instance' USING ERRCODE = '22023';
  END IF;
  DELETE FROM public.whatsapp_group_workspace_routes WHERE id = v_route.id;
  INSERT INTO public.activity_logs (
    workspace_id, user_id, table_name, record_id, action,
    old_data, new_data, changed_fields, module
  ) VALUES (
    p_actor_workspace_id, v_uid, 'whatsapp_group_workspace_routes', v_route.id,
    'group_workspace_route_deleted',
    jsonb_build_object('instance_id', v_route.instance_id, 'group_id', v_route.group_id, 'target_workspace_id', v_route.target_workspace_id),
    NULL, ARRAY['target_workspace_id'], 'WhatsApp'
  );
  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_whatsapp_group_workspace_route(uuid, text, text, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.delete_whatsapp_group_workspace_route(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_whatsapp_group_workspace_route(uuid, text, text, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_whatsapp_group_workspace_route(uuid, text, text) TO authenticated, service_role;
