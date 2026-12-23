CREATE OR REPLACE VIEW public.public_store_products
WITH (security_invoker = false, security_barrier = true) AS
SELECT
  p.id, p.workspace_id, p.name, p.commercial_name, p.product_type, p.status,
  p.category, p.subcategory, p.line, p.store_category_id,
  p.base_price, p.currency, p.billing_type, p.billing_frequency,
  p.setup_fee, p.recurring_fee, p.activation_fee,
  p.tax_included, p.tax_rate_estimate_pct, p.tax_class,
  p.price_on_request, p.compare_at_price, p.promo_start_at, p.promo_end_at, p.promo_label, p.lowest_price_30d,
  p.short_description, p.commercial_description, p.benefits, p.conditions,
  p.main_benefits, p.features, p.use_cases, p.target_audience, p.problem_solved,
  p.specifications, p.demo_video_url, p.images, p.primary_image_index,
  p.sku, p.barcode, p.gtin, p.mpn, p.saft_product_code,
  p.brand, p.brand_logo_url, p.manufacturer, p.model, p.origin_country,
  p.warranty_months, p.warranty_type, p.product_condition,
  p.stock_status, p.stock_quantity, p.stock_reserved, p.track_stock, p.allow_backorder,
  p.min_order_quantity, p.order_multiple, p.pack_size, p.unit_name, p.unit_of_sale, p.total_units,
  p.delivery_mode,
  p.weight, p.weight_net, p.weight_gross, p.volume_value, p.volume_unit, p.volume_text,
  p.length_cm, p.width_cm, p.height_cm, p.package_type,
  p.store_published, p.store_featured, p.store_sort_order, p.store_visibility, p.store_slug,
  p.seo_title, p.seo_description, p.canonical_url, p.schema_type,
  p.tags, p.metadata, p.ai_commerce_gate_blocked,
  p.parent_product_id, p.variant_attributes, p.variant_label,
  p.views_count, p.created_at, p.updated_at
FROM public.products p
WHERE p.store_published = true
  AND (
    NOT COALESCE(
      public.store_hides_out_of_stock(p.workspace_id)
      AND public.product_is_store_out_of_stock(p.id, p.stock_status, p.track_stock, (p.stock_quantity)::numeric, (p.stock_reserved)::numeric),
      false)
    OR p.workspace_id IN (SELECT public.get_user_workspace_ids())
    OR COALESCE((SELECT public.is_super_admin(auth.uid())), false)
  );

COMMENT ON VIEW public.public_store_products IS
  'Montra pública: só produtos publicados na loja e só campos sem custos, margens ou dados de fornecedor. A loja lê daqui, nunca de products.';

REVOKE ALL ON public.public_store_products FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_store_products TO anon, authenticated;
GRANT ALL ON public.public_store_products TO service_role;

CREATE OR REPLACE FUNCTION public.search_public_store_products(p_workspace_id uuid, p_term text, p_limit integer DEFAULT 150)
RETURNS TABLE(product_id uuid, rank integer)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH term AS (
    SELECT lower(public.unaccent(btrim(left(coalesce(p_term, ''), 100)))) AS t
  ),
  words AS (
    SELECT DISTINCT replace(replace(replace(w, '\', '\\'), '%', '\%'), '_', '\_') AS w
      FROM term, regexp_split_to_table(term.t, '[\s,;()"'']+') AS w
     WHERE length(w) >= 2
     LIMIT 8
  ),
  candidates AS (
    SELECT
      p.id,
      p.name,
      lower(coalesce(p.sku, '')) AS sku_l,
      lower(public.unaccent(coalesce(p.name, ''))) AS name_l,
      lower(public.unaccent(concat_ws(' ',
        p.name, p.sku, p.barcode, p.saft_product_code, p.short_description,
        array_to_string(p.tags, ' '),
        (SELECT string_agg(t.tag, ' ') FROM public.product_tags t
          WHERE t.product_id = p.id AND t.workspace_id = p.workspace_id),
        (SELECT string_agg(v.sku, ' ') FROM public.product_variants v
          WHERE v.product_id = p.id AND v.workspace_id = p.workspace_id AND v.is_active = true)
      ))) AS hay
    FROM public.public_store_products p
    WHERE p.workspace_id = p_workspace_id
      AND p.status = 'active'
      AND coalesce(p.ai_commerce_gate_blocked, false) = false
  )
  SELECT c.id,
         CASE
           WHEN c.sku_l <> '' AND c.sku_l = (SELECT t FROM term) THEN 0
           WHEN c.sku_l <> '' AND position((SELECT t FROM term) IN c.sku_l) > 0 THEN 1
           WHEN NOT EXISTS (SELECT 1 FROM words w WHERE c.name_l NOT LIKE '%' || w.w || '%' ESCAPE '\') THEN 2
           ELSE 3
         END AS rank
    FROM candidates c
   WHERE EXISTS (SELECT 1 FROM words)
     AND NOT EXISTS (SELECT 1 FROM words w WHERE c.hay NOT LIKE '%' || w.w || '%' ESCAPE '\')
   ORDER BY 2, c.name, c.id
   LIMIT LEAST(GREATEST(coalesce(p_limit, 150), 1), 150)
$function$;

REVOKE ALL ON FUNCTION public.search_public_store_products(uuid, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_public_store_products(uuid, text, integer) TO anon, authenticated, service_role;