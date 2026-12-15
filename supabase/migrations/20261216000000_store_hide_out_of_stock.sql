-- Loja pública: opção por loja para esconder produtos sem stock.
-- Aplicada numa política RLS RESTRICTIVE, por isso vale para todas as leituras da loja
-- (lista, pesquisa, página do produto, recomendações) sem mexer em cada consulta e sem
-- poder ser contornada por outras políticas públicas (ex.: sheet_published).
-- Os membros do workspace continuam a ver todos os produtos.

ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS hide_out_of_stock boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.store_settings.hide_out_of_stock IS
  'Quando true, os produtos sem stock (ver product_is_store_out_of_stock) não aparecem na loja pública.';

-- Sem stock = estado «out_of_stock», ou stock controlado sem unidades livres,
-- ou fornecedores com informação de stock e nenhum com stock (nível high/low ou quantidade > 0).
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
    COALESCE(p_stock_status = 'out_of_stock', false)
    OR (COALESCE(p_track_stock, false) AND p_stock_quantity IS NOT NULL
        AND p_stock_quantity - GREATEST(COALESCE(p_stock_reserved, 0), 0) <= 0)
    OR (
      -- Fornecedores com informação de stock (nível ou quantidade) e nenhum com stock.
      EXISTS (SELECT 1 FROM public.supplier_products sp
              WHERE sp.product_id = p_product_id
                AND (sp.reported_stock_level IS NOT NULL OR sp.reported_stock_qty IS NOT NULL))
      AND NOT EXISTS (SELECT 1 FROM public.supplier_products sp
              WHERE sp.product_id = p_product_id
                AND (sp.reported_stock_level IN ('high', 'low') OR COALESCE(sp.reported_stock_qty, 0) > 0))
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

DROP POLICY IF EXISTS "Store hides out-of-stock products" ON public.products;
CREATE POLICY "Store hides out-of-stock products"
  ON public.products AS RESTRICTIVE FOR SELECT
  TO anon, authenticated
  USING (
    NOT COALESCE(
      store_published = true
      -- Fichas técnicas públicas (sheet_published) têm publicação própria: não são escondidas.
      AND NOT COALESCE(sheet_published, false)
      AND public.store_hides_out_of_stock(workspace_id)
      AND public.product_is_store_out_of_stock(id, stock_status, track_stock, stock_quantity, stock_reserved),
      false
    )
    -- Membros e super-admin: verificação por conjunto (AGENTS.md: nada de is_workspace_member por linha).
    OR workspace_id IN (SELECT public.get_user_workspace_ids())
    OR COALESCE((SELECT public.is_super_admin(auth.uid())), false)
  );

-- Loja Vigia Total (workspace Ajax Systems): pedido do dono da loja, 15/12/2026.
UPDATE public.store_settings
  SET hide_out_of_stock = true
  WHERE workspace_id = '1d208cbe-3285-45d0-8d9e-7d2bd6e9b2d6';
