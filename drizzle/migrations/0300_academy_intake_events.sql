CREATE TABLE public.academy_intake_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  external_id text NOT NULL CHECK (char_length(external_id) BETWEEN 1 AND 128),
  event text NOT NULL CHECK (event IN ('info', 'masterclass', 'checkout_started', 'purchase', 'waitlist')),
  status text NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'done', 'failed')),
  result jsonb,
  lead_id uuid,
  contact_id uuid,
  occurred_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT academy_intake_events_unique UNIQUE (workspace_id, external_id, event)
);

COMMENT ON TABLE public.academy_intake_events IS
  'Pedidos recebidos da myMIA Academy (/api/public/academy-lead-intake). Idempotência por external_id + event; sem dados pessoais.';

CREATE INDEX academy_intake_events_lead_idx ON public.academy_intake_events (lead_id) WHERE lead_id IS NOT NULL;
CREATE INDEX academy_intake_events_contact_idx ON public.academy_intake_events (contact_id) WHERE contact_id IS NOT NULL;

GRANT SELECT ON public.academy_intake_events TO authenticated;
GRANT ALL ON public.academy_intake_events TO service_role;

ALTER TABLE public.academy_intake_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view academy intake events"
  ON public.academy_intake_events FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin((SELECT auth.uid()))));