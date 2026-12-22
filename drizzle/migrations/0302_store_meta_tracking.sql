-- Medição Meta por loja (pixel + API de conversões).
-- * store_meta_credentials: token da API de conversões, só lido pelo servidor (service_role).
-- * store_order_meta_signals: consentimento e identificadores do browser de cada encomenda, gravados
--   só com consentimento de marketing; servem para enviar a compra quando o pagamento é confirmado.
-- * get/set_store_meta_tracking: definições (dono, administrador ou gestor do workspace).
-- * get_store_order_purchase_signal: o que a página de sucesso precisa para registar a compra,
--   sem dados pessoais e só depois de paga.

CREATE TABLE IF NOT EXISTS public.store_meta_credentials (
  workspace_id uuid PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  capi_token text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.store_meta_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.store_meta_credentials FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_meta_credentials TO service_role;

CREATE TABLE IF NOT EXISTS public.store_order_meta_signals (
  order_id uuid PRIMARY KEY REFERENCES public.store_orders(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  fbp text,
  fbc text,
  user_agent text,
  source_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  error text
);
ALTER TABLE public.store_order_meta_signals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.store_order_meta_signals FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_order_meta_signals TO service_role;

-- O token estava numa coluna que qualquer membro do workspace podia ler: passa para a tabela protegida.
INSERT INTO public.store_meta_credentials (workspace_id, capi_token)
SELECT workspace_id, btrim(facebook_capi_token)
  FROM public.store_settings
 WHERE nullif(btrim(facebook_capi_token), '') IS NOT NULL
ON CONFLICT (workspace_id) DO NOTHING;
UPDATE public.store_settings SET facebook_capi_token = NULL WHERE facebook_capi_token IS NOT NULL;

CREATE OR REPLACE FUNCTION public.get_store_meta_tracking(p_workspace_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_workspace_manager_or_admin(p_workspace_id, auth.uid()) THEN
    RAISE EXCEPTION 'Sem permissão' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'pixel_id', (SELECT coalesce(s.facebook_pixel_id, '') FROM public.store_settings s WHERE s.workspace_id = p_workspace_id),
    'has_capi_token', EXISTS (SELECT 1 FROM public.store_meta_credentials c WHERE c.workspace_id = p_workspace_id)
  );
END;
$function$;

-- p_capi_token: null = manter o atual; '' = remover; texto = substituir.
CREATE OR REPLACE FUNCTION public.set_store_meta_tracking(p_workspace_id uuid, p_pixel_id text, p_capi_token text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_pixel text := nullif(btrim(coalesce(p_pixel_id, '')), '');
  v_token text := btrim(p_capi_token);
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_workspace_manager_or_admin(p_workspace_id, auth.uid()) THEN
    RAISE EXCEPTION 'Sem permissão' USING ERRCODE = '42501';
  END IF;
  IF v_pixel IS NOT NULL AND v_pixel !~ '^[0-9]{10,20}$' THEN
    RAISE EXCEPTION 'O ID do pixel só tem números (10 a 20 dígitos)' USING ERRCODE = '22023';
  END IF;
  IF v_token <> '' AND (length(v_token) NOT BETWEEN 20 AND 1000 OR v_token !~ '^[A-Za-z0-9_|.-]+$') THEN
    RAISE EXCEPTION 'O token de acesso não é válido' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.store_settings (workspace_id, facebook_pixel_id)
  VALUES (p_workspace_id, v_pixel)
  ON CONFLICT (workspace_id) DO UPDATE SET facebook_pixel_id = excluded.facebook_pixel_id, updated_at = now();

  IF v_token = '' THEN
    DELETE FROM public.store_meta_credentials WHERE workspace_id = p_workspace_id;
  ELSIF v_token IS NOT NULL THEN
    INSERT INTO public.store_meta_credentials (workspace_id, capi_token)
    VALUES (p_workspace_id, v_token)
    ON CONFLICT (workspace_id) DO UPDATE SET capi_token = excluded.capi_token, updated_at = now();
  END IF;

  RETURN public.get_store_meta_tracking(p_workspace_id);
END;
$function$;

-- Sem dados pessoais. Só responde com valores nos 2 dias a seguir ao pagamento, o prazo em que a
-- Meta reconhece o evento do browser e o do servidor como a mesma compra.
-- `id` é o do catálogo da Meta (SKU do produto, senão o id), também quando a linha é de uma variante;
-- `product_id` é o id usado no GA4 nos outros eventos.
CREATE OR REPLACE FUNCTION public.get_store_order_purchase_signal(p_order_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT coalesce((
    SELECT jsonb_build_object(
      'paid', true,
      'value', o.total,
      'currency', upper(coalesce(nullif(o.currency, ''), 'EUR')),
      'contents', coalesce((
        SELECT jsonb_agg(jsonb_build_object(
          'id', coalesce(nullif(btrim(p.sku), ''), i.item->>'product_id'),
          'product_id', i.item->>'product_id',
          'quantity', coalesce((i.item->>'quantity')::numeric, 1),
          'item_price', coalesce((i.item->>'unit_price')::numeric, 0)
        ) ORDER BY i.pos)
          FROM jsonb_array_elements(CASE WHEN jsonb_typeof(o.items) = 'array' THEN o.items ELSE '[]'::jsonb END) WITH ORDINALITY AS i(item, pos)
          LEFT JOIN public.products p ON p.id::text = i.item->>'product_id' AND p.workspace_id = o.workspace_id
         WHERE i.item->>'product_id' IS NOT NULL
      ), '[]'::jsonb)
    )
      FROM public.store_orders o
     WHERE o.id = p_order_id
       AND o.status IN ('paid', 'processing', 'shipped', 'delivered')
       AND o.paid_at > now() - interval '2 days'
  ), '{"paid": false}'::jsonb);
$function$;

REVOKE ALL ON FUNCTION public.get_store_meta_tracking(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_store_meta_tracking(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_store_meta_tracking(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_store_meta_tracking(uuid, text, text) TO authenticated;
REVOKE ALL ON FUNCTION public.get_store_order_purchase_signal(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_store_order_purchase_signal(uuid) TO anon, authenticated, service_role;
