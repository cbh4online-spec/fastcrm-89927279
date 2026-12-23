CREATE TABLE public.whatsapp_communities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  instance_id text,
  community_id text NOT NULL,
  name text,
  description text,
  synced_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, community_id)
);
GRANT SELECT ON public.whatsapp_communities TO authenticated;
GRANT ALL ON public.whatsapp_communities TO service_role;
ALTER TABLE public.whatsapp_communities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read communities" ON public.whatsapp_communities FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));

CREATE TABLE public.whatsapp_community_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  instance_id text,
  group_key text NOT NULL,
  community_id text,
  group_name text,
  is_announcement boolean NOT NULL DEFAULT false,
  checked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, group_key)
);
COMMENT ON COLUMN public.whatsapp_community_groups.group_key IS 'Group id digits without -group/@g.us; community_id NULL = checked, no community';
CREATE INDEX whatsapp_community_groups_comm_idx ON public.whatsapp_community_groups(workspace_id, community_id);
GRANT SELECT ON public.whatsapp_community_groups TO authenticated;
GRANT ALL ON public.whatsapp_community_groups TO service_role;
ALTER TABLE public.whatsapp_community_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read community groups" ON public.whatsapp_community_groups FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));

CREATE TABLE public.whatsapp_community_sync_state (
  instance_id text PRIMARY KEY,
  synced_at timestamptz NOT NULL DEFAULT now(),
  last_error text
);
GRANT ALL ON public.whatsapp_community_sync_state TO service_role;
ALTER TABLE public.whatsapp_community_sync_state ENABLE ROW LEVEL SECURITY;