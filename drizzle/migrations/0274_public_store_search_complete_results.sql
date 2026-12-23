CREATE OR REPLACE FUNCTION public.search_public_store_products(p_workspace_id uuid, p_term text, p_limit integer DEFAULT 150)
RETURNS TABLE(product_id uuid, rank integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
WITH term AS (SELECT lower(public.unaccent(btrim(left(coalesce(p_term, ''), 100)))) AS t),
words AS (
 SELECT DISTINCT replace(replace(replace(w, '\', '\\'), '%', '\%'), '_', '\_') AS w
 FROM term, regexp_split_to_table(term.t, '[\s,;()"'']+') AS w WHERE length(w) >= 2 LIMIT 8
),
candidates AS (
 SELECT p.id, p.name, lower(coalesce(p.sku, '')) AS sku_l,
 lower(public.unaccent(coalesce(p.name, ''))) AS name_l,
 lower(public.unaccent(concat_ws(' ', p.name, p.sku, p.barcode, p.saft_product_code, p.short_description,
 array_to_string(p.tags, ' '),
 (SELECT string_agg(t.tag, ' ') FROM public.product_tags t WHERE t.product_id = p.id AND t.workspace_id = p.workspace_id),
 (SELECT string_agg(v.sku, ' ') FROM public.product_variants v WHERE v.product_id = p.id AND v.workspace_id = p.workspace_id AND v.is_active = true)
 ))) AS hay FROM public.public_store_products p
 WHERE p.workspace_id = p_workspace_id AND p.status = 'active' AND coalesce(p.ai_commerce_gate_blocked, false) = false
)
SELECT c.id, CASE
 WHEN c.sku_l <> '' AND c.sku_l = (SELECT t FROM term) THEN 0
 WHEN c.sku_l <> '' AND position((SELECT t FROM term) IN c.sku_l) > 0 THEN 1
 WHEN NOT EXISTS (SELECT 1 FROM words w WHERE c.name_l NOT LIKE '%' || w.w || '%' ESCAPE '\') THEN 2 ELSE 3 END AS rank
FROM candidates c WHERE EXISTS (SELECT 1 FROM words)
 AND NOT EXISTS (SELECT 1 FROM words w WHERE c.hay NOT LIKE '%' || w.w || '%' ESCAPE '\')
ORDER BY 2, c.name, c.id
LIMIT CASE WHEN p_limit IS NULL THEN NULL ELSE LEAST(GREATEST(p_limit, 1), 150) END
$function$;
REVOKE ALL ON FUNCTION public.search_public_store_products(uuid, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_public_store_products(uuid, text, integer) TO anon, authenticated, service_role;