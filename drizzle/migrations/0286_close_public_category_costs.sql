REVOKE SELECT ON public.product_categories FROM anon;
GRANT SELECT (id, workspace_id, name, description, color, icon, position, is_active, created_at, updated_at, image_url, parent_id, slug, store_visible, variant_display_mode)
  ON public.product_categories TO anon;
COMMENT ON TABLE public.product_categories IS 'anon reads only the display columns granted by column (no default cost, commission, tax or margin columns). New columns are not readable by visitors unless granted explicitly.';
NOTIFY pgrst, 'reload schema';