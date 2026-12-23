-- 0246 — Categorias: hierarquia segura, ligação produto→categoria por id e revisão dos textos antigos.
--
-- Cardinalidade mantida: cada produto tem UMA categoria (products.category texto + products.store_category_id).
-- Nada é apagado, nenhuma categoria é criada e nenhuma correspondência é adivinhada.
-- Idempotente.

-- 1) Categoria superior: mesmo workspace, nunca a própria nem uma descendente (evita ciclos).
CREATE OR REPLACE FUNCTION public.trg_product_categories_parent_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$
DECLARE
  v_ws uuid;
  v_cur uuid;
  v_steps int := 0;
BEGIN
  IF NEW.parent_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.parent_id = NEW.id THEN
    RAISE EXCEPTION 'Uma categoria não pode ser superior de si própria' USING ERRCODE = 'check_violation';
  END IF;
  SELECT workspace_id INTO v_ws FROM public.product_categories WHERE id = NEW.parent_id;
  IF v_ws IS NULL OR v_ws IS DISTINCT FROM NEW.workspace_id THEN
    RAISE EXCEPTION 'A categoria superior tem de existir no mesmo workspace' USING ERRCODE = 'check_violation';
  END IF;
  v_cur := NEW.parent_id;
  WHILE v_cur IS NOT NULL AND v_steps < 100 LOOP
    IF v_cur = NEW.id THEN
      RAISE EXCEPTION 'A categoria superior não pode ser uma subcategoria desta' USING ERRCODE = 'check_violation';
    END IF;
    SELECT parent_id INTO v_cur FROM public.product_categories WHERE id = v_cur;
    v_steps := v_steps + 1;
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS product_categories_parent_guard ON public.product_categories;
CREATE TRIGGER product_categories_parent_guard
BEFORE INSERT OR UPDATE OF parent_id, workspace_id ON public.product_categories
FOR EACH ROW EXECUTE FUNCTION public.trg_product_categories_parent_guard();

-- 2) Ligação explícita por id prevalece também quando o texto é o nome da própria categoria
--    (renomear / gravar com o mesmo id não volta a procurar pelo nome, o que escolhia outra
--    categoria com o mesmo nome). Resto igual à 0047.
CREATE OR REPLACE FUNCTION public.trg_sync_product_store_category()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_name text;
BEGIN
  IF NEW.store_category_id IS NOT NULL THEN
    SELECT pc.name INTO v_name FROM public.product_categories pc
    WHERE pc.id = NEW.store_category_id AND pc.workspace_id = NEW.workspace_id;
    IF v_name IS NULL THEN
      NEW.store_category_id := NULL; -- categoria de outro workspace ou inexistente
    ELSIF TG_OP = 'INSERT'
       OR NEW.store_category_id IS DISTINCT FROM OLD.store_category_id
       OR NEW.category IS NOT DISTINCT FROM OLD.category
       OR lower(trim(COALESCE(NEW.category, ''))) = lower(trim(v_name)) THEN
      NEW.category := v_name;
      RETURN NEW;
    END IF;
  END IF;

  IF nullif(trim(COALESCE(NEW.category, '')), '') IS NULL THEN
    NEW.store_category_id := NULL;
    RETURN NEW;
  END IF;
  v_id := public.resolve_store_category_id(NEW.workspace_id, NEW.category);
  IF v_id IS NOT NULL THEN
    NEW.store_category_id := v_id;
    SELECT pc.name INTO NEW.category FROM public.product_categories pc WHERE pc.id = v_id;
  END IF;
  RETURN NEW;
END;
$$;

-- 3) Renomear uma categoria atualiza o texto dos produtos ligados a ela (pelo id).
CREATE OR REPLACE FUNCTION public.trg_product_categories_rename_products()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NEW.name IS DISTINCT FROM OLD.name THEN
    UPDATE public.products p
    SET category = NEW.name
    WHERE p.store_category_id = NEW.id
      AND p.workspace_id = NEW.workspace_id
      AND p.category IS DISTINCT FROM NEW.name;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS product_categories_rename_products ON public.product_categories;
CREATE TRIGGER product_categories_rename_products
AFTER UPDATE OF name ON public.product_categories
FOR EACH ROW EXECUTE FUNCTION public.trg_product_categories_rename_products();

-- 4) Revisão dos textos de categoria já guardados nos produtos (só leitura, respeita RLS).
--    motivo:
--      correspondencia_unica  texto = nome de exatamente 1 categoria do workspace (pode ser ligado)
--      ambigua                texto = nome de várias categorias (ex.: «Acessórios» em dois ramos) → rever
--      sem_correspondencia    nenhuma categoria com esse nome → rever (criar categoria ou corrigir produto)
--      texto_diferente        ligado a uma categoria cujo nome difere do texto → rever
CREATE OR REPLACE VIEW public.product_category_link_review
WITH (security_invoker = on) AS
WITH prod AS (
  SELECT p.id AS product_id, p.workspace_id, p.name AS product_name, p.category AS category_text,
         p.store_category_id, lower(trim(p.category)) AS k
  FROM public.products p
  WHERE nullif(trim(COALESCE(p.category, '')), '') IS NOT NULL
),
cand AS (
  SELECT pr.product_id, count(pc.id) AS n, (array_agg(pc.id ORDER BY pc.created_at))[1] AS only_id
  FROM prod pr
  LEFT JOIN public.product_categories pc
    ON pc.workspace_id = pr.workspace_id AND lower(trim(pc.name)) = pr.k
  GROUP BY pr.product_id
)
SELECT pr.workspace_id, pr.product_id, pr.product_name, pr.category_text, pr.store_category_id,
       linked.name AS linked_category_name,
       c.n AS matching_categories,
       CASE WHEN c.n = 1 THEN c.only_id END AS suggested_category_id,
       CASE
         WHEN pr.store_category_id IS NOT NULL AND linked.id IS NOT NULL
              AND lower(trim(linked.name)) <> pr.k THEN 'texto_diferente'
         WHEN pr.store_category_id IS NOT NULL AND linked.id IS NOT NULL THEN 'ligado'
         WHEN c.n = 1 THEN 'correspondencia_unica'
         WHEN c.n > 1 THEN 'ambigua'
         ELSE 'sem_correspondencia'
       END AS motivo
FROM prod pr
JOIN cand c ON c.product_id = pr.product_id
LEFT JOIN public.product_categories linked
  ON linked.id = pr.store_category_id AND linked.workspace_id = pr.workspace_id;

REVOKE ALL ON public.product_category_link_review FROM anon;
GRANT SELECT ON public.product_category_link_review TO authenticated, service_role;

-- 5) Liga só as correspondências únicas e exatas de um workspace.
--    p_apply = false (por omissão) só mostra o que faria. SECURITY INVOKER: as políticas de
--    products decidem se quem chama pode alterar esses produtos.
CREATE OR REPLACE FUNCTION public.link_products_to_categories_by_exact_name(p_workspace_id uuid, p_apply boolean DEFAULT false)
RETURNS TABLE (product_id uuid, category_text text, category_id uuid, applied boolean)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
BEGIN
  IF p_workspace_id IS NULL THEN
    RAISE EXCEPTION 'workspace obrigatório';
  END IF;
  RETURN QUERY
  WITH todo AS (
    SELECT r.product_id, r.category_text, r.suggested_category_id
    FROM public.product_category_link_review r
    WHERE r.workspace_id = p_workspace_id
      AND r.motivo = 'correspondencia_unica'
      AND r.store_category_id IS NULL
  ),
  upd AS (
    UPDATE public.products p
    SET store_category_id = t.suggested_category_id
    FROM todo t
    WHERE p_apply AND p.id = t.product_id AND p.workspace_id = p_workspace_id
    RETURNING p.id
  )
  SELECT t.product_id, t.category_text, t.suggested_category_id, (u.id IS NOT NULL)
  FROM todo t LEFT JOIN upd u ON u.id = t.product_id;
END;
$$;

REVOKE ALL ON FUNCTION public.link_products_to_categories_by_exact_name(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_products_to_categories_by_exact_name(uuid, boolean) TO authenticated, service_role;
