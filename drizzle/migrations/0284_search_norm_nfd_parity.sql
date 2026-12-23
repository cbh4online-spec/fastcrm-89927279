-- Paridade com a pesquisa da aplicação (normalizeSearchTerm): decompõe o texto (NFD)
-- e retira todos os sinais diacríticos, em vez da lista fixa de unaccent_safe, que
-- deixava de fora letras como "ñ" ("pena" não encontrava "Peña").
-- Substitui as funções de 20261207110000; pode ser aplicada antes ou depois de as
-- pesquisas estarem em uso.

CREATE OR REPLACE FUNCTION public.search_norm(c public.contacts)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT lower(regexp_replace(normalize(concat_ws(' ', c.name, c.email, c.company, c.tax_id, c.phone), NFD), '[\u0300-\u036F]', '', 'g'))
$$;

CREATE OR REPLACE FUNCTION public.search_norm(c public.companies)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT lower(regexp_replace(normalize(concat_ws(' ', c.name, c.legal_name, c.email, c.tax_id, c.industry, c.website, c.phone), NFD), '[\u0300-\u036F]', '', 'g'))
$$;

CREATE OR REPLACE FUNCTION public.search_norm(p public.products)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT lower(regexp_replace(normalize(concat_ws(' ', p.name, p.sku, p.category, p.brand, p.barcode), NFD), '[\u0300-\u036F]', '', 'g'))
$$;

NOTIFY pgrst, 'reload schema';
