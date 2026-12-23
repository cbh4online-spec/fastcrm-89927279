-- Pesquisa da loja: plurais, erros de escrita, sinónimos e ordem por relevância (produto base, todos os workspaces)
--
-- search_public_store_products mantém a assinatura. O que muda:
--   1. Referências: «ajhub2b» encontra «AJ-HUB2-B» (sem hífenes nem espaços).
--   2. Cada palavra aceita singular/plural, grafia anterior ao Acordo («detector») e hífen opcional («wifi» = «wi-fi»).
--   3. Sinónimos por loja (store_search_synonyms), de uma ou mais palavras.
--   4. Só quando não há resultados: a palavra que não existe no catálogo é corrigida para a mais parecida.
--   5. Ordem: o tipo de produto primeiro («câmara» mostra câmaras, não suportes para câmaras).
-- Sem extensões novas: a correção usa expressões regulares sobre as palavras dos nomes, marcas e categorias.

CREATE OR REPLACE FUNCTION public.store_search_norm(p_text text)
RETURNS text LANGUAGE sql STABLE PARALLEL SAFE SET search_path = public AS $$
  SELECT lower(public.unaccent(coalesce(p_text, '')))
$$;

-- Termo de sinónimo: sem acentos, minúsculas, um espaço entre palavras.
CREATE OR REPLACE FUNCTION public.store_search_key(p_text text)
RETURNS text LANGUAGE sql STABLE PARALLEL SAFE SET search_path = public AS $$
  SELECT btrim(regexp_replace(public.store_search_norm(p_text), '[^a-z0-9]+', ' ', 'g'))
$$;

-- 1. Sinónimos de cada loja (configuração do cliente)
CREATE TABLE IF NOT EXISTS public.store_search_synonyms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  term text NOT NULL,
  equivalents text[] NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT store_search_synonyms_term_ck CHECK (length(btrim(term)) BETWEEN 2 AND 60),
  CONSTRAINT store_search_synonyms_equivalents_ck CHECK (cardinality(equivalents) BETWEEN 1 AND 10),
  CONSTRAINT store_search_synonyms_ws_term_uq UNIQUE (workspace_id, term)
);
COMMENT ON TABLE public.store_search_synonyms IS
  'Pesquisa da loja: quem escreve term também encontra os produtos com qualquer dos equivalents. Só nesse sentido; para os dois sentidos criam-se duas linhas.';

REVOKE ALL ON public.store_search_synonyms FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_search_synonyms TO authenticated;
GRANT ALL ON public.store_search_synonyms TO service_role;
ALTER TABLE public.store_search_synonyms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members read store search synonyms" ON public.store_search_synonyms;
CREATE POLICY "Members read store search synonyms" ON public.store_search_synonyms FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin((SELECT auth.uid()))));
DROP POLICY IF EXISTS "Managers write store search synonyms" ON public.store_search_synonyms;
CREATE POLICY "Managers write store search synonyms" ON public.store_search_synonyms FOR ALL TO authenticated
  USING (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())))
  WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));

-- 2. Expressão regular de uma palavra já normalizada
CREATE OR REPLACE FUNCTION public.store_search_word_regex(p_word text)
RETURNS text LANGUAGE plpgsql IMMUTABLE PARALLEL SAFE SET search_path = public AS $$
DECLARE
  w text := regexp_replace(p_word, '[^a-z0-9.+-]', '', 'g');
  forms text[];
  rx text;
BEGIN
  w := regexp_replace(w, '^[.+-]+|[.+-]+$', '', 'g');
  IF w = '' THEN RETURN NULL; END IF;

  IF w ~ '[0-9]' THEN
    -- Medidas e referências: «8mp» = «8 MP», «hub2» = «Hub 2»; «2mp» não encontra «12MP».
    rx := regexp_replace(w, '([a-z])-?([0-9])', '\1[ -]?\2', 'g');
    rx := regexp_replace(rx, '([0-9])-?([a-z])', '\1[ -]?\2', 'g');
    rx := replace(replace(rx, '.', '[.,]'), '+', '[+]');
    IF w ~ '^[0-9]' THEN rx := '(?<![0-9])' || rx; END IF;
    IF w ~ '^[0-9]{1,3}$' THEN rx := rx || '(?![0-9])'; END IF;
    RETURN rx;
  END IF;

  w := replace(replace(w, '.', ''), '+', '');
  IF w = '' THEN RETURN NULL; END IF;
  forms := ARRAY[w];
  IF length(w) >= 5 AND w ~ 's$' AND w !~ 'ss$' THEN
    forms := forms || CASE
      WHEN w ~ 'oes$' THEN regexp_replace(w, 'oes$', 'ao')
      WHEN w ~ '[aeou]is$' THEN regexp_replace(w, 'is$', 'l')
      WHEN w ~ 'ns$' THEN regexp_replace(w, 'ns$', 'm')
      WHEN w ~ '[rz]es$' THEN regexp_replace(w, 'es$', '')
      ELSE regexp_replace(w, 's$', '')
    END;
  ELSIF length(w) >= 5 AND w ~ 'ao$' THEN
    forms := forms || regexp_replace(w, 'ao$', 'oes');
  ELSIF length(w) >= 5 AND w ~ '[aeou]l$' THEN
    forms := forms || regexp_replace(w, 'l$', 'is');
  END IF;
  -- Grafia anterior ao Acordo Ortográfico: detector, protecção, óptico.
  IF length(w) >= 5 AND w ~ '[aeiou](ct|cc|pt|pc)[aeiou]' THEN
    SELECT forms || array_agg(regexp_replace(f, '([aeiou])[cp]([ct][aeiou])', '\1\2', 'g')) INTO forms FROM unnest(forms) f;
  END IF;

  rx := '(' || replace(array_to_string(forms, '|'), '-', '[ -]?') || ')';
  -- Palavras curtas só no início de uma palavra: «caça» não encontra «carcaça», «tv» não encontra «HDTVI».
  IF length(w) <= 4 THEN rx := '(?<![a-z])' || rx; END IF;
  RETURN rx;
END $$;

-- Frase (sinónimo): as palavras seguidas, por ordem.
CREATE OR REPLACE FUNCTION public.store_search_phrase_regex(p_phrase text)
RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = public AS $$
  SELECT string_agg(public.store_search_word_regex(w), '[a-z0-9]*[^a-z0-9]+' ORDER BY n)
  FROM unnest(string_to_array(p_phrase, ' ')) WITH ORDINALITY AS t(w, n)
  WHERE w <> ''
$$;

-- Grafias a uma letra de distância (trocada, a mais, a menos ou fora de ordem); com p_edits = 2, a duas.
CREATE OR REPLACE FUNCTION public.store_search_typo_regex(p_word text, p_edits integer)
RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = public AS $$
  SELECT '^(' || string_agg(alt, '|') || ')s?$' FROM (
    -- A primeira letra fica: quase nunca é a errada e evita sugestões sem relação.
    SELECT left(p_word, i - 1) || '.{0,2}' || substr(p_word, i + 1) AS alt
      FROM generate_series(2, length(p_word)) i WHERE p_edits = 1 AND length(p_word) >= 4
    UNION ALL
    SELECT left(p_word, i - 1) || '.' || substr(p_word, i)
      FROM generate_series(2, length(p_word)) i WHERE p_edits = 1 AND length(p_word) = 3
    UNION ALL
    SELECT left(p_word, i - 1) || substr(p_word, i + 1, 1) || substr(p_word, i, 1) || substr(p_word, i + 2)
      FROM generate_series(1, length(p_word) - 1) i WHERE p_edits = 1
    UNION ALL
    SELECT left(p_word, i - 1) || '.{0,2}' || substr(p_word, i + 1, j - i - 1) || '.{0,2}' || substr(p_word, j + 1)
      FROM generate_series(2, length(p_word)) i, generate_series(i + 1, length(p_word)) j WHERE p_edits = 2
  ) alts
$$;

-- 3. Produtos que têm todas as expressões, com a pontuação de cada um
CREATE OR REPLACE FUNCTION public.store_search_match(p_workspace_id uuid, p_ref text, p_phrase text, p_patterns text[])
RETURNS TABLE(product_id uuid, rank integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
WITH candidates AS MATERIALIZED (
  SELECT p.id, p.name, p.store_featured, p.store_sort_order,
    public.unaccent(lower(coalesce(p.name, ''))) AS name_n,
    lower(concat_ws(' ', p.sku, p.barcode, p.saft_product_code, v.skus)) AS refs,
    lower(regexp_replace(coalesce(p.sku, ''), '[^A-Za-z0-9]', '', 'g')) AS sku_c,
    public.unaccent(lower(concat_ws(' ', p.brand, c.name, p.short_description, array_to_string(p.tags, ' '), t.tags))) AS other_n,
    public.unaccent(lower(coalesce(c.name, ''))) AS category_n
  FROM public.public_store_products p
  LEFT JOIN public.product_categories c ON c.id = p.store_category_id AND c.workspace_id = p.workspace_id
  LEFT JOIN (SELECT product_id, string_agg(tag, ' ') AS tags FROM public.product_tags
              WHERE workspace_id = p_workspace_id GROUP BY product_id) t ON t.product_id = p.id
  LEFT JOIN (SELECT product_id, string_agg(sku, ' ') AS skus FROM public.product_variants
              WHERE workspace_id = p_workspace_id AND is_active = true GROUP BY product_id) v ON v.product_id = p.id
  WHERE p.workspace_id = p_workspace_id AND p.status = 'active' AND coalesce(p.ai_commerce_gate_blocked, false) = false
),
found AS MATERIALIZED (
  SELECT m.*,
    -- «Câmara» em «Suporte para Câmaras» é o destino do produto, não o que ele é.
    regexp_replace(m.name_n, '\m(para|p/|com|c/|for|compativel)\M.*$', '') AS head_n
  FROM (
    SELECT c.*, concat_ws(' ', c.name_n, translate(c.name_n, '-', ''), c.refs, c.other_n) AS hay,
      -- Só conta como referência um termo com números: «monitor» é uma palavra, «ds2cd2147» não.
      CASE WHEN p_ref <> '' AND c.sku_c = p_ref THEN 0
           WHEN length(p_ref) >= 5 AND p_ref ~ '[0-9]' AND strpos(translate(c.refs, '-./_', ''), p_ref) > 0 THEN 1
      END AS ref_rank
    FROM candidates c
  ) m
  WHERE m.ref_rank IS NOT NULL
     OR (cardinality(p_patterns) > 0 AND NOT EXISTS (
          SELECT 1 FROM unnest(p_patterns) rx
          WHERE m.hay !~ rx))
)
SELECT f.id, coalesce(f.ref_rank, 1000
    - coalesce((SELECT sum(
        CASE WHEN f.head_n ~ ('\m(' || rx || ')') THEN 8
             WHEN f.name_n ~ ('\m(' || rx || ')') THEN 5
             WHEN f.name_n ~ rx OR f.refs ~ rx THEN 3
             WHEN f.other_n ~ ('\m(' || rx || ')') THEN 2 ELSE 0 END
        + CASE WHEN f.category_n ~ ('^(' || rx || ')') THEN 5 ELSE 0 END
        + CASE WHEN f.name_n ~ ('^(' || rx || ')') THEN 2 ELSE 0 END
        -- Palavra inteira: «domo» mostra câmaras domo antes de domótica.
        + CASE WHEN f.head_n ~ ('\m(' || rx || ')s?\M') THEN 1 ELSE 0 END)
      FROM unnest(p_patterns) rx), 0)::integer
    - CASE WHEN p_phrase <> '' AND strpos(f.name_n, p_phrase) > 0 THEN 4 ELSE 0 END)
FROM found f
ORDER BY 2, f.store_featured DESC NULLS LAST, f.store_sort_order NULLS LAST, f.name, f.id
$$;

-- 4. Pesquisa da loja
CREATE OR REPLACE FUNCTION public.search_public_store_products(p_workspace_id uuid, p_term text, p_limit integer DEFAULT 150)
RETURNS TABLE(product_id uuid, rank integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v_limit integer := CASE WHEN p_limit IS NULL THEN NULL ELSE LEAST(GREATEST(p_limit, 1), 150) END;
  v_phrase text := btrim(regexp_replace(public.store_search_norm(left(coalesce(p_term, ''), 100)), '[^a-z0-9.+-]+', ' ', 'g'));
  v_ref text := regexp_replace(v_phrase, '[^a-z0-9]', '', 'g');
  v_rest text;
  v_words text[];
  v_kept text[];
  v_patterns text[] := '{}';
  v_tokens text[] := '{}';
  v_vocabulary jsonb;
  v_fix text;
  v_changed boolean := false;
  r record;
  i integer;
BEGIN
  IF length(v_ref) < 2 THEN RETURN; END IF;

  -- Sinónimos: os termos mais compridos primeiro («disco duro» antes de «disco»).
  v_rest := ' ' || regexp_replace(v_phrase, '-', ' ', 'g') || ' ';
  FOR r IN
    SELECT k.key, (SELECT string_agg(public.store_search_phrase_regex(public.store_search_key(e)), '|') FROM unnest(k.equivalents) e) AS rx
    FROM (SELECT public.store_search_key(s.term) AS key, s.equivalents
            FROM public.store_search_synonyms s WHERE s.workspace_id = p_workspace_id) k
    WHERE k.key <> '' AND strpos(v_rest, ' ' || k.key || ' ') > 0
    ORDER BY length(k.key) DESC, k.key
  LOOP
    IF r.rx IS NOT NULL AND strpos(v_rest, ' ' || r.key || ' ') > 0 THEN
      v_patterns := v_patterns || ('(' || public.store_search_phrase_regex(r.key) || '|' || r.rx || ')');
      v_tokens := v_tokens || ''::text; -- termo conhecido: nunca é corrigido
      v_rest := replace(v_rest, ' ' || r.key || ' ', ' ');
      v_changed := true;
    END IF;
  END LOOP;
  -- Sem sinónimos, as palavras mantêm o hífen («ds-2cd», «wi-fi»).
  IF NOT v_changed THEN v_rest := v_phrase; END IF;

  SELECT coalesce(array_agg(w ORDER BY n), '{}') INTO v_words FROM (
    SELECT w, min(n) AS n FROM unnest(string_to_array(btrim(v_rest), ' ')) WITH ORDINALITY AS t(w, n)
    WHERE length(w) >= 2 OR w ~ '^[0-9]$' GROUP BY w ORDER BY 2 LIMIT 8) words;
  SELECT coalesce(array_agg(w ORDER BY n), '{}') INTO v_kept
    FROM unnest(v_words) WITH ORDINALITY AS t(w, n)
    WHERE w NOT IN ('de', 'da', 'do', 'das', 'dos', 'para', 'com', 'em', 'no', 'na', 'um', 'uma', 'os', 'as', 'ou', 'por');
  FOR i IN 1 .. cardinality(v_kept) LOOP
    IF public.store_search_word_regex(v_kept[i]) IS NOT NULL THEN
      v_patterns := v_patterns || public.store_search_word_regex(v_kept[i]);
      v_tokens := v_tokens || v_kept[i];
    END IF;
  END LOOP;
  IF cardinality(v_patterns) = 0 THEN RETURN; END IF;

  RETURN QUERY SELECT m.product_id, m.rank FROM public.store_search_match(p_workspace_id, v_ref, v_phrase, v_patterns) m LIMIT v_limit;
  IF FOUND THEN RETURN; END IF;

  -- Sem resultados: corrigir as palavras que não existem no catálogo.
  SELECT jsonb_object_agg(w, n) INTO v_vocabulary FROM (
    SELECT w, count(*) AS n
    FROM public.public_store_products p
    LEFT JOIN public.product_categories c ON c.id = p.store_category_id AND c.workspace_id = p.workspace_id,
    LATERAL (SELECT DISTINCT x AS w FROM regexp_split_to_table(public.unaccent(lower(concat_ws(' ', p.name, p.brand, c.name))), '[^a-z]+') x) words
    WHERE p.workspace_id = p_workspace_id AND p.status = 'active' AND coalesce(p.ai_commerce_gate_blocked, false) = false
      AND length(w) >= 3
    GROUP BY w HAVING count(*) >= 2) v;
  IF v_vocabulary IS NULL THEN RETURN; END IF;

  v_changed := false;
  FOR i IN 1 .. cardinality(v_tokens) LOOP
    CONTINUE WHEN v_tokens[i] !~ '^[a-z]{3,20}$'
      OR EXISTS (SELECT 1 FROM jsonb_object_keys(v_vocabulary) k WHERE k ~ v_patterns[i]);
    v_fix := NULL;
    FOR edits IN 1 .. CASE WHEN length(v_tokens[i]) >= 7 THEN 2 ELSE 1 END LOOP
      SELECT k.key INTO v_fix FROM jsonb_each_text(v_vocabulary) k
       WHERE k.key ~ public.store_search_typo_regex(v_tokens[i], edits)
       ORDER BY k.value::integer DESC, k.key LIMIT 1;
      EXIT WHEN v_fix IS NOT NULL;
    END LOOP;
    IF v_fix IS NOT NULL THEN
      v_patterns[i] := public.store_search_word_regex(v_fix);
      v_changed := true;
    END IF;
  END LOOP;
  IF v_changed THEN
    RETURN QUERY SELECT m.product_id, m.rank FROM public.store_search_match(p_workspace_id, '', '', v_patterns) m LIMIT v_limit;
  END IF;
END $$;

REVOKE ALL ON FUNCTION public.store_search_norm(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.store_search_key(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.store_search_word_regex(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.store_search_phrase_regex(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.store_search_typo_regex(text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.store_search_match(uuid, text, text, text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.search_public_store_products(uuid, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_public_store_products(uuid, text, integer) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
