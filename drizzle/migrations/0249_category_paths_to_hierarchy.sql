-- 0249 — Categorias centralizadas: deixar de criar categorias a partir do texto do produto e
-- converter nomes escritos como caminho («Mobiliário > Sofás > Chaise Longue») em hierarquia real.
--
-- Decisões do utilizador (12 dez 2026):
--  * O texto do produto nunca cria categorias (em todos os workspaces, não só no Ajax). O texto sem
--    correspondência fica por ligar e aparece na vista product_category_link_review (0246).
--  * A conversão dos caminhos mantém o id e o slug da categoria-folha (URLs e referências intactas);
--    só muda o nome para o nome curto e a categoria superior.
--  * Antes de encurtar um nome confirma-se que não há outra categoria com o mesmo nome curto; havendo,
--    a categoria NÃO é alterada e fica assinalada para revisão. Nada é fundido automaticamente.
--  * A conversão corre em simulação por omissão (p_apply = false) e só grava quando pedido.
-- Idempotente. Não apaga nada.

-- 1) Resolver: só liga a categorias existentes; nunca cria (regra de correspondência igual à 0048).
CREATE OR REPLACE FUNCTION public.resolve_store_category_id(p_workspace_id uuid, p_category text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_name text := nullif(trim(p_category), '');
  v_id uuid;
BEGIN
  IF p_workspace_id IS NULL OR v_name IS NULL THEN RETURN NULL; END IF;
  SELECT pc.id INTO v_id FROM public.product_categories pc
  WHERE pc.workspace_id = p_workspace_id AND lower(trim(pc.name)) = lower(v_name)
  ORDER BY pc.parent_id NULLS FIRST, pc.created_at ASC LIMIT 1;
  RETURN v_id; -- NULL quando não existe: o produto fica por ligar, nada é criado
END;
$$;

-- 2) Caminhos escritos no nome → hierarquia. Simulação por omissão.
--    acao: mover_e_renomear | criar_superior | rever (com conflito) | aplicado | criado
--    conflito: caminho_invalido | ja_tem_superior | caminho_repetido | nome_curto_ja_existe |
--              nome_curto_repetido | superior_ambigua | superior_com_nome_repetido | superior_em_conflito
CREATE OR REPLACE FUNCTION public.propose_category_hierarchy_from_paths(
  p_workspace_id uuid,
  p_apply boolean DEFAULT false
)
RETURNS TABLE (
  category_id uuid,
  nome_atual text,
  caminho text,
  nome_final text,
  superior text,
  acao text,
  conflito text,
  produtos bigint
)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  r record;
  k int;
  v_key text;
  v_pkey text;
  v_parent record;
  v_hits int;
  v_hit uuid;
  v_changed int;
  v_loops int := 0;
  v_slug text;
  v_base text;
  v_n int;
  v_new uuid;
BEGIN
  IF p_workspace_id IS NULL THEN
    RAISE EXCEPTION 'workspace obrigatório' USING ERRCODE = 'invalid_parameter_value';
  END IF;
  IF p_apply THEN
    PERFORM pg_advisory_xact_lock(hashtext('category_paths:' || p_workspace_id::text));
  END IF;

  DROP TABLE IF EXISTS pg_temp._cph_paths;
  DROP TABLE IF EXISTS pg_temp._cph_nodes;
  CREATE TEMP TABLE _cph_paths (
    id uuid PRIMARY KEY, name text, segs text[], depth int, short text, full_key text,
    has_parent boolean, conflito text, produtos bigint
  );
  CREATE TEMP TABLE _cph_nodes (
    key text PRIMARY KEY, depth int, name text, parent_key text, segs text[],
    kind text, cat_id uuid, conflito text, needed boolean NOT NULL DEFAULT false
  );

  -- 2.1 Categorias com caminho no nome: separador « > » com espaços (ex.: «Cabos >10m» não conta)
  INSERT INTO _cph_paths (id, name, segs, depth, short, full_key, has_parent, produtos)
  SELECT pc.id, pc.name, s.segs, cardinality(s.segs), s.segs[cardinality(s.segs)],
         lower(array_to_string(s.segs, ' > ')), pc.parent_id IS NOT NULL,
         (SELECT count(*) FROM public.products p WHERE p.store_category_id = pc.id AND p.workspace_id = pc.workspace_id)
  FROM public.product_categories pc
  CROSS JOIN LATERAL (
    SELECT array_agg(btrim(x) ORDER BY o) AS segs
    FROM unnest(regexp_split_to_array(btrim(pc.name), '\s+>\s+')) WITH ORDINALITY AS t(x, o)
  ) s
  WHERE pc.workspace_id = p_workspace_id
    AND pc.name ~ '\S\s+>\s+\S';

  UPDATE _cph_paths SET conflito = 'caminho_invalido'
  WHERE depth < 2 OR EXISTS (SELECT 1 FROM unnest(segs) x WHERE x = '' OR x ~ '(^|\s)>(\s|$)');
  UPDATE _cph_paths SET conflito = 'ja_tem_superior' WHERE conflito IS NULL AND has_parent;
  UPDATE _cph_paths a SET conflito = 'caminho_repetido'
  WHERE conflito IS NULL AND EXISTS (SELECT 1 FROM _cph_paths b WHERE b.id <> a.id AND b.full_key = a.full_key);

  -- Nome curto já usado por outra categoria do workspace (fora dos caminhos) ou por outro caminho
  UPDATE _cph_paths a SET conflito = 'nome_curto_ja_existe'
  WHERE conflito IS NULL AND EXISTS (
    SELECT 1 FROM public.product_categories c
    WHERE c.workspace_id = p_workspace_id AND c.id <> a.id
      AND lower(btrim(c.name)) = lower(a.short)
      AND NOT EXISTS (SELECT 1 FROM _cph_paths x WHERE x.id = c.id));
  UPDATE _cph_paths a SET conflito = 'nome_curto_repetido'
  WHERE conflito IS NULL AND EXISTS (
    SELECT 1 FROM _cph_paths b WHERE b.id <> a.id AND lower(b.short) = lower(a.short));

  -- 2.2 Nós superiores de cada caminho (por profundidade)
  FOR r IN SELECT * FROM _cph_paths ORDER BY depth, full_key LOOP
    FOR k IN 1 .. r.depth - 1 LOOP
      v_key := lower(array_to_string(r.segs[1:k], ' > '));
      CONTINUE WHEN EXISTS (SELECT 1 FROM _cph_nodes WHERE key = v_key);
      v_pkey := CASE WHEN k > 1 THEN lower(array_to_string(r.segs[1:k-1], ' > ')) END;

      -- Outra categoria-caminho que É este superior (ex.: «Mobiliário > Sofás»)
      SELECT p.id, p.conflito INTO v_parent FROM _cph_paths p WHERE p.full_key = v_key LIMIT 1;
      IF FOUND THEN
        INSERT INTO _cph_nodes (key, depth, name, parent_key, segs, kind, cat_id, conflito) VALUES (v_key, k, r.segs[k], v_pkey, r.segs[1:k], 'caminho', v_parent.id,
          CASE WHEN v_parent.conflito IS NOT NULL THEN 'superior_em_conflito' END);
        CONTINUE;
      END IF;

      IF k = 1 THEN
        SELECT count(*), (array_agg(c.id))[1] INTO v_hits, v_hit FROM public.product_categories c
        WHERE c.workspace_id = p_workspace_id AND c.parent_id IS NULL AND lower(btrim(c.name)) = lower(r.segs[k])
          AND NOT EXISTS (SELECT 1 FROM _cph_paths x WHERE x.id = c.id);
      ELSE
        SELECT * INTO v_parent FROM _cph_nodes n WHERE n.key = v_pkey;
        IF v_parent.cat_id IS NULL THEN
          v_hits := 0; v_hit := NULL; -- superior ainda por criar: filho também por criar
        ELSE
          SELECT count(*), (array_agg(c.id))[1] INTO v_hits, v_hit FROM public.product_categories c
          WHERE c.workspace_id = p_workspace_id AND c.parent_id = v_parent.cat_id
            AND lower(btrim(c.name)) = lower(r.segs[k]);
        END IF;
      END IF;

      IF v_hits = 1 THEN
        INSERT INTO _cph_nodes (key, depth, name, parent_key, segs, kind, cat_id, conflito) VALUES (v_key, k, r.segs[k], v_pkey, r.segs[1:k], 'existente', v_hit, NULL);
      ELSIF v_hits > 1 THEN
        INSERT INTO _cph_nodes (key, depth, name, parent_key, segs, kind, cat_id, conflito) VALUES (v_key, k, r.segs[k], v_pkey, r.segs[1:k], 'existente', NULL, 'superior_ambigua');
      ELSE
        INSERT INTO _cph_nodes (key, depth, name, parent_key, segs, kind, cat_id, conflito) VALUES (v_key, k, r.segs[k], v_pkey, r.segs[1:k], 'criar', NULL,
          CASE WHEN EXISTS (
            SELECT 1 FROM public.product_categories c
            WHERE c.workspace_id = p_workspace_id AND lower(btrim(c.name)) = lower(r.segs[k])
              AND NOT EXISTS (SELECT 1 FROM _cph_paths x WHERE x.id = c.id)
          ) OR EXISTS (SELECT 1 FROM _cph_paths x WHERE lower(x.short) = lower(r.segs[k]) AND x.full_key <> v_key)
          THEN 'superior_com_nome_repetido' END);
      END IF;
    END LOOP;
  END LOOP;

  -- Dois superiores novos com o mesmo nome em ramos diferentes também ficam para revisão
  UPDATE _cph_nodes a SET conflito = 'superior_com_nome_repetido'
  WHERE a.conflito IS NULL AND a.kind = 'criar'
    AND EXISTS (SELECT 1 FROM _cph_nodes b WHERE b.key <> a.key AND b.kind = 'criar' AND lower(b.name) = lower(a.name));

  -- 2.3 Propagar conflitos (superior em conflito ⇒ ramo inteiro fica para revisão)
  LOOP
    v_loops := v_loops + 1;
    UPDATE _cph_nodes n SET conflito = 'superior_em_conflito'
    WHERE n.conflito IS NULL AND (
      EXISTS (SELECT 1 FROM _cph_nodes pn WHERE pn.key = n.parent_key AND pn.conflito IS NOT NULL)
      OR (n.kind = 'caminho' AND EXISTS (SELECT 1 FROM _cph_paths p WHERE p.id = n.cat_id AND p.conflito IS NOT NULL)));
    GET DIAGNOSTICS v_changed = ROW_COUNT;
    UPDATE _cph_paths p SET conflito = 'superior_em_conflito'
    WHERE p.conflito IS NULL AND EXISTS (
      SELECT 1 FROM generate_series(1, p.depth - 1) g
      JOIN _cph_nodes n ON n.key = lower(array_to_string(p.segs[1:g], ' > '))
      WHERE n.conflito IS NOT NULL);
    GET DIAGNOSTICS v_n = ROW_COUNT;
    EXIT WHEN (v_changed + v_n) = 0 OR v_loops > 20;
  END LOOP;

  -- Só se criam superiores usados por pelo menos um caminho sem conflito (nunca categorias vazias)
  UPDATE _cph_nodes n SET needed = EXISTS (
    SELECT 1 FROM _cph_paths p CROSS JOIN LATERAL generate_series(1, p.depth - 1) g
    WHERE p.conflito IS NULL AND lower(array_to_string(p.segs[1:g], ' > ')) = n.key);

  -- 2.4 Aplicar (só quando pedido): criar superiores, depois mover e renomear as folhas
  IF p_apply THEN
    FOR r IN SELECT * FROM _cph_nodes WHERE kind = 'criar' AND conflito IS NULL AND needed ORDER BY depth, key LOOP
      v_base := btrim(regexp_replace(
        translate(lower(r.name), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'),
        '[^a-z0-9]+', '-', 'g'), '-');
      IF v_base = '' THEN v_base := 'categoria'; END IF;
      v_slug := v_base; v_n := 1;
      WHILE EXISTS (SELECT 1 FROM public.product_categories c WHERE c.workspace_id = p_workspace_id AND c.slug = v_slug) LOOP
        v_n := v_n + 1; v_slug := v_base || '-' || v_n;
      END LOOP;
      INSERT INTO public.product_categories (workspace_id, name, slug, parent_id, is_active, store_visible)
      VALUES (p_workspace_id, r.name, v_slug,
              (SELECT pn.cat_id FROM _cph_nodes pn WHERE pn.key = r.parent_key), true, true)
      RETURNING id INTO v_new;
      UPDATE _cph_nodes SET cat_id = v_new WHERE key = r.key;
    END LOOP;

    FOR r IN SELECT * FROM _cph_paths WHERE conflito IS NULL ORDER BY depth, full_key LOOP
      UPDATE public.product_categories c
      SET parent_id = (SELECT n.cat_id FROM _cph_nodes n WHERE n.key = lower(array_to_string(r.segs[1:r.depth-1], ' > '))),
          name = r.short
      WHERE c.id = r.id AND c.workspace_id = p_workspace_id;
    END LOOP;
  END IF;

  -- 2.5 Relatório
  RETURN QUERY
  SELECT p.id, p.name, array_to_string(p.segs, ' › '),
         CASE WHEN p.conflito IS NULL THEN p.short ELSE p.name END,
         CASE WHEN p.depth > 1 THEN array_to_string(p.segs[1:p.depth-1], ' › ') END,
         CASE WHEN p.conflito IS NOT NULL THEN 'rever' WHEN p_apply THEN 'aplicado' ELSE 'mover_e_renomear' END,
         p.conflito, p.produtos
  FROM _cph_paths p
  UNION ALL
  SELECT n.cat_id, NULL::text, array_to_string(n.segs, ' › '), n.name,
         CASE WHEN n.depth > 1 THEN array_to_string(n.segs[1:n.depth-1], ' › ') END,
         CASE WHEN n.conflito IS NOT NULL THEN 'rever' WHEN p_apply THEN 'criado' ELSE 'criar_superior' END,
         n.conflito, 0::bigint
  FROM _cph_nodes n
  WHERE (n.kind = 'criar' AND (n.needed OR n.conflito IS NOT NULL))
     OR (n.kind = 'existente' AND n.conflito IS NOT NULL)
  ORDER BY 3;
END;
$$;

REVOKE ALL ON FUNCTION public.propose_category_hierarchy_from_paths(uuid, boolean) FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.propose_category_hierarchy_from_paths(uuid, boolean) FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.propose_category_hierarchy_from_paths(uuid, boolean) TO authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.propose_category_hierarchy_from_paths(uuid, boolean) TO service_role';
  END IF;
END $$;
