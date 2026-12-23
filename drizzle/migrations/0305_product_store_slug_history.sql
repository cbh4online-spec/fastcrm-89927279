-- Endereço dos produtos na loja: nome + referência, e os endereços antigos continuam a abrir a ficha certa.

-- 1) Endereço sugerido: nome sem a referência repetida (até 60 caracteres, palavras inteiras) + referência.
CREATE OR REPLACE FUNCTION public.product_store_slug_suggestion(_name text, _sku text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $function$
DECLARE
  max_name constant int := 60;
  name_slug text := COALESCE(public.slugify_text(_name), '');
  sku_slug text := COALESCE(public.slugify_text(_sku), '');
  parts text[];
  piece text;
  short text := '';
  word text;
  cut boolean := false;
BEGIN
  IF sku_slug = '' THEN
    RETURN NULLIF(name_slug, '');
  END IF;

  -- A referência sai do meio do nome. Se o nome só traz o início dela
  -- (ex.: «DS-2CD1367G3-LIU» em «DS-2CD1367G3-LIU(4mm)»), sai esse início.
  parts := string_to_array(sku_slug, '-');
  FOR i IN REVERSE cardinality(parts)..1 LOOP
    piece := array_to_string(parts[1:i], '-');
    EXIT WHEN i < cardinality(parts) AND (i < 2 OR length(piece) < 6 OR piece !~ '[0-9]');
    IF position('-' || piece || '-' IN '-' || name_slug || '-') > 0 THEN
      name_slug := trim(both '-' FROM replace('-' || name_slug || '-', '-' || piece || '-', '-'));
      EXIT;
    END IF;
  END LOOP;

  FOREACH word IN ARRAY string_to_array(name_slug, '-') LOOP
    IF length(short) + length(word) > max_name THEN
      cut := true;
      EXIT;
    END IF;
    short := short || '-' || word;
  END LOOP;
  short := trim(both '-' FROM short);
  -- Sem palavras de ligação penduradas no fim («…-com-») nem, se o nome foi cortado, números soltos («…-e-2-»).
  WHILE short ~ '-(a|o|as|os|e|ou|de|do|da|dos|das|em|no|na|nos|nas|com|sem|para|por|ate|um|uma|via|the|with|for|and)$'
     OR (cut AND short ~ '-[0-9]{1,2}$') LOOP
    short := regexp_replace(short, '-[a-z0-9]+$', '');
  END LOOP;

  RETURN CASE WHEN short = '' THEN sku_slug ELSE short || '-' || sku_slug END;
END;
$function$;

-- 2) Endereços anteriores de cada produto.
CREATE TABLE IF NOT EXISTS public.product_store_slug_history (
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  slug text NOT NULL,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, slug)
);
CREATE INDEX IF NOT EXISTS product_store_slug_history_product_idx
  ON public.product_store_slug_history (product_id);
ALTER TABLE public.product_store_slug_history ENABLE ROW LEVEL SECURITY;
-- Só o gatilho e as funções abaixo mexem aqui.
REVOKE ALL ON public.product_store_slug_history FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.product_store_slug_history TO service_role;

CREATE OR REPLACE FUNCTION public.record_product_store_slug_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.product_store_slug_history (workspace_id, slug, product_id)
  VALUES (OLD.workspace_id, OLD.store_slug, NEW.id)
  ON CONFLICT (workspace_id, slug)
    DO UPDATE SET product_id = EXCLUDED.product_id, created_at = now();
  RETURN NULL;
END;
$function$;
REVOKE ALL ON FUNCTION public.record_product_store_slug_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_record_product_store_slug_change ON public.products;
CREATE TRIGGER trg_record_product_store_slug_change
  AFTER UPDATE ON public.products
  FOR EACH ROW
  WHEN (OLD.store_slug IS NOT NULL AND OLD.store_slug IS DISTINCT FROM NEW.store_slug)
  EXECUTE FUNCTION public.record_product_store_slug_change();

-- 3) Endereço antigo → endereço atual, só de produtos que a loja mostra.
CREATE OR REPLACE FUNCTION public.resolve_product_store_slug(p_workspace_id uuid, p_slug text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT p.store_slug
  FROM public.product_store_slug_history h
  JOIN public.products p ON p.id = h.product_id AND p.workspace_id = h.workspace_id
  WHERE h.workspace_id = p_workspace_id
    AND h.slug = lower(p_slug)
    AND p.store_published = true
    AND p.status = 'active'
    AND COALESCE(p.ai_commerce_gate_blocked, false) = false
$function$;
REVOKE ALL ON FUNCTION public.resolve_product_store_slug(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_product_store_slug(uuid, text) TO anon, authenticated, service_role;

-- 4) Produtos novos nascem com nome + referência. Ao publicar, um endereço que ainda é só a referência
--    (nome completado depois da importação) passa a nome + referência. Endereços escritos à mão ficam.
CREATE OR REPLACE FUNCTION public.products_set_store_slug()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  base_slug text;
  candidate text;
  i int := 1;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.store_slug IS NOT DISTINCT FROM OLD.store_slug
     AND NULLIF(btrim(NEW.store_slug), '') IS NOT NULL THEN
    IF NEW.store_published IS TRUE AND OLD.store_published IS NOT TRUE
       AND NEW.store_slug = public.slugify_text(NEW.sku) THEN
      base_slug := public.product_store_slug_suggestion(NEW.name, NEW.sku);
    ELSE
      RETURN NEW;
    END IF;
  ELSIF NULLIF(btrim(NEW.store_slug), '') IS NULL THEN
    base_slug := public.product_store_slug_suggestion(NEW.name, NEW.sku);
  ELSE
    base_slug := public.slugify_text(NEW.store_slug);
  END IF;
  base_slug := COALESCE(NULLIF(base_slug, ''), left(NEW.id::text, 8));

  candidate := base_slug;
  WHILE EXISTS (
    SELECT 1 FROM public.products
    WHERE workspace_id = NEW.workspace_id
      AND store_slug = candidate
      AND id <> NEW.id
  ) LOOP
    i := i + 1;
    candidate := base_slug || '-' || i::text;
  END LOOP;

  NEW.store_slug := candidate;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_products_set_store_slug ON public.products;
CREATE TRIGGER trg_products_set_store_slug
  BEFORE INSERT OR UPDATE OF name, store_slug, store_published ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.products_set_store_slug();

NOTIFY pgrst, 'reload schema';
