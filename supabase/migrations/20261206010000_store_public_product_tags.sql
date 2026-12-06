-- =====================================================================
-- Loja online: etiquetas do produto visíveis na ficha e pesquisáveis.
-- `product_tags` só é legível por membros do workspace; os visitantes da
-- loja leem as etiquetas por estas duas funções, que só devolvem dados de
-- produtos publicados (ativos, na loja, sem bloqueio de qualidade).
-- Não altera tabelas nem políticas existentes.
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_public_product_tags(p_product_id uuid)
RETURNS text[]
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(array_agg(x.tag ORDER BY x.tag), '{}'::text[])
    FROM (
      SELECT DISTINCT btrim(t.tag) AS tag
        FROM public.product_tags t
        JOIN public.products p ON p.id = t.product_id AND p.workspace_id = t.workspace_id
       WHERE t.product_id = p_product_id
         AND p.status = 'active'
         AND p.store_published = true
         AND coalesce(p.ai_commerce_gate_blocked, false) = false
         AND btrim(coalesce(t.tag, '')) <> ''
       LIMIT 30
    ) x
$$;

-- Produtos publicados de uma loja cuja etiqueta contém o termo pesquisado.
CREATE OR REPLACE FUNCTION public.search_public_store_product_ids_by_tag(p_workspace_id uuid, p_term text)
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT DISTINCT p.id
    FROM public.product_tags t
    JOIN public.products p ON p.id = t.product_id AND p.workspace_id = t.workspace_id
   WHERE t.workspace_id = p_workspace_id
     AND length(btrim(coalesce(p_term, ''))) >= 2
     AND lower(t.tag) LIKE '%' || replace(replace(replace(lower(btrim(p_term)), '\', '\\'), '%', '\%'), '_', '\_') || '%' ESCAPE '\'
     AND p.status = 'active'
     AND p.store_published = true
     AND coalesce(p.ai_commerce_gate_blocked, false) = false
   LIMIT 200
$$;

REVOKE ALL ON FUNCTION public.get_public_product_tags(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.search_public_store_product_ids_by_tag(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_product_tags(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.search_public_store_product_ids_by_tag(uuid, text) TO anon, authenticated, service_role;

CREATE INDEX IF NOT EXISTS idx_product_tags_workspace_tag_lower
  ON public.product_tags (workspace_id, lower(tag));
