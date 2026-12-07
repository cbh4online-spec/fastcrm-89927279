CREATE TABLE public.whatsapp_group_workspace_routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id text NOT NULL,
  group_id text NOT NULL,
  target_workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT whatsapp_group_workspace_routes_group_len CHECK (char_length(group_id) BETWEEN 3 AND 120),
  CONSTRAINT whatsapp_group_workspace_routes_instance_len CHECK (char_length(instance_id) BETWEEN 1 AND 120),
  CONSTRAINT whatsapp_group_workspace_routes_instance_group_key UNIQUE (instance_id, group_id)
);

GRANT SELECT ON public.whatsapp_group_workspace_routes TO authenticated;
GRANT ALL ON public.whatsapp_group_workspace_routes TO service_role;

ALTER TABLE public.whatsapp_group_workspace_routes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read routes of accessible shared instances"
ON public.whatsapp_group_workspace_routes
FOR SELECT TO authenticated
USING (
  target_workspace_id IN (SELECT public.get_user_workspace_ids())
  OR EXISTS (
    SELECT 1 FROM public.whatsapp_zapi_connections z
    WHERE z.instance_id = whatsapp_group_workspace_routes.instance_id
      AND z.workspace_id IN (SELECT public.get_user_workspace_ids())
  )
  OR (SELECT public.is_super_admin(auth.uid()))
);

CREATE INDEX whatsapp_group_workspace_routes_target_idx
ON public.whatsapp_group_workspace_routes (target_workspace_id, updated_at DESC);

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
  IF NOT public.is_super_admin(v_uid) AND (
    NOT public.is_workspace_manager_or_admin(p_actor_workspace_id, v_uid)
    OR NOT public.is_workspace_manager_or_admin(p_target_workspace_id, v_uid)
  ) THEN
    RAISE EXCEPTION 'Management permission required in both workspaces' USING ERRCODE = '42501';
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
  IF NOT public.is_super_admin(v_uid) AND (
    NOT public.is_workspace_manager_or_admin(p_actor_workspace_id, v_uid)
    OR NOT public.is_workspace_manager_or_admin(v_route.target_workspace_id, v_uid)
  ) THEN
    RAISE EXCEPTION 'Management permission required in both workspaces' USING ERRCODE = '42501';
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

INSERT INTO public.whatsapp_group_workspace_routes (instance_id, group_id, target_workspace_id)
VALUES
  ('3F2AB27A354CB2F2EFBFFA4054C6596D', '120363430376271432-group', '430c7917-8398-4c71-9c2d-d39389ad04e5'),
  ('3F2AB27A354CB2F2EFBFFA4054C6596D', '120363415091077363-group', '430c7917-8398-4c71-9c2d-d39389ad04e5')
ON CONFLICT (instance_id, group_id) DO UPDATE SET
  target_workspace_id = EXCLUDED.target_workspace_id,
  updated_at = now();

UPDATE public.conversations
SET workspace_id = '430c7917-8398-4c71-9c2d-d39389ad04e5'
WHERE workspace_id = 'd9e3d0ae-5893-41e9-97f3-7d7ce6a06f0f'
  AND channel = 'whatsapp'
  AND external_thread_id IN ('120363430376271432-group', '120363415091077363-group')
  AND channel_metadata->>'is_group' = 'true';

UPDATE public.messages
SET workspace_id = '430c7917-8398-4c71-9c2d-d39389ad04e5'
WHERE workspace_id = 'd9e3d0ae-5893-41e9-97f3-7d7ce6a06f0f'
  AND conversation_id IN ('09903a28-fda3-4573-953a-17eaf7f67c6f', '1a86656f-6684-4087-bbbc-bf92fd7d4d05');

INSERT INTO public.activity_logs (
  workspace_id, user_id, table_name, record_id, action,
  old_data, new_data, changed_fields, module
)
SELECT
  '430c7917-8398-4c71-9c2d-d39389ad04e5', NULL, 'conversations', c.id,
  'group_workspace_moved',
  jsonb_build_object('workspace_id', 'd9e3d0ae-5893-41e9-97f3-7d7ce6a06f0f', 'group_id', c.external_thread_id),
  jsonb_build_object('workspace_id', '430c7917-8398-4c71-9c2d-d39389ad04e5', 'group_id', c.external_thread_id),
  ARRAY['workspace_id'], 'WhatsApp'
FROM public.conversations c
WHERE c.id IN ('09903a28-fda3-4573-953a-17eaf7f67c6f', '1a86656f-6684-4087-bbbc-bf92fd7d4d05')
  AND c.workspace_id = '430c7917-8398-4c71-9c2d-d39389ad04e5'
  AND NOT EXISTS (
    SELECT 1 FROM public.activity_logs a
    WHERE a.table_name = 'conversations'
      AND a.record_id = c.id
      AND a.action = 'group_workspace_moved'
      AND a.new_data->>'workspace_id' = '430c7917-8398-4c71-9c2d-d39389ad04e5'
  );
