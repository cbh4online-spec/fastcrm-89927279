REVOKE SELECT ON public.products FROM anon;

GRANT SELECT (
  id, workspace_id, name, commercial_name, product_type, status, category, subcategory, line, store_category_id,
  base_price, currency, billing_type, billing_frequency, setup_fee, recurring_fee, activation_fee,
  tax_included, tax_rate_estimate_pct, tax_class, price_on_request, compare_at_price,
  promo_start_at, promo_end_at, promo_label, lowest_price_30d,
  short_description, commercial_description, benefits, conditions, main_benefits, features, use_cases,
  target_audience, problem_solved, specifications, demo_video_url, images, primary_image_index,
  sku, barcode, gtin, mpn, saft_product_code, brand, brand_logo_url, manufacturer, model, origin_country,
  warranty_months, warranty_type, product_condition,
  stock_status, stock_quantity, stock_reserved, track_stock, allow_backorder,
  min_order_quantity, order_multiple, pack_size, unit_name, unit_of_sale, total_units, delivery_mode,
  weight, weight_net, weight_gross, volume_value, volume_unit, volume_text, length_cm, width_cm, height_cm, package_type,
  store_published, store_featured, store_sort_order, store_visibility, store_slug,
  seo_title, seo_description, canonical_url, schema_type, tags, metadata, ai_commerce_gate_blocked,
  parent_product_id, variant_attributes, variant_label, views_count, created_at, updated_at,
  sheet_published, sheet_slug
) ON public.products TO anon;

COMMENT ON TABLE public.products IS
  'anon reads only the display columns granted by column (no cost, margin, commission, supplier or partner columns). New columns are not readable by visitors unless granted explicitly.';

-- Internal product lists: no visitor access, and the legacy catalogue view follows the caller''s row access.
ALTER VIEW public.product_catalog SET (security_invoker = true);
REVOKE SELECT ON public.product_catalog FROM anon;
REVOKE SELECT ON public.product_usage_stats FROM anon;
REVOKE SELECT ON public.partner_b2b_catalog_grouped FROM anon;