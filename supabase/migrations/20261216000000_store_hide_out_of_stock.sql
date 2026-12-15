-- Loja pública: opção por loja para esconder produtos sem stock.
-- Aplicada na política RLS de leitura pública, por isso vale para todas as leituras
-- anónimas da loja (lista, pesquisa, página do produto, recomendações) sem mexer em cada consulta.

ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS hide_out_of_stock boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.store_settings.hide_out_of_stock IS
  'Quando true, os produtos sem stock (ver product_is_store_out_of_stock) não aparecem na loja pública.';

-- Sem stock = estado «out_of_stock», ou stock controlado sem unidades livres,
-- ou todos os fornecedores com nível reportado a indicar «none».
CREATE OR REPLACE FUNCTION public.product_is_store_out_of_stock(
  p_product_id uuid,
  p_stock_status public.stock_status,
  p_track_stock boolean,
  p_stock_quantity numeric,
  p_stock_reserved numeric
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p_stock_status = 'out_of_stock'
    OR (COALESCE(p_track_stock, false) AND p_stock_quantity IS NOT NULL
        AND p_stock_quantity - GREATEST(COALESCE(p_stock_reserved, 0), 0) <= 0)
    OR (
      EXISTS (SELECT 1 FROM public.supplier_products sp
              WHERE sp.product_id = p_product_id AND sp.reported_stock_level IS NOT NULL)
      AND NOT EXISTS (SELECT 1 FROM public.supplier_products sp
              WHERE sp.product_id = p_product_id AND COALESCE(sp.reported_stock_level, '') <> 'none'
                AND sp.reported_stock_level IS NOT NULL)
    );
$$;

CREATE OR REPLACE FUNCTION public.store_hides_out_of_stock(p_workspace_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT ss.hide_out_of_stock FROM public.store_settings ss WHERE ss.workspace_id = p_workspace_id LIMIT 1),
    false
  );
$$;

DROP POLICY IF EXISTS "Public can view store-published products" ON public.products;
CREATE POLICY "Public can view store-published products"
  ON public.products FOR SELECT
  USING (
    store_published = true
    AND NOT (
      public.store_hides_out_of_stock(workspace_id)
      AND public.product_is_store_out_of_stock(id, stock_status, track_stock, stock_quantity, stock_reserved)
    )
  );

-- Loja Vigia Total (workspace Ajax Systems): pedido do dono da loja, 15/12/2026.
UPDATE public.store_settings
  SET hide_out_of_stock = true
  WHERE workspace_id = '1d208cbe-3285-45d0-8d9e-7d2bd6e9b2d6';
