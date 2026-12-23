-- Vigilância dos leads da Meta: estado de cada Página (genéricas e ENSI) e verificação a cada 30 minutos
-- pela edge function meta-leads-reconcile, que também recupera leads que não chegaram pelo webhook.

CREATE TABLE IF NOT EXISTS public.meta_lead_page_health (
  page_id text PRIMARY KEY CHECK (page_id ~ '^[0-9]{1,64}$'),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('generic', 'ensi')),
  page_name text,
  status text NOT NULL DEFAULT 'unknown' CHECK (status IN ('ok', 'error', 'unknown')),
  error_code integer,
  checked_at timestamptz,
  last_ok_at timestamptz,
  failing_since timestamptz,
  alerted_at timestamptz,
  recovered_total integer NOT NULL DEFAULT 0,
  last_recovered_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS meta_lead_page_health_workspace_idx ON public.meta_lead_page_health (workspace_id);

ALTER TABLE public.meta_lead_page_health ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.meta_lead_page_health TO service_role;
REVOKE ALL ON public.meta_lead_page_health FROM PUBLIC, anon;
GRANT SELECT ON public.meta_lead_page_health TO authenticated;

DROP POLICY IF EXISTS "workspace_members_read_meta_lead_page_health" ON public.meta_lead_page_health;
CREATE POLICY "workspace_members_read_meta_lead_page_health" ON public.meta_lead_page_health FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.workspace_members wm
    WHERE wm.user_id = (SELECT auth.uid()) AND wm.workspace_id = meta_lead_page_health.workspace_id
  ));

-- Segredo do agendador interno
INSERT INTO public._cron_config (key, value)
VALUES ('meta_leads_reconcile_cron_secret', gen_random_uuid()::text)
ON CONFLICT (key) DO NOTHING;

SELECT cron.unschedule('meta-leads-reconcile')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'meta-leads-reconcile');

SELECT cron.schedule(
  'meta-leads-reconcile',
  '11,41 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://eumnfkccyvlyoyjchiwe.supabase.co/functions/v1/meta-leads-reconcile',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT value FROM public._cron_config WHERE key = 'meta_leads_reconcile_cron_secret')
    ),
    body := jsonb_build_object('trigger', 'cron')
  );
  $$
);
