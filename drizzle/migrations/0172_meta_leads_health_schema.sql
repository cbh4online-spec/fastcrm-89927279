CREATE TABLE IF NOT EXISTS public.meta_lead_page_health (page_id text PRIMARY KEY CHECK (page_id ~ '^[0-9]{1,64}$'), workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE, source text NOT NULL CHECK (source IN ('generic','ensi')), page_name text, status text NOT NULL DEFAULT 'unknown' CHECK (status IN ('ok','error','unknown')), error_code integer, checked_at timestamptz, last_ok_at timestamptz, failing_since timestamptz, alerted_at timestamptz, recovered_total integer NOT NULL DEFAULT 0, last_recovered_at timestamptz, updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.meta_lead_page_health TO service_role;
GRANT SELECT ON public.meta_lead_page_health TO authenticated;
REVOKE ALL ON public.meta_lead_page_health FROM PUBLIC, anon;
ALTER TABLE public.meta_lead_page_health ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS meta_lead_page_health_workspace_idx ON public.meta_lead_page_health (workspace_id);
DROP POLICY IF EXISTS "workspace_members_read_meta_lead_page_health" ON public.meta_lead_page_health;
CREATE POLICY "workspace_members_read_meta_lead_page_health" ON public.meta_lead_page_health FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.user_id = (SELECT auth.uid()) AND wm.workspace_id = meta_lead_page_health.workspace_id));