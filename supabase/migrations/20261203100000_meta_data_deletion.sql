-- Requisitos da App Review da Meta: callback de eliminação de dados / desautorização.
-- 1) meta_lead_pages guarda o ID do utilizador do Facebook que autorizou a Página (só servidor).
-- 2) meta_data_deletion_requests regista cada pedido (só service role).
-- 3) meta_data_deletion_status(p_code) devolve apenas o estado de um pedido para a página pública /data-deletion.

-- 1) Utilizador do Facebook que autorizou a ligação (fluxo «Ligar com o Facebook»; null para tokens colados).
ALTER TABLE public.meta_lead_pages
  ADD COLUMN IF NOT EXISTS authorized_by_fb_user_id text;

COMMENT ON COLUMN public.meta_lead_pages.authorized_by_fb_user_id IS
  'ID (à escala da app) do utilizador do Facebook que autorizou a Página. Usado só pelo callback meta-data-deletion; nunca devolvido ao browser.';

CREATE INDEX IF NOT EXISTS meta_lead_pages_authorized_by_fb_user_id_idx
  ON public.meta_lead_pages (authorized_by_fb_user_id)
  WHERE authorized_by_fb_user_id IS NOT NULL;

-- 2) Pedidos de eliminação / desautorização recebidos da Meta.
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
-- Sem políticas: nenhum acesso pelo cliente.
REVOKE ALL ON TABLE public.meta_data_deletion_requests FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.meta_data_deletion_requests TO service_role;

-- 3) Estado de um pedido pelo código de confirmação (128 bits aleatórios): só estado e datas.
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
