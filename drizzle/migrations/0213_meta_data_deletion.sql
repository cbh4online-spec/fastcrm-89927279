ALTER TABLE public.meta_lead_pages
  ADD COLUMN IF NOT EXISTS authorized_by_fb_user_id text;

COMMENT ON COLUMN public.meta_lead_pages.authorized_by_fb_user_id IS
  'ID (à escala da app) do utilizador do Facebook que autorizou a Página. Usado só pelo callback meta-data-deletion; nunca devolvido ao browser.';

CREATE INDEX IF NOT EXISTS meta_lead_pages_authorized_by_fb_user_id_idx
  ON public.meta_lead_pages (authorized_by_fb_user_id)
  WHERE authorized_by_fb_user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.meta_data_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  confirmation_code text NOT NULL UNIQUE CHECK (confirmation_code ~ '^[0-9a-f]{32}$'),
  facebook_user_id text NOT NULL CHECK (facebook_user_id ~ '^[0-9]{1,64}$'),
  kind text NOT NULL CHECK (kind IN ('deletion', 'deauthorize')),
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'completed', 'failed')),
  pages_affected integer NOT NULL DEFAULT 0 CHECK (pages_affected >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

COMMENT ON TABLE public.meta_data_deletion_requests IS
  'Pedidos de eliminação de dados e desautorização da app Meta (callback meta-data-deletion). Só service role.';

CREATE INDEX IF NOT EXISTS meta_data_deletion_requests_facebook_user_id_idx
  ON public.meta_data_deletion_requests (facebook_user_id);

ALTER TABLE public.meta_data_deletion_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.meta_data_deletion_requests FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.meta_data_deletion_requests TO service_role;

CREATE OR REPLACE FUNCTION public.meta_data_deletion_status(p_code text)
RETURNS TABLE (status text, created_at timestamptz, completed_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.status, r.created_at, r.completed_at
  FROM public.meta_data_deletion_requests r
  WHERE p_code ~ '^[0-9a-f]{32}$'
    AND r.confirmation_code = p_code
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.meta_data_deletion_status(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.meta_data_deletion_status(text) TO anon, authenticated, service_role;