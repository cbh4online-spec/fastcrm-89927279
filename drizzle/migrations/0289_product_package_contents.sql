-- Conteúdo da embalagem (o que vem na caixa): lista simples de itens, sem HTML.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS package_contents text[];

COMMENT ON COLUMN public.products.package_contents IS
  'Conteúdo da embalagem: um item por posição, texto simples. Preenchido à mão ou pela importação do fornecedor (parsePackageContents em _shared/supplierAttributes.ts).';

-- Visitantes leem a tabela só por colunas de montra (0275): esta é uma coluna de apresentação.
GRANT SELECT (package_contents) ON public.products TO anon;

-- Montra pública: a coluna nova entra no fim (CREATE OR REPLACE VIEW só permite acrescentar).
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
  p.views_count, p.created_at, p.updated_at,
  p.package_contents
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