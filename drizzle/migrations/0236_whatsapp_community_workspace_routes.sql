CREATE TABLE public.whatsapp_community_workspace_routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id text NOT NULL CHECK (char_length(instance_id) BETWEEN 1 AND 120),
  community_id text NOT NULL CHECK (char_length(community_id) BETWEEN 3 AND 120),
  target_workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (instance_id, community_id)
);
GRANT SELECT ON public.whatsapp_community_workspace_routes TO authenticated;
GRANT ALL ON public.whatsapp_community_workspace_routes TO service_role;
ALTER TABLE public.whatsapp_community_workspace_routes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read community routes of accessible instances"
ON public.whatsapp_community_workspace_routes FOR SELECT TO authenticated
USING (
  target_workspace_id IN (SELECT public.get_user_workspace_ids())
  OR EXISTS (SELECT 1 FROM public.whatsapp_zapi_connections z
             WHERE z.instance_id = whatsapp_community_workspace_routes.instance_id
               AND z.workspace_id IN (SELECT public.get_user_workspace_ids()))
  OR (SELECT public.is_super_admin(auth.uid()))
);

-- Move conversas de um grupo (e mensagens) para o workspace de destino, entre workspaces que partilham a instância.
CREATE OR REPLACE FUNCTION public.whatsapp_move_group_conversations(
  p_instance_id text, p_group_key text, p_target_workspace_id uuid, p_reason text
) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r record;
  v_msgs integer;
  v_moved integer := 0;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM whatsapp_zapi_connections WHERE instance_id = p_instance_id AND workspace_id = p_target_workspace_id) THEN
    RETURN 0;
  END IF;
  FOR r IN
    SELECT c.id, c.workspace_id, c.external_thread_id
    FROM conversations c
    WHERE c.channel = 'whatsapp'
      AND c.channel_metadata->>'is_group' = 'true'
      AND c.workspace_id <> p_target_workspace_id
      AND c.workspace_id IN (SELECT workspace_id FROM whatsapp_zapi_connections WHERE instance_id = p_instance_id)
      AND regexp_replace(regexp_replace(c.external_thread_id, '@g\.us$', ''), '-group$', '') = p_group_key
      AND NOT EXISTS (SELECT 1 FROM conversations t WHERE t.workspace_id = p_target_workspace_id AND t.external_thread_id = c.external_thread_id)
  LOOP
    UPDATE conversations SET workspace_id = p_target_workspace_id WHERE id = r.id;
    UPDATE messages SET workspace_id = p_target_workspace_id WHERE conversation_id = r.id AND workspace_id = r.workspace_id;
    GET DIAGNOSTICS v_msgs = ROW_COUNT;
    INSERT INTO activity_logs (workspace_id, user_id, table_name, record_id, action, old_data, new_data, changed_fields, module)
    VALUES (p_target_workspace_id, NULL, 'conversations', r.id, 'group_workspace_moved',
      jsonb_build_object('workspace_id', r.workspace_id, 'group_id', r.external_thread_id),
      jsonb_build_object('workspace_id', p_target_workspace_id, 'group_id', r.external_thread_id, 'messages_moved', v_msgs, 'reason', p_reason),
      ARRAY['workspace_id'], 'WhatsApp');
    v_moved := v_moved + 1;
  END LOOP;
  RETURN v_moved;
END $$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_move_group_conversations(text, text, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whatsapp_move_group_conversations(text, text, uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.set_whatsapp_community_workspace_route(
  p_actor_workspace_id uuid, p_instance_id text, p_community_id text, p_target_workspace_id uuid
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); v_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  IF p_instance_id IS NULL OR char_length(trim(p_instance_id)) NOT BETWEEN 1 AND 120
     OR p_community_id IS NULL OR char_length(trim(p_community_id)) NOT BETWEEN 3 AND 120 THEN
    RAISE EXCEPTION 'Invalid instance or community identifier' USING ERRCODE = '22023';
  END IF;
  IF NOT public.has_workspace_capability(v_uid, p_actor_workspace_id, 'integrations.manage')
     OR NOT public.has_workspace_capability(v_uid, p_target_workspace_id, 'integrations.manage') THEN
    RAISE EXCEPTION 'Integration management permission required in both workspaces' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM whatsapp_zapi_connections WHERE instance_id = p_instance_id AND workspace_id = p_actor_workspace_id)
     OR NOT EXISTS (SELECT 1 FROM whatsapp_zapi_connections WHERE instance_id = p_instance_id AND workspace_id = p_target_workspace_id) THEN
    RAISE EXCEPTION 'Both workspaces must share this Z-API instance' USING ERRCODE = '22023';
  END IF;
  INSERT INTO whatsapp_community_workspace_routes (instance_id, community_id, target_workspace_id, created_by)
  VALUES (p_instance_id, trim(p_community_id), p_target_workspace_id, v_uid)
  ON CONFLICT (instance_id, community_id) DO UPDATE SET target_workspace_id = EXCLUDED.target_workspace_id, updated_at = now()
  RETURNING id INTO v_id;
  INSERT INTO activity_logs (workspace_id, user_id, table_name, record_id, action, old_data, new_data, changed_fields, module)
  VALUES (p_target_workspace_id, v_uid, 'whatsapp_community_workspace_routes', v_id, 'community_workspace_route_saved',
    jsonb_build_object('actor_workspace_id', p_actor_workspace_id),
    jsonb_build_object('instance_id', p_instance_id, 'community_id', trim(p_community_id), 'target_workspace_id', p_target_workspace_id),
    ARRAY['target_workspace_id'], 'WhatsApp');
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.delete_whatsapp_community_workspace_route(
  p_actor_workspace_id uuid, p_instance_id text, p_community_id text
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); v_route whatsapp_community_workspace_routes%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  SELECT * INTO v_route FROM whatsapp_community_workspace_routes WHERE instance_id = p_instance_id AND community_id = trim(p_community_id);
  IF NOT FOUND THEN RETURN false; END IF;
  IF NOT public.has_workspace_capability(v_uid, p_actor_workspace_id, 'integrations.manage')
     OR NOT public.has_workspace_capability(v_uid, v_route.target_workspace_id, 'integrations.manage') THEN
    RAISE EXCEPTION 'Integration management permission required in both workspaces' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM whatsapp_zapi_connections WHERE instance_id = p_instance_id AND workspace_id = p_actor_workspace_id) THEN
    RAISE EXCEPTION 'Workspace does not use this Z-API instance' USING ERRCODE = '22023';
  END IF;
  DELETE FROM whatsapp_community_workspace_routes WHERE id = v_route.id;
  INSERT INTO activity_logs (workspace_id, user_id, table_name, record_id, action, old_data, new_data, changed_fields, module)
  VALUES (p_actor_workspace_id, v_uid, 'whatsapp_community_workspace_routes', v_route.id, 'community_workspace_route_deleted',
    to_jsonb(v_route), NULL, ARRAY['target_workspace_id'], 'WhatsApp');
  RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.set_whatsapp_community_workspace_route(uuid, text, text, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.delete_whatsapp_community_workspace_route(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_whatsapp_community_workspace_route(uuid, text, text, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_whatsapp_community_workspace_route(uuid, text, text) TO authenticated, service_role;

-- Dados atuais: todas as comunidades desta instância → myMYA Hub.
INSERT INTO whatsapp_community_workspace_routes (instance_id, community_id, target_workspace_id)
SELECT DISTINCT instance_id, community_id, '430c7917-8398-4c71-9c2d-d39389ad04e5'::uuid
FROM whatsapp_communities WHERE instance_id = '3F2AB27A354CB2F2EFBFFA4054C6596D'
ON CONFLICT (instance_id, community_id) DO NOTHING;

INSERT INTO activity_logs (workspace_id, user_id, table_name, record_id, action, old_data, new_data, changed_fields, module)
SELECT '430c7917-8398-4c71-9c2d-d39389ad04e5', NULL, 'whatsapp_community_workspace_routes', r.id, 'community_workspace_route_saved',
  jsonb_build_object('source', 'owner_request_2026-12-07'), to_jsonb(r), ARRAY['target_workspace_id'], 'WhatsApp'
FROM whatsapp_community_workspace_routes r;

-- Grupos: METODOPARE → myMYA Hub (sem conflito, com cópia no registo).
INSERT INTO activity_logs (workspace_id, user_id, table_name, record_id, action, old_data, new_data, changed_fields, module)
SELECT '430c7917-8398-4c71-9c2d-d39389ad04e5', NULL, 'whatsapp_community_groups', g.id, 'community_group_workspace_moved',
  to_jsonb(g), jsonb_build_object('workspace_id', '430c7917-8398-4c71-9c2d-d39389ad04e5',
    'merged_into_existing', EXISTS (SELECT 1 FROM whatsapp_community_groups t WHERE t.workspace_id='430c7917-8398-4c71-9c2d-d39389ad04e5' AND t.group_key=g.group_key)),
  ARRAY['workspace_id'], 'WhatsApp'
FROM whatsapp_community_groups g
WHERE g.workspace_id = 'd9e3d0ae-5893-41e9-97f3-7d7ce6a06f0f' AND g.community_id IS NOT NULL;

INSERT INTO whatsapp_community_groups (workspace_id, instance_id, group_key, community_id, group_name, is_announcement, checked_at)
SELECT '430c7917-8398-4c71-9c2d-d39389ad04e5', instance_id, group_key, community_id, group_name, is_announcement, checked_at
FROM whatsapp_community_groups WHERE workspace_id = 'd9e3d0ae-5893-41e9-97f3-7d7ce6a06f0f' AND community_id IS NOT NULL
ON CONFLICT (workspace_id, group_key) DO NOTHING;
DELETE FROM whatsapp_community_groups WHERE workspace_id = 'd9e3d0ae-5893-41e9-97f3-7d7ce6a06f0f' AND community_id IS NOT NULL;

-- Comunidades: idem.
INSERT INTO activity_logs (workspace_id, user_id, table_name, record_id, action, old_data, new_data, changed_fields, module)
SELECT '430c7917-8398-4c71-9c2d-d39389ad04e5', NULL, 'whatsapp_communities', c.id, 'community_workspace_moved',
  to_jsonb(c), jsonb_build_object('workspace_id', '430c7917-8398-4c71-9c2d-d39389ad04e5'), ARRAY['workspace_id'], 'WhatsApp'
FROM whatsapp_communities c WHERE c.workspace_id = 'd9e3d0ae-5893-41e9-97f3-7d7ce6a06f0f';
INSERT INTO whatsapp_communities (workspace_id, instance_id, community_id, name, description, synced_at)
SELECT '430c7917-8398-4c71-9c2d-d39389ad04e5', instance_id, community_id, name, description, synced_at
FROM whatsapp_communities WHERE workspace_id = 'd9e3d0ae-5893-41e9-97f3-7d7ce6a06f0f'
ON CONFLICT (workspace_id, community_id) DO NOTHING;
DELETE FROM whatsapp_communities WHERE workspace_id = 'd9e3d0ae-5893-41e9-97f3-7d7ce6a06f0f';

-- Conversas e mensagens dos grupos das comunidades.
SELECT public.whatsapp_move_group_conversations('3F2AB27A354CB2F2EFBFFA4054C6596D', g.group_key, '430c7917-8398-4c71-9c2d-d39389ad04e5', 'community_route_backfill')
FROM (SELECT DISTINCT group_key FROM whatsapp_community_groups
      WHERE workspace_id = '430c7917-8398-4c71-9c2d-d39389ad04e5' AND community_id IS NOT NULL) g;