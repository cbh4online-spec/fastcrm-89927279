-- Filtros por característica da loja pública: devolve, por produto público, só as
-- chaves de specifications usadas nos filtros (em vez das especificações completas).

-- JSON `specs` dos feeds de fornecedor: objeto, texto com JSON ou texto com aspas
-- duplicadas de CSV ("" em vez de "). Texto que não seja JSON válido → NULL, sem erro.
-- Espelha parseSupplierSpecs em src/lib/store/attributeFacets.ts.
CREATE OR REPLACE FUNCTION public.store_parse_supplier_specs(p_raw jsonb)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_text text;
  v_candidate text;
  v_parsed jsonb;
BEGIN
  IF p_raw IS NULL THEN
    RETURN NULL;
  END IF;
  IF jsonb_typeof(p_raw) = 'object' THEN
    RETURN p_raw;
  END IF;
  IF jsonb_typeof(p_raw) <> 'string' THEN
    RETURN NULL;
  END IF;

  v_text := btrim(p_raw #>> '{}', E' \t\n\r');
  IF left(v_text, 1) <> '{' THEN
    RETURN NULL;
  END IF;

  FOREACH v_candidate IN ARRAY ARRAY[v_text, replace(v_text, '""', '"')] LOOP
    BEGIN
      v_parsed := v_candidate::jsonb;
      IF jsonb_typeof(v_parsed) = 'string' THEN
        v_parsed := (v_parsed #>> '{}')::jsonb;
      END IF;
      IF jsonb_typeof(v_parsed) = 'object' THEN
        RETURN v_parsed;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      NULL; -- tenta a forma seguinte
    END;
  END LOOP;

  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.store_parse_supplier_specs(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.store_parse_supplier_specs(jsonb) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_public_store_product_attributes(
  p_workspace_id uuid,
  p_category_ids uuid[],
  p_keys text[],
  p_spec_keys text[]
)
RETURNS TABLE (id uuid, brand text, base_price numeric, attrs jsonb)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(cardinality(p_category_ids), 0) > 500 THEN
    RAISE EXCEPTION 'p_category_ids: no máximo 500 categorias (recebidas %)', cardinality(p_category_ids)
      USING ERRCODE = '22023';
  END IF;
  IF COALESCE(cardinality(p_keys), 0) > 100 THEN
    RAISE EXCEPTION 'p_keys: no máximo 100 chaves (recebidas %)', cardinality(p_keys)
      USING ERRCODE = '22023';
  END IF;
  IF COALESCE(cardinality(p_spec_keys), 0) > 100 THEN
    RAISE EXCEPTION 'p_spec_keys: no máximo 100 chaves (recebidas %)', cardinality(p_spec_keys)
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.brand::text,
    p.base_price::numeric,
    COALESCE(top_level.obj, '{}'::jsonb)
      || CASE
           WHEN supplier.parsed IS NULL THEN '{}'::jsonb
           ELSE jsonb_build_object('specs', COALESCE(supplier_keys.obj, '{}'::jsonb))
         END
  FROM public.public_store_products p
  LEFT JOIN LATERAL (
    SELECT jsonb_object_agg(e.key, e.value) AS obj
    FROM jsonb_each(
      CASE WHEN jsonb_typeof(p.specifications) = 'object' THEN p.specifications ELSE '{}'::jsonb END
    ) AS e
    WHERE e.key = ANY (COALESCE(p_keys, ARRAY[]::text[]))
      AND e.key <> 'specs'
      AND jsonb_typeof(e.value) <> 'null'
  ) AS top_level ON true
  LEFT JOIN LATERAL (
    SELECT public.store_parse_supplier_specs(
      CASE WHEN jsonb_typeof(p.specifications) = 'object' THEN p.specifications -> 'specs' ELSE NULL END
    ) AS parsed
  ) AS supplier ON true
  LEFT JOIN LATERAL (
    SELECT jsonb_object_agg(e.key, e.value) AS obj
    FROM jsonb_each(COALESCE(supplier.parsed, '{}'::jsonb)) AS e
    WHERE e.key = ANY (COALESCE(p_spec_keys, ARRAY[]::text[]))
      AND jsonb_typeof(e.value) <> 'null'
  ) AS supplier_keys ON true
  WHERE p.workspace_id = p_workspace_id
    AND p.store_published = true
    AND p.ai_commerce_gate_blocked = false
    AND p.status = 'active'
    AND p.store_category_id = ANY (p_category_ids)
  ORDER BY p.id;
END;
$$;

COMMENT ON FUNCTION public.get_public_store_product_attributes(uuid, uuid[], text[], text[]) IS
  'Loja pública: por produto da montra, só as chaves de specifications pedidas (p_keys de topo, p_spec_keys dentro de specs) mais brand e base_price, para os filtros por característica. SECURITY INVOKER sobre public_store_products.';

REVOKE ALL ON FUNCTION public.get_public_store_product_attributes(uuid, uuid[], text[], text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_store_product_attributes(uuid, uuid[], text[], text[]) TO anon, authenticated, service_role;