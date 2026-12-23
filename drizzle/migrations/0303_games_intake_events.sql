CREATE TABLE public.games_intake_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  external_id text NOT NULL CHECK (char_length(external_id) BETWEEN 1 AND 128),
  event text NOT NULL CHECK (event IN ('lead_created', 'account_created', 'game_started', 'free_limit_reached', 'game_finished', 'purchase_paid', 'purchase_refunded', 'coupon_redeemed')),
  status text NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'done', 'failed')),
  result jsonb,
  lead_id uuid,
  contact_id uuid,
  opportunity_id uuid,
  occurred_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT games_intake_events_unique UNIQUE (workspace_id, external_id)
);

COMMENT ON TABLE public.games_intake_events IS
  'Pedidos recebidos do PARE Games (/api/public/games-intake). Idempotência por external_id; sem dados pessoais.';

CREATE INDEX games_intake_events_lead_idx ON public.games_intake_events (lead_id) WHERE lead_id IS NOT NULL;
CREATE INDEX games_intake_events_contact_idx ON public.games_intake_events (contact_id) WHERE contact_id IS NOT NULL;

GRANT SELECT ON public.games_intake_events TO authenticated;
GRANT ALL ON public.games_intake_events TO service_role;

ALTER TABLE public.games_intake_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view games intake events"
  ON public.games_intake_events FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin((SELECT auth.uid()))));