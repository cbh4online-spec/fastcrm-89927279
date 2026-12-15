-- Recuperação de imagens dos produtos existentes a partir do catálogo de um fornecedor.
--
-- 1. O catálogo é lido UMA vez para `supplier_image_snapshots` (só referência + links de imagem),
--    reutilizado por todos os lotes e por simulações seguintes durante 24 h.
-- 2. `supplier_image_recovery_simulate` cruza produtos e catálogo por SKU/MPN/referência do
--    fornecedor e regista o plano em `supplier_image_recovery_items`, sem tocar nos produtos.
-- 3. `supplier_image_recovery_run_batch` grava lotes (FOR UPDATE SKIP LOCKED, uma subtransação por
--    produto). Interromper a meio não perde nada: o que não foi confirmado continua «pending».
-- Só escreve em `product_images` (o trigger existente mantém `products.images`); nunca altera preços,
-- stock, descrições nem imagens já existentes. Tudo é filtrado por workspace.

ALTER TABLE public.supplier_feeds
  ADD COLUMN IF NOT EXISTS image_mapping jsonb NOT NULL DEFAULT '{}'::jsonb;

-- ---------------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sir_key_exact(_value text)
RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT NULLIF(upper(regexp_replace(btrim(coalesce(_value, '')), '\s+', ' ', 'g')), '')
$$;

-- Sem separadores: «AJ-HUB2-W», «aj hub2 w» e «AJHUB2W» coincidem. Só para chaves com 4+ caracteres.
CREATE OR REPLACE FUNCTION public.sir_key_compact(_value text)
RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT CASE WHEN length(k) >= 4 THEN k END
    FROM (SELECT regexp_replace(upper(coalesce(_value, '')), '[^A-Z0-9]', '', 'g') AS k) s
$$;

CREATE OR REPLACE FUNCTION public.sir_is_service_role()
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role', '') = 'service_role'
$$;

CREATE OR REPLACE FUNCTION public.sir_assert_manager(_workspace_id uuid)
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.sir_is_service_role() THEN RETURN; END IF;
  IF auth.uid() IS NULL OR NOT (
       public.is_workspace_manager_or_admin(_workspace_id, auth.uid())
       OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'Sem permissão para gerir o catálogo deste workspace' USING ERRCODE = '42501';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.sir_assert_manager(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sir_assert_manager(uuid) TO authenticated, service_role;

-- ---------------------------------------------------------------------
-- 1. Catálogo carregado (snapshot)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.supplier_image_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  feed_id uuid REFERENCES public.supplier_feeds(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'feed' CHECK (source IN ('feed','upload')),
  mapping jsonb NOT NULL,
  mapping_hash text NOT NULL,
  status text NOT NULL DEFAULT 'loading' CHECK (status IN ('loading','ready','failed')),
  row_count integer NOT NULL DEFAULT 0,
  stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  error text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  ready_at timestamptz
);
CREATE INDEX IF NOT EXISTS supplier_image_snapshots_feed_idx
  ON public.supplier_image_snapshots (workspace_id, feed_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.supplier_image_snapshot_rows (
  id bigserial PRIMARY KEY,
  snapshot_id uuid NOT NULL REFERENCES public.supplier_image_snapshots(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL,
  row_no integer NOT NULL,
  ref text NOT NULL,
  cover_url text,
  gallery_urls text[] NOT NULL DEFAULT '{}',
  image_signature text NOT NULL,
  UNIQUE (snapshot_id, row_no)
);

CREATE TABLE IF NOT EXISTS public.supplier_image_snapshot_keys (
  snapshot_id uuid NOT NULL REFERENCES public.supplier_image_snapshots(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('exact','compact')),
  key text NOT NULL,
  row_id bigint NOT NULL REFERENCES public.supplier_image_snapshot_rows(id) ON DELETE CASCADE,
  PRIMARY KEY (snapshot_id, kind, key, row_id)
);

-- ---------------------------------------------------------------------
-- 2. Execuções e registo por produto
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.supplier_image_recovery_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  feed_id uuid REFERENCES public.supplier_feeds(id) ON DELETE SET NULL,
  snapshot_id uuid REFERENCES public.supplier_image_snapshots(id) ON DELETE SET NULL,
  mode text NOT NULL DEFAULT 'missing' CHECK (mode IN ('missing','complete_gallery')),
  mapping jsonb NOT NULL,
  status text NOT NULL DEFAULT 'simulated'
    CHECK (status IN ('simulated','running','completed','cancelled')),
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS supplier_image_recovery_jobs_ws_idx
  ON public.supplier_image_recovery_jobs (workspace_id, feed_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.supplier_image_recovery_items (
  id bigserial PRIMARY KEY,
  job_id uuid NOT NULL REFERENCES public.supplier_image_recovery_jobs(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('pending','done','failed','skipped','no_match','ambiguous')),
  match_field text,
  match_kind text,
  match_value text,
  supplier_ref text,
  candidates integer NOT NULL DEFAULT 0,
  cover_url text,
  gallery_urls text[] NOT NULL DEFAULT '{}',
  inserted_count integer NOT NULL DEFAULT 0,
  attempts integer NOT NULL DEFAULT 0,
  message text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, product_id)
);
CREATE INDEX IF NOT EXISTS supplier_image_recovery_items_pending_idx
  ON public.supplier_image_recovery_items (job_id, id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS supplier_image_recovery_items_status_idx
  ON public.supplier_image_recovery_items (job_id, status);

-- Leitura para membros do workspace; escrita só pelas RPCs abaixo.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['supplier_image_snapshots','supplier_image_snapshot_rows',
                           'supplier_image_recovery_jobs','supplier_image_recovery_items'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    EXECUTE format('GRANT SELECT ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('DROP POLICY IF EXISTS "Members read %s" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "Members read %s" ON public.%I FOR SELECT TO authenticated USING ('
      'workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())))', t, t);
  END LOOP;
END $$;
ALTER TABLE public.supplier_image_snapshot_keys ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.supplier_image_snapshot_keys FROM anon, authenticated;
GRANT ALL ON public.supplier_image_snapshot_keys TO service_role;
GRANT USAGE ON SEQUENCE public.supplier_image_snapshot_rows_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.supplier_image_recovery_items_id_seq TO service_role;

-- ---------------------------------------------------------------------
-- 3. RPC: carregar o catálogo
-- ---------------------------------------------------------------------
-- Devolve um snapshot pronto e recente (24 h) com o mesmo mapeamento, ou abre um novo.
CREATE OR REPLACE FUNCTION public.supplier_image_snapshot_begin(
  _feed_id uuid, _mapping jsonb, _source text DEFAULT 'feed', _max_age_hours integer DEFAULT 24,
  _workspace_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ws uuid;
  v_hash text := md5(coalesce(_mapping, '{}'::jsonb)::text);
  v_snap public.supplier_image_snapshots;
BEGIN
  IF _source NOT IN ('feed','upload') OR jsonb_typeof(_mapping) <> 'object' THEN
    RAISE EXCEPTION 'Pedido inválido' USING ERRCODE = '22023';
  END IF;
  IF _feed_id IS NOT NULL THEN
    SELECT workspace_id INTO v_ws FROM public.supplier_feeds WHERE id = _feed_id;
    IF v_ws IS NULL OR (_workspace_id IS NOT NULL AND _workspace_id <> v_ws) THEN
      RAISE EXCEPTION 'Fornecedor não encontrado' USING ERRCODE = 'P0002';
    END IF;
  ELSE
    v_ws := _workspace_id;
    IF v_ws IS NULL OR _source <> 'upload' THEN RAISE EXCEPTION 'Pedido inválido' USING ERRCODE = '22023'; END IF;
  END IF;
  PERFORM public.sir_assert_manager(v_ws);

  IF _feed_id IS NOT NULL THEN
    UPDATE public.supplier_feeds SET image_mapping = _mapping WHERE id = _feed_id AND image_mapping IS DISTINCT FROM _mapping;
  END IF;

  IF _source = 'feed' AND coalesce(_max_age_hours, 0) > 0 THEN
    SELECT * INTO v_snap FROM public.supplier_image_snapshots
     WHERE workspace_id = v_ws AND feed_id = _feed_id AND source = 'feed' AND status = 'ready'
       AND mapping_hash = v_hash AND ready_at > now() - make_interval(hours => least(_max_age_hours, 168))
     ORDER BY ready_at DESC LIMIT 1;
    IF FOUND THEN
      RETURN jsonb_build_object('snapshot_id', v_snap.id, 'reused', true, 'row_count', v_snap.row_count,
                                'ready_at', v_snap.ready_at, 'stats', v_snap.stats);
    END IF;
  END IF;

  -- Carregamentos antigos: mantém só os 2 mais recentes por fornecedor e apaga os abandonados.
  DELETE FROM public.supplier_image_snapshots s
   WHERE s.workspace_id = v_ws AND s.feed_id IS NOT DISTINCT FROM _feed_id
     AND ((s.status <> 'ready' AND s.created_at < now() - interval '1 hour')
          OR (s.status = 'ready' AND s.id NOT IN (
                SELECT k.id FROM public.supplier_image_snapshots k
                 WHERE k.workspace_id = v_ws AND k.feed_id IS NOT DISTINCT FROM _feed_id AND k.status = 'ready'
                 ORDER BY k.ready_at DESC LIMIT 2)));

  INSERT INTO public.supplier_image_snapshots (workspace_id, feed_id, source, mapping, mapping_hash, created_by)
  VALUES (v_ws, _feed_id, _source, _mapping, v_hash, auth.uid())
  RETURNING * INTO v_snap;
  RETURN jsonb_build_object('snapshot_id', v_snap.id, 'reused', false);
END;
$$;

-- _rows: [{"n":1,"ref":"AJ-HUB2-W","keys":["AJ-HUB2-W"],"cover":"https://…","gallery":["https://…"]}]
CREATE OR REPLACE FUNCTION public.supplier_image_snapshot_add_rows(_snapshot_id uuid, _rows jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_snap public.supplier_image_snapshots;
  v_count integer;
BEGIN
  SELECT * INTO v_snap FROM public.supplier_image_snapshots WHERE id = _snapshot_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Carregamento não encontrado' USING ERRCODE = 'P0002'; END IF;
  PERFORM public.sir_assert_manager(v_snap.workspace_id);
  IF v_snap.status <> 'loading' THEN RAISE EXCEPTION 'Carregamento já fechado' USING ERRCODE = '55000'; END IF;
  IF jsonb_typeof(_rows) <> 'array' OR jsonb_array_length(_rows) > 5000 THEN
    RAISE EXCEPTION 'Lote inválido (máximo 5000 linhas)' USING ERRCODE = '22023';
  END IF;

  WITH src AS (
    SELECT (r->>'n')::integer AS row_no,
           left(coalesce(r->>'ref', ''), 200) AS ref,
           CASE WHEN r->>'cover' ~* '^https?://' THEN r->>'cover' END AS cover_url,
           ARRAY(SELECT g FROM jsonb_array_elements_text(coalesce(r->'gallery', '[]'::jsonb)) WITH ORDINALITY x(g, o)
                  WHERE g ~* '^https?://' ORDER BY o LIMIT 30) AS gallery_urls,
           ARRAY(SELECT k FROM jsonb_array_elements_text(coalesce(r->'keys', '[]'::jsonb)) k LIMIT 12) AS keys
      FROM jsonb_array_elements(_rows) r
     WHERE (r->>'n') ~ '^\d+$'
  ), ins AS (
    INSERT INTO public.supplier_image_snapshot_rows
      (snapshot_id, workspace_id, row_no, ref, cover_url, gallery_urls, image_signature)
    SELECT _snapshot_id, v_snap.workspace_id, s.row_no, s.ref, s.cover_url, s.gallery_urls,
           md5(coalesce(s.cover_url, '') || '|' || array_to_string(s.gallery_urls, '|'))
      FROM src s
     WHERE s.cover_url IS NOT NULL OR cardinality(s.gallery_urls) > 0
    ON CONFLICT (snapshot_id, row_no) DO NOTHING
    RETURNING id, row_no
  ), keyed AS (
    SELECT i.id, k.kind, k.key
      FROM ins i JOIN src s ON s.row_no = i.row_no
      CROSS JOIN LATERAL unnest(s.keys) raw(value)
      CROSS JOIN LATERAL (VALUES ('exact', public.sir_key_exact(raw.value)),
                                 ('compact', public.sir_key_compact(raw.value))) k(kind, key)
     WHERE k.key IS NOT NULL
  ), keys_ins AS (
    INSERT INTO public.supplier_image_snapshot_keys (snapshot_id, kind, key, row_id)
    SELECT DISTINCT _snapshot_id, kind, key, id FROM keyed
    ON CONFLICT DO NOTHING
  )
  SELECT count(*) INTO v_count FROM ins;

  UPDATE public.supplier_image_snapshots SET row_count = row_count + v_count WHERE id = _snapshot_id;
  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.supplier_image_snapshot_finish(
  _snapshot_id uuid, _ok boolean, _stats jsonb DEFAULT '{}'::jsonb, _error text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_snap public.supplier_image_snapshots;
BEGIN
  SELECT * INTO v_snap FROM public.supplier_image_snapshots WHERE id = _snapshot_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Carregamento não encontrado' USING ERRCODE = 'P0002'; END IF;
  PERFORM public.sir_assert_manager(v_snap.workspace_id);
  IF v_snap.status <> 'loading' THEN RAISE EXCEPTION 'Carregamento já fechado' USING ERRCODE = '55000'; END IF;
  UPDATE public.supplier_image_snapshots
     SET status = CASE WHEN _ok AND row_count > 0 THEN 'ready' ELSE 'failed' END,
         stats = coalesce(_stats, '{}'::jsonb),
         error = CASE WHEN _ok AND row_count > 0 THEN NULL
                      ELSE coalesce(left(_error, 500), 'O catálogo não tem linhas com referência e imagem.') END,
         ready_at = CASE WHEN _ok AND row_count > 0 THEN now() END
   WHERE id = _snapshot_id
  RETURNING * INTO v_snap;
  -- Estatísticas atualizadas para a simulação que se segue.
  ANALYZE public.supplier_image_snapshot_rows;
  ANALYZE public.supplier_image_snapshot_keys;
  RETURN jsonb_build_object('snapshot_id', v_snap.id, 'status', v_snap.status, 'row_count', v_snap.row_count,
                            'error', v_snap.error, 'ready_at', v_snap.ready_at, 'stats', v_snap.stats);
END;
$$;

-- ---------------------------------------------------------------------
-- 4. RPC: simulação (não escreve nos produtos)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.supplier_image_recovery_simulate(
  _snapshot_id uuid, _mode text DEFAULT 'missing', _product_fields text[] DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
-- Junções por hash: as CTE e um catálogo acabado de carregar têm estimativas de 1 linha, e os ciclos
-- aninhados resultantes levavam ~1 min com 10 000 produtos (0,4 s assim).
SET search_path = public SET enable_nestloop = off AS $$
DECLARE
  v_snap public.supplier_image_snapshots;
  v_supplier uuid;
  v_fields text[];
  v_job uuid;
  v_summary jsonb;
BEGIN
  SELECT * INTO v_snap FROM public.supplier_image_snapshots WHERE id = _snapshot_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Carregamento não encontrado' USING ERRCODE = 'P0002'; END IF;
  PERFORM public.sir_assert_manager(v_snap.workspace_id);
  IF v_snap.status <> 'ready' THEN RAISE EXCEPTION 'O catálogo ainda não está carregado' USING ERRCODE = '55000'; END IF;
  IF _mode NOT IN ('missing','complete_gallery') THEN RAISE EXCEPTION 'Modo inválido' USING ERRCODE = '22023'; END IF;

  v_fields := ARRAY(SELECT f FROM unnest(coalesce(_product_fields,
                ARRAY(SELECT jsonb_array_elements_text(coalesce(v_snap.mapping->'product_fields', '["sku","mpn","supplier_sku"]'::jsonb)))))
                WITH ORDINALITY x(f, o)
              WHERE f IN ('sku','mpn','supplier_sku') ORDER BY o);
  IF cardinality(v_fields) = 0 THEN v_fields := ARRAY['sku','mpn','supplier_sku']; END IF;
  SELECT supplier_id INTO v_supplier FROM public.supplier_feeds WHERE id = v_snap.feed_id;

  -- Uma simulação ativa por fornecedor: as anteriores ainda por gravar são canceladas.
  UPDATE public.supplier_image_recovery_jobs
     SET status = 'cancelled', finished_at = now(), updated_at = now()
   WHERE workspace_id = v_snap.workspace_id AND feed_id IS NOT DISTINCT FROM v_snap.feed_id AND status = 'simulated';

  INSERT INTO public.supplier_image_recovery_jobs (workspace_id, feed_id, snapshot_id, mode, mapping, created_by)
  VALUES (v_snap.workspace_id, v_snap.feed_id, _snapshot_id, _mode,
          v_snap.mapping || jsonb_build_object('product_fields', to_jsonb(v_fields)), auth.uid())
  RETURNING id INTO v_job;

  WITH img AS MATERIALIZED (
    SELECT DISTINCT product_id FROM public.product_images WHERE workspace_id = v_snap.workspace_id
  ), eligible AS MATERIALIZED (
    SELECT p.id, p.sku, p.mpn
      FROM public.products p
      LEFT JOIN img ON img.product_id = p.id
     WHERE p.workspace_id = v_snap.workspace_id
       AND coalesce(p.status, '') <> 'archived'
       AND CASE WHEN _mode = 'missing'
                THEN img.product_id IS NULL AND coalesce(cardinality(p.images), 0) = 0
                ELSE img.product_id IS NOT NULL OR coalesce(cardinality(p.images), 0) > 0 END
  ), pkeys AS MATERIALIZED (
    SELECT e.id AS product_id, f.field, f.value, array_position(v_fields, f.field) AS field_rank
      FROM eligible e
      CROSS JOIN LATERAL (VALUES ('sku', e.sku), ('mpn', e.mpn)) f(field, value)
     WHERE f.field = ANY (v_fields) AND nullif(btrim(f.value), '') IS NOT NULL
    UNION
    SELECT e.id, 'supplier_sku', sp.supplier_sku, array_position(v_fields, 'supplier_sku')
      FROM eligible e
      JOIN public.supplier_products sp ON sp.product_id = e.id AND sp.workspace_id = v_snap.workspace_id
     WHERE 'supplier_sku' = ANY (v_fields)
       AND (v_supplier IS NULL OR sp.supplier_id = v_supplier)
       AND nullif(btrim(sp.supplier_sku), '') IS NOT NULL
  ), hits AS MATERIALIZED (
    -- Primeiro tenta a chave exata, depois sem separadores; dentro de cada uma, segue a ordem dos campos.
    SELECT pk.product_id, pk.field, pk.value, k.kind,
           (CASE k.kind WHEN 'exact' THEN 0 ELSE 100 END) + pk.field_rank AS rank, r.id AS row_id,
           r.image_signature
      FROM pkeys pk
      CROSS JOIN LATERAL (VALUES ('exact', public.sir_key_exact(pk.value)),
                                 ('compact', public.sir_key_compact(pk.value))) k(kind, key)
      JOIN public.supplier_image_snapshot_keys sk
        ON sk.snapshot_id = _snapshot_id AND sk.kind = k.kind AND sk.key = k.key
      JOIN public.supplier_image_snapshot_rows r ON r.id = sk.row_id AND r.workspace_id = v_snap.workspace_id
     WHERE k.key IS NOT NULL
  ), top AS MATERIALIZED (
    SELECT * FROM (SELECT h.*, min(h.rank) OVER (PARTITION BY h.product_id) AS best_rank FROM hits h) x
     WHERE rank = best_rank
  ), chosen AS (
    -- Agregação única (sem juntar subconsultas): as estimativas das CTE levavam a ciclos aninhados lentos.
    SELECT product_id, count(DISTINCT image_signature) AS signatures, min(row_id) AS row_id,
           (array_agg(field ORDER BY row_id))[1] AS field,
           (array_agg(kind ORDER BY row_id))[1] AS kind,
           (array_agg(value ORDER BY row_id))[1] AS value
      FROM top GROUP BY product_id
  ), keyed AS (
    SELECT DISTINCT product_id FROM pkeys
  )
  INSERT INTO public.supplier_image_recovery_items
    (job_id, workspace_id, product_id, status, match_field, match_kind, match_value, supplier_ref,
     candidates, cover_url, gallery_urls, message)
  SELECT v_job, v_snap.workspace_id, e.id,
         CASE WHEN c.product_id IS NULL THEN 'no_match'
              WHEN c.signatures > 1 THEN 'ambiguous'
              ELSE 'pending' END,
         c.field, c.kind, c.value, r.ref, coalesce(c.signatures, 0),
         CASE WHEN c.signatures = 1 THEN r.cover_url END,
         CASE WHEN c.signatures = 1 THEN r.gallery_urls ELSE '{}' END,
         CASE WHEN c.product_id IS NULL AND kd.product_id IS NULL
                THEN 'Produto sem SKU, MPN nem referência do fornecedor'
              WHEN c.product_id IS NULL THEN 'Referência não encontrada no catálogo do fornecedor'
              WHEN c.signatures > 1 THEN format('%s artigos do catálogo com imagens diferentes', c.signatures) END
    FROM eligible e
    LEFT JOIN chosen c ON c.product_id = e.id
    LEFT JOIN public.supplier_image_snapshot_rows r ON r.id = c.row_id
    LEFT JOIN keyed kd ON kd.product_id = e.id;

  v_summary := public.supplier_image_recovery_summary(v_job);
  UPDATE public.supplier_image_recovery_jobs SET summary = v_summary WHERE id = v_job;
  RETURN jsonb_build_object('job_id', v_job) || v_summary;
END;
$$;

-- ---------------------------------------------------------------------
-- 5. RPC: resumo e registo
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.supplier_image_recovery_summary(_job_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_job public.supplier_image_recovery_jobs; v jsonb;
BEGIN
  SELECT * INTO v_job FROM public.supplier_image_recovery_jobs WHERE id = _job_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Execução não encontrada' USING ERRCODE = 'P0002'; END IF;
  IF NOT public.sir_is_service_role() AND NOT (
       v_job.workspace_id IN (SELECT public.get_user_workspace_ids()) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'Sem acesso' USING ERRCODE = '42501';
  END IF;
  SELECT jsonb_build_object(
    'status', v_job.status, 'mode', v_job.mode,
    'eligible', count(*),
    'matched', count(*) FILTER (WHERE status IN ('pending','done','failed','skipped')),
    'pending', count(*) FILTER (WHERE status = 'pending'),
    'done', count(*) FILTER (WHERE status = 'done'),
    'failed', count(*) FILTER (WHERE status = 'failed'),
    'skipped', count(*) FILTER (WHERE status = 'skipped'),
    'no_match', count(*) FILTER (WHERE status = 'no_match'),
    'ambiguous', count(*) FILTER (WHERE status = 'ambiguous'),
    'by_field', coalesce((SELECT jsonb_object_agg(k, n) FROM (
        SELECT match_field || ':' || match_kind AS k, count(*) AS n FROM public.supplier_image_recovery_items
         WHERE job_id = _job_id AND status IN ('pending','done','failed','skipped') GROUP BY 1) f), '{}'::jsonb),
    'planned_covers', count(*) FILTER (WHERE status IN ('pending','done','failed') AND cover_url IS NOT NULL),
    'planned_gallery', coalesce(sum(cardinality(gallery_urls)) FILTER (WHERE status IN ('pending','done','failed')), 0),
    'inserted_images', coalesce(sum(inserted_count), 0),
    'started_at', v_job.started_at, 'finished_at', v_job.finished_at)
  INTO v
  FROM public.supplier_image_recovery_items WHERE job_id = _job_id;
  RETURN v;
END;
$$;

-- ---------------------------------------------------------------------
-- 6. RPC: gravar um lote
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.supplier_image_recovery_run_batch(_job_id uuid, _batch_size integer DEFAULT 100)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_job public.supplier_image_recovery_jobs;
  v_limit integer := least(greatest(coalesce(_batch_size, 100), 1), 500);
  it record;
  p record;
  v_existing text[];
  v_has_rows boolean;
  v_next integer;
  v_urls text[];
  v_inserted integer;
  v_n integer;
  v_done integer := 0; v_failed integer := 0; v_skipped integer := 0; v_images integer := 0;
  v_remaining integer;
BEGIN
  SELECT * INTO v_job FROM public.supplier_image_recovery_jobs WHERE id = _job_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Execução não encontrada' USING ERRCODE = 'P0002'; END IF;
  PERFORM public.sir_assert_manager(v_job.workspace_id);
  IF v_job.status NOT IN ('simulated','running') THEN
    RAISE EXCEPTION 'Esta execução já terminou (%).', v_job.status USING ERRCODE = '55000';
  END IF;
  IF v_job.status = 'simulated' THEN
    UPDATE public.supplier_image_recovery_jobs SET status = 'running', started_at = coalesce(started_at, now()), updated_at = now()
     WHERE id = _job_id AND status = 'simulated';
  END IF;

  FOR it IN
    SELECT i.id, i.product_id, i.cover_url, i.gallery_urls
      FROM public.supplier_image_recovery_items i
     WHERE i.job_id = _job_id AND i.status = 'pending'
     ORDER BY i.id
     LIMIT v_limit
     FOR UPDATE SKIP LOCKED
  LOOP
    BEGIN
      SELECT id, images, primary_image_index INTO p
        FROM public.products WHERE id = it.product_id AND workspace_id = v_job.workspace_id FOR UPDATE;
      IF NOT FOUND THEN
        UPDATE public.supplier_image_recovery_items SET status = 'skipped', message = 'Produto já não existe neste workspace',
               attempts = attempts + 1, updated_at = now() WHERE id = it.id;
        v_skipped := v_skipped + 1;
        CONTINUE;
      END IF;

      SELECT coalesce(array_agg(url ORDER BY is_cover DESC, position, created_at), '{}'), count(*) > 0,
             coalesce(max(position) + 1, 0)
        INTO v_existing, v_has_rows, v_next
        FROM public.product_images WHERE product_id = p.id;

      -- Imagens manuais nunca são substituídas nem reordenadas.
      IF v_job.mode = 'missing' AND (v_has_rows OR coalesce(cardinality(p.images), 0) > 0) THEN
        UPDATE public.supplier_image_recovery_items SET status = 'skipped',
               message = 'O produto passou a ter imagens desde a simulação', attempts = attempts + 1, updated_at = now()
         WHERE id = it.id;
        v_skipped := v_skipped + 1;
        CONTINUE;
      END IF;

      v_inserted := 0;
      -- Fotografias só na lista antiga (products.images): passam para a galeria antes, mantendo a capa,
      -- porque o trigger de sincronização reescreve products.images a partir de product_images.
      IF NOT v_has_rows AND coalesce(cardinality(p.images), 0) > 0 THEN
        v_urls := ARRAY(SELECT u FROM (
                    SELECT u, min(CASE WHEN o - 1 = coalesce(p.primary_image_index, 0) THEN 0 ELSE o END) AS ord
                      FROM unnest(p.images) WITH ORDINALITY x(u, o)
                     WHERE nullif(btrim(u), '') IS NOT NULL GROUP BY u) s ORDER BY ord);
        INSERT INTO public.product_images (workspace_id, product_id, url, position, is_cover)
        SELECT v_job.workspace_id, p.id, u, o - 1, o = 1 FROM unnest(v_urls) WITH ORDINALITY x(u, o)
        ON CONFLICT (product_id, url) DO NOTHING;
        v_existing := v_urls;
        v_has_rows := cardinality(v_urls) > 0;
        v_next := cardinality(v_urls);
      END IF;

      v_urls := ARRAY(SELECT u FROM (
                  SELECT DISTINCT ON (u) u, o FROM unnest(
                    CASE WHEN it.cover_url IS NULL THEN '{}'::text[] ELSE ARRAY[it.cover_url] END || it.gallery_urls)
                    WITH ORDINALITY x(u, o) ORDER BY u, o) s
                WHERE NOT (u = ANY (v_existing)) ORDER BY o);

      IF cardinality(v_urls) > 0 THEN
        INSERT INTO public.product_images (workspace_id, product_id, url, position, is_cover)
        SELECT v_job.workspace_id, p.id, u, v_next + o - 1, NOT v_has_rows AND o = 1
          FROM unnest(v_urls) WITH ORDINALITY x(u, o)
        ON CONFLICT (product_id, url) DO NOTHING;
        GET DIAGNOSTICS v_n = ROW_COUNT;
        v_inserted := v_n;
      END IF;

      UPDATE public.supplier_image_recovery_items
         SET status = CASE WHEN v_inserted > 0 THEN 'done' ELSE 'skipped' END,
             inserted_count = v_inserted,
             message = CASE WHEN v_inserted = 0 THEN 'As imagens do fornecedor já estavam na ficha' END,
             attempts = attempts + 1, updated_at = now()
       WHERE id = it.id;
      IF v_inserted > 0 THEN v_done := v_done + 1; ELSE v_skipped := v_skipped + 1; END IF;
      v_images := v_images + v_inserted;
    EXCEPTION WHEN OTHERS THEN
      UPDATE public.supplier_image_recovery_items
         SET status = 'failed', message = left(SQLERRM, 300), attempts = attempts + 1, updated_at = now()
       WHERE id = it.id;
      v_failed := v_failed + 1;
    END;
  END LOOP;

  SELECT count(*) INTO v_remaining FROM public.supplier_image_recovery_items WHERE job_id = _job_id AND status = 'pending';
  IF v_remaining = 0 THEN
    UPDATE public.supplier_image_recovery_jobs
       SET status = 'completed', finished_at = now(), updated_at = now(),
           summary = public.supplier_image_recovery_summary(_job_id)
     WHERE id = _job_id AND status = 'running';
  ELSE
    UPDATE public.supplier_image_recovery_jobs SET updated_at = now() WHERE id = _job_id;
  END IF;

  RETURN jsonb_build_object('done', v_done, 'failed', v_failed, 'skipped', v_skipped,
                            'images', v_images, 'remaining', v_remaining);
END;
$$;

-- Volta a pôr as falhas em fila (retomar depois de um erro).
CREATE OR REPLACE FUNCTION public.supplier_image_recovery_retry_failed(_job_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_job public.supplier_image_recovery_jobs; v_n integer;
BEGIN
  SELECT * INTO v_job FROM public.supplier_image_recovery_jobs WHERE id = _job_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Execução não encontrada' USING ERRCODE = 'P0002'; END IF;
  PERFORM public.sir_assert_manager(v_job.workspace_id);
  IF v_job.status = 'cancelled' THEN RAISE EXCEPTION 'Execução cancelada' USING ERRCODE = '55000'; END IF;
  UPDATE public.supplier_image_recovery_items SET status = 'pending', message = NULL, updated_at = now()
   WHERE job_id = _job_id AND status = 'failed';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n > 0 THEN
    UPDATE public.supplier_image_recovery_jobs SET status = 'running', finished_at = NULL, updated_at = now()
     WHERE id = _job_id;
  END IF;
  RETURN v_n;
END;
$$;

CREATE OR REPLACE FUNCTION public.supplier_image_recovery_cancel(_job_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_job public.supplier_image_recovery_jobs;
BEGIN
  SELECT * INTO v_job FROM public.supplier_image_recovery_jobs WHERE id = _job_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Execução não encontrada' USING ERRCODE = 'P0002'; END IF;
  PERFORM public.sir_assert_manager(v_job.workspace_id);
  UPDATE public.supplier_image_recovery_jobs
     SET status = 'cancelled', finished_at = now(), updated_at = now(),
         summary = public.supplier_image_recovery_summary(_job_id)
   WHERE id = _job_id AND status IN ('simulated','running');
END;
$$;

REVOKE ALL ON FUNCTION public.supplier_image_snapshot_begin(uuid, jsonb, text, integer, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.supplier_image_snapshot_add_rows(uuid, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.supplier_image_snapshot_finish(uuid, boolean, jsonb, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.supplier_image_recovery_simulate(uuid, text, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.supplier_image_recovery_summary(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.supplier_image_recovery_run_batch(uuid, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.supplier_image_recovery_retry_failed(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.supplier_image_recovery_cancel(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.supplier_image_snapshot_begin(uuid, jsonb, text, integer, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.supplier_image_snapshot_add_rows(uuid, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.supplier_image_snapshot_finish(uuid, boolean, jsonb, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.supplier_image_recovery_simulate(uuid, text, text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.supplier_image_recovery_summary(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.supplier_image_recovery_run_batch(uuid, integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.supplier_image_recovery_retry_failed(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.supplier_image_recovery_cancel(uuid) TO authenticated, service_role;
