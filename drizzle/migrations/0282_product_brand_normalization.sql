-- Marcas sem repetidos por maiúsculas/minúsculas (produto base FastCRM, todos os workspaces)
--
-- Regra: duas marcas são a mesma quando têm a mesma chave (minúsculas, sem acentos,
-- sem espaços, hífenes nem pontuação): "HIKVISION" = "Hikvision", "UR FOG" = "URFOG",
-- "V-SOL" = "VSOL". Cada gravação de products.brand (manual, importação, fornecedor,
-- Completar fichas) passa pelo gatilho, que:
--   1. limpa espaços a mais;
--   2. se o workspace tiver um sinónimo para essa chave (product_brand_aliases), usa a
--      marca indicada (ex.: "Ajax" -> "Ajax Systems");
--   3. senão, se já houver produtos do workspace com essa marca, usa a grafia preferida
--      dos existentes (primeiro a que mistura maiúsculas e minúsculas, depois a mais usada);
--   4. senão, grava como foi escrita.
-- product_brand_review mostra os grupos que ainda têm grafias diferentes e
-- product_brand_unify corrige os produtos que já existem (gestores do workspace).

-- 1. Chave de comparação e limpeza
CREATE OR REPLACE FUNCTION public.product_brand_key(p_brand text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = public
AS $$
  SELECT lower(regexp_replace(regexp_replace(normalize(coalesce(p_brand, ''), NFD), '[\u0300-\u036F]', '', 'g'), '[^[:alnum:]]', '', 'g'))
$$;

CREATE OR REPLACE FUNCTION public.product_brand_clean(p_brand text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = public
AS $$
  SELECT nullif(btrim(regexp_replace(coalesce(p_brand, ''), '\s+', ' ', 'g')), '')
$$;

CREATE INDEX IF NOT EXISTS products_ws_brand_key_idx
  ON public.products (workspace_id, public.product_brand_key(brand), brand)
  WHERE brand IS NOT NULL;

-- 2. Sinónimos por workspace (configuração de cada cliente)
CREATE TABLE IF NOT EXISTS public.product_brand_aliases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  alias text NOT NULL,
  alias_key text GENERATED ALWAYS AS (public.product_brand_key(alias)) STORED,
  canonical text NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_brand_aliases_alias_ck CHECK (public.product_brand_key(alias) <> ''),
  CONSTRAINT product_brand_aliases_canonical_ck CHECK (public.product_brand_clean(canonical) IS NOT NULL),
  CONSTRAINT product_brand_aliases_ws_key_uq UNIQUE (workspace_id, alias_key)
);
COMMENT ON TABLE public.product_brand_aliases IS 'Marca a usar (canonical) quando um produto do workspace chega com outra grafia ou nome da mesma marca (alias). A comparação usa product_brand_key.';

GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_brand_aliases TO authenticated;
GRANT ALL ON public.product_brand_aliases TO service_role;
ALTER TABLE public.product_brand_aliases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read brand aliases" ON public.product_brand_aliases FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin((SELECT auth.uid()))));
CREATE POLICY "Managers create brand aliases" ON public.product_brand_aliases FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
CREATE POLICY "Managers update brand aliases" ON public.product_brand_aliases FOR UPDATE TO authenticated
  USING (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())))
  WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
CREATE POLICY "Managers delete brand aliases" ON public.product_brand_aliases FOR DELETE TO authenticated
  USING (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));

-- 3. Grafia preferida dos produtos existentes e marca final
CREATE OR REPLACE FUNCTION public.product_brand_preferred(p_workspace uuid, p_key text, p_exclude_product uuid DEFAULT NULL)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.product_brand_clean(p.brand)
    FROM public.products p
   WHERE p.workspace_id = p_workspace
     AND p.brand IS NOT NULL
     AND public.product_brand_key(p.brand) = p_key
     AND (p_exclude_product IS NULL OR p.id <> p_exclude_product)
   GROUP BY p.brand
   ORDER BY (p.brand <> upper(p.brand) AND p.brand <> lower(p.brand)) DESC, count(*) DESC, p.brand
   LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.product_brand_resolve(p_workspace uuid, p_brand text, p_exclude_product uuid DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_brand text := public.product_brand_clean(p_brand);
  v_key text;
  v_target text;
BEGIN
  IF v_brand IS NULL OR p_workspace IS NULL THEN RETURN v_brand; END IF;
  v_key := public.product_brand_key(v_brand);
  IF v_key = '' THEN RETURN v_brand; END IF;

  SELECT public.product_brand_clean(a.canonical) INTO v_target
    FROM public.product_brand_aliases a
   WHERE a.workspace_id = p_workspace AND a.alias_key = v_key;
  IF v_target IS NOT NULL THEN RETURN v_target; END IF;

  RETURN coalesce(public.product_brand_preferred(p_workspace, v_key, p_exclude_product), v_brand);
END;
$$;

REVOKE ALL ON FUNCTION public.product_brand_preferred(uuid, text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.product_brand_resolve(uuid, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.product_brand_preferred(uuid, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.product_brand_resolve(uuid, text, uuid) TO service_role;

-- 4. Gatilho em products
CREATE OR REPLACE FUNCTION public.products_normalize_brand()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.brand IS NOT DISTINCT FROM OLD.brand AND NEW.workspace_id IS NOT DISTINCT FROM OLD.workspace_id THEN
    RETURN NEW;
  END IF;
  -- Durante product_brand_unify a marca final já vem calculada.
  IF current_setting('fastcrm.brand_unify_running', true) = 'on' THEN
    NEW.brand := public.product_brand_clean(NEW.brand);
    RETURN NEW;
  END IF;
  NEW.brand := public.product_brand_resolve(NEW.workspace_id, NEW.brand, NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_normalize_brand ON public.products;
CREATE TRIGGER trg_products_normalize_brand
  BEFORE INSERT OR UPDATE OF brand, workspace_id ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.products_normalize_brand();

-- 5. Rever e corrigir os produtos existentes
CREATE OR REPLACE FUNCTION public.product_brand_review(p_workspace uuid)
RETURNS TABLE(brand_key text, target text, products bigint, products_to_change bigint, spellings jsonb, from_alias boolean)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND NOT (p_workspace IN (SELECT public.get_user_workspace_ids()) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'Sem acesso a este workspace' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH s AS (
    SELECT public.product_brand_key(p.brand) AS k, p.brand AS b, count(*) AS n
      FROM public.products p
     WHERE p.workspace_id = p_workspace AND p.brand IS NOT NULL AND public.product_brand_key(p.brand) <> ''
     GROUP BY 1, 2
  ), t AS (
    SELECT DISTINCT ON (s.k) s.k,
           coalesce(public.product_brand_clean(a.canonical), public.product_brand_clean(s.b)) AS tgt,
           a.id IS NOT NULL AS via_alias
      FROM s
      LEFT JOIN public.product_brand_aliases a ON a.workspace_id = p_workspace AND a.alias_key = s.k
     ORDER BY s.k, (s.b <> upper(s.b) AND s.b <> lower(s.b)) DESC, s.n DESC, s.b
  )
  SELECT t.k, t.tgt, sum(s.n)::bigint,
         (sum(s.n) FILTER (WHERE s.b IS DISTINCT FROM t.tgt))::bigint,
         jsonb_agg(jsonb_build_object('brand', s.b, 'count', s.n) ORDER BY s.n DESC),
         t.via_alias
    FROM s JOIN t ON t.k = s.k
   GROUP BY t.k, t.tgt, t.via_alias
  HAVING count(*) FILTER (WHERE s.b IS DISTINCT FROM t.tgt) > 0
   ORDER BY sum(s.n) DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.product_brand_unify(p_workspace uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_changed integer;
BEGIN
  IF auth.uid() IS NOT NULL
     AND NOT (public.is_workspace_manager_or_admin(p_workspace, auth.uid()) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'Só gestores do workspace podem unificar marcas' USING ERRCODE = '42501';
  END IF;

  PERFORM set_config('fastcrm.brand_unify_running', 'on', true);

  UPDATE public.products p
     SET brand = r.target
    FROM public.product_brand_review(p_workspace) r
   WHERE p.workspace_id = p_workspace
     AND p.brand IS NOT NULL
     AND public.product_brand_key(p.brand) = r.brand_key
     AND p.brand IS DISTINCT FROM r.target;
  GET DIAGNOSTICS v_changed = ROW_COUNT;

  PERFORM set_config('fastcrm.brand_unify_running', 'off', true);
  RETURN v_changed;
END;
$$;

REVOKE ALL ON FUNCTION public.product_brand_review(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.product_brand_unify(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_brand_review(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.product_brand_unify(uuid) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
