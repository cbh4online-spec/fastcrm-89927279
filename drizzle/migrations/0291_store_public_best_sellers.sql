-- «Mais vendidos» dos templates da loja: totais por produto para visitantes.
-- A loja pública (anon) não pode ler store_orders (só membros e o próprio cliente),
-- por isso a faixa ficava sempre escondida para quem visita a loja.
-- Esta função devolve só ids de produtos PUBLICADOS da loja e as unidades vendidas
-- em encomendas pagas desse workspace: nenhuma encomenda, cliente, valor ou data sai daqui.
-- Não altera tabelas nem políticas; só cria a função.

CREATE OR REPLACE FUNCTION public.get_public_store_best_sellers(p_workspace_id uuid, p_limit integer DEFAULT 48)
RETURNS TABLE (product_id uuid, units bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH sold AS (
    SELECT
      NULLIF(COALESCE(item->>'product_id', item->>'productId'), '') AS pid,
      GREATEST(COALESCE((item->>'quantity')::numeric, 1), 0) AS qty
    FROM public.store_orders o
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE WHEN jsonb_typeof(o.items) = 'array' THEN o.items ELSE '[]'::jsonb END
    ) AS item
    WHERE o.workspace_id = p_workspace_id
      AND o.status = 'paid'
  )
  SELECT p.id AS product_id, SUM(s.qty)::bigint AS units
  FROM sold s
  JOIN public.public_store_products p
    ON p.id::text = s.pid
   AND p.workspace_id = p_workspace_id
   AND p.status = 'active'
   AND COALESCE(p.ai_commerce_gate_blocked, false) = false
  GROUP BY p.id
  HAVING SUM(s.qty) > 0
  ORDER BY units DESC, p.id
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 48), 1), 48);
$$;

COMMENT ON FUNCTION public.get_public_store_best_sellers(uuid, integer) IS
  'Mais vendidos da loja pública: unidades em encomendas pagas por produto publicado (sem dados das encomendas). Usada pelos templates da loja.';

REVOKE ALL ON FUNCTION public.get_public_store_best_sellers(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_store_best_sellers(uuid, integer) TO anon, authenticated;
