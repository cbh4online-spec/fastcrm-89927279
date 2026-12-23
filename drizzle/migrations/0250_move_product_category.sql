-- 0250 — Mover e reordenar categorias numa só operação (gestão central, arrastar ou «Mover para categoria»).
--
-- Hierarquia = product_categories.parent_id; ordem = product_categories.position dentro de cada nível
-- (a loja ordena por position, 0047). Sem tabelas nem colunas novas.
-- Mover não altera id, slug, nome nem produtos: os produtos ligam-se pelo id (store_category_id),
-- por isso associações e URLs (?category=<id>) mantêm-se.
-- SECURITY INVOKER: valem as políticas RLS de product_categories (só quem já pode editar categorias).
-- A guarda da 0246 continua a recusar ciclos, a própria e superiores de outro workspace.
-- Idempotente.

CREATE OR REPLACE FUNCTION public.move_product_category(
  p_category_id uuid,
  p_new_parent_id uuid,
  p_ordered_ids uuid[]
)
RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
  v_ws uuid;
  v_old_parent uuid;
  v_parent_ws uuid;
  v_expected uuid[];
BEGIN
  IF p_category_id IS NULL THEN
    RAISE EXCEPTION 'Categoria obrigatória' USING ERRCODE = 'invalid_parameter_value';
  END IF;

  SELECT workspace_id, parent_id INTO v_ws, v_old_parent
  FROM public.product_categories WHERE id = p_category_id FOR UPDATE;
  IF v_ws IS NULL THEN
    RAISE EXCEPTION 'Categoria não encontrada' USING ERRCODE = 'no_data_found';
  END IF;

  -- Um movimento de cada vez por workspace (evita numerações cruzadas)
  PERFORM pg_advisory_xact_lock(hashtext('category_move:' || v_ws::text));

  IF p_new_parent_id IS NOT NULL THEN
    SELECT workspace_id INTO v_parent_ws FROM public.product_categories WHERE id = p_new_parent_id;
    IF v_parent_ws IS DISTINCT FROM v_ws THEN
      RAISE EXCEPTION 'A categoria superior tem de existir no mesmo workspace' USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  -- A ordem pedida tem de ser exatamente o nível de destino + a categoria movida
  -- (se outra pessoa mudou o nível entretanto, recusa em vez de adivinhar)
  SELECT coalesce(array_agg(c.id ORDER BY c.id), '{}') INTO v_expected
  FROM public.product_categories c
  WHERE c.workspace_id = v_ws
    AND c.parent_id IS NOT DISTINCT FROM p_new_parent_id
    AND c.id <> p_category_id;
  v_expected := array_append(v_expected, p_category_id);

  IF p_ordered_ids IS NULL
     OR cardinality(p_ordered_ids) <> cardinality(v_expected)
     OR (SELECT count(DISTINCT x) FROM unnest(p_ordered_ids) x) <> cardinality(v_expected)
     OR EXISTS (SELECT 1 FROM unnest(p_ordered_ids) x WHERE NOT x = ANY (v_expected)) THEN
    RAISE EXCEPTION 'A lista de categorias mudou entretanto. Atualize a página e tente de novo.'
      USING ERRCODE = 'serialization_failure';
  END IF;

  IF v_old_parent IS DISTINCT FROM p_new_parent_id THEN
    UPDATE public.product_categories SET parent_id = p_new_parent_id WHERE id = p_category_id; -- guarda 0246
  END IF;

  -- Destino: posições 0..n-1 pela ordem pedida
  UPDATE public.product_categories c
  SET position = o.ord - 1
  FROM unnest(p_ordered_ids) WITH ORDINALITY AS o(id, ord)
  WHERE c.id = o.id AND c.position IS DISTINCT FROM (o.ord - 1)::int;

  -- Origem (se mudou de nível): fecha o buraco mantendo a ordem que tinha
  IF v_old_parent IS DISTINCT FROM p_new_parent_id THEN
    UPDATE public.product_categories c
    SET position = s.rn - 1
    FROM (
      SELECT id, row_number() OVER (ORDER BY position NULLS LAST, name, id) AS rn
      FROM public.product_categories
      WHERE workspace_id = v_ws AND parent_id IS NOT DISTINCT FROM v_old_parent
    ) s
    WHERE c.id = s.id AND c.position IS DISTINCT FROM (s.rn - 1)::int;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.move_product_category(uuid, uuid, uuid[]) FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.move_product_category(uuid, uuid, uuid[]) FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.move_product_category(uuid, uuid, uuid[]) TO authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.move_product_category(uuid, uuid, uuid[]) TO service_role';
  END IF;
END $$;
