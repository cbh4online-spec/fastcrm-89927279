-- Pesquisa sem acentos nem maiúsculas em contactos, empresas e produtos.
-- Campos calculados (funções sobre a linha): o PostgREST aceita-os em filtros
-- (?search_norm=ilike.*joao*), não entram em select=* nem em inserts/updates,
-- por isso não alteram as tabelas nem o código que copia linhas.
-- As leads já têm a sua própria coluna search_norm e não são tocadas.

CREATE OR REPLACE FUNCTION public.search_norm(c public.contacts)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT lower(public.unaccent_safe(concat_ws(' ', c.name, c.email, c.company, c.tax_id, c.phone)))
$$;

CREATE OR REPLACE FUNCTION public.search_norm(c public.companies)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT lower(public.unaccent_safe(concat_ws(' ', c.name, c.legal_name, c.email, c.tax_id, c.industry, c.website, c.phone)))
$$;

CREATE OR REPLACE FUNCTION public.search_norm(p public.products)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT lower(public.unaccent_safe(concat_ws(' ', p.name, p.sku, p.category, p.brand, p.barcode)))
$$;

REVOKE ALL ON FUNCTION public.search_norm(public.contacts) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.search_norm(public.companies) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.search_norm(public.products) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_norm(public.contacts) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.search_norm(public.companies) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.search_norm(public.products) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
