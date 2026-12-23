-- «Gerir relações em massa» (Produtos → ⋯ → Gerir relações em massa).
--
-- Duas fontes complementares de relações entre produtos, sempre do mesmo workspace:
--   1. Fornecedor (Visiotech Connect, coluna related_products do feed): referências exatas;
--   2. IA em massa: candidatos escolhidos em todo o catálogo, sugestões validadas no servidor.
-- Regras (função product-relations-bulk + _shared/productRelationsBulk.ts):
--   * tudo o que entra fica pendente (validation_status = 'pending', is_active = false): a loja
--     só mostra relações ativas, por isso nada aparece sem aprovação;
--   * relações manuais, aprovadas ou rejeitadas nunca são alteradas nem apagadas; um par
--     origem→alvo que já exista (qualquer tipo ou estado) nunca é recriado;
--   * cada relação guarda a origem (source), a execução (run_id) e o feed (source_feed_id).
--
-- Esta migração cria:
--   * product_relation_runs: histórico de execuções e simulações, com progresso e resumo;
--     no máximo UMA execução em curso por workspace e fonte (evita duplicados);
--   * product_relation_run_items: fila de produtos de uma execução de IA (SKIP LOCKED);
--   * product_relation_feed_state: hash por SKU do feed (sincronização incremental);
--   * RPCs: product_relation_ai_enqueue / _claim / _finish (servidor),
--           product_relations_review (aprovar/rejeitar em lote, gestores),
--           product_relations_bulk_counts (contagens por origem/tipo/estado, membros).
-- O agendamento (a cada minuto) é criado à parte com o agendador gerido da plataforma:
--   job «product-relations-bulk», «* * * * *», POST /functions/v1/product-relations-bulk,
--   body {"action":"tick"}, autorização com a chave service role.

-- ── 1. product_relations: origem e execução ─────────────────────────────────
ALTER TABLE public.product_relations
  ADD COLUMN IF NOT EXISTS run_id uuid,
  ADD COLUMN IF NOT EXISTS source_feed_id uuid;

CREATE INDEX IF NOT EXISTS idx_product_relations_review
  ON public.product_relations (workspace_id, validation_status, source, relation_type);
CREATE INDEX IF NOT EXISTS idx_product_relations_run
  ON public.product_relations (run_id) WHERE run_id IS NOT NULL;

COMMENT ON COLUMN public.product_relations.source IS
  'Origem: manual, ai_commerce (IA produto a produto), ai_bulk (IA em massa), supplier_feed (fornecedor).';
COMMENT ON COLUMN public.product_relations.run_id IS 'Execução de «Gerir relações em massa» que criou a relação.';
COMMENT ON COLUMN public.product_relations.source_feed_id IS 'Feed do fornecedor que originou a relação (source = supplier_feed).';

-- ── 2. Execuções ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.product_relation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('supplier_feed', 'ai')),
  dry_run boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'running', 'done', 'failed', 'cancelled')),
  scope jsonb NOT NULL DEFAULT '{}'::jsonb,
  feed_id uuid REFERENCES public.supplier_feeds(id) ON DELETE SET NULL,
  incremental boolean NOT NULL DEFAULT true,
  total integer NOT NULL DEFAULT 0,
  processed integer NOT NULL DEFAULT 0,
  failed integer NOT NULL DEFAULT 0,
  relations_created integer NOT NULL DEFAULT 0,
  credits_estimated integer NOT NULL DEFAULT 0,
  credits_used integer NOT NULL DEFAULT 0,
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  error text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS product_relation_runs_one_active
  ON public.product_relation_runs (workspace_id, kind)
  WHERE status IN ('queued', 'running') AND NOT dry_run;
CREATE INDEX IF NOT EXISTS product_relation_runs_ws
  ON public.product_relation_runs (workspace_id, created_at DESC);

ALTER TABLE public.product_relation_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members read product relation runs" ON public.product_relation_runs;
CREATE POLICY "Members read product relation runs" ON public.product_relation_runs
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));
REVOKE INSERT, UPDATE, DELETE ON public.product_relation_runs FROM authenticated, anon;
GRANT SELECT ON public.product_relation_runs TO authenticated;
GRANT ALL ON public.product_relation_runs TO service_role;

-- ── 3. Fila de produtos de uma execução de IA ───────────────────────────────
CREATE TABLE IF NOT EXISTS public.product_relation_run_items (
  run_id uuid NOT NULL REFERENCES public.product_relation_runs(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'claimed', 'done', 'failed', 'skipped')),
  attempts integer NOT NULL DEFAULT 0,
  claimed_at timestamptz,
  claim_token uuid,
  suggestions_created integer NOT NULL DEFAULT 0,
  rejected integer NOT NULL DEFAULT 0,
  last_error text,
  finished_at timestamptz,
  PRIMARY KEY (run_id, product_id)
);
CREATE INDEX IF NOT EXISTS product_relation_run_items_pending
  ON public.product_relation_run_items (run_id, status);
CREATE INDEX IF NOT EXISTS product_relation_run_items_product
  ON public.product_relation_run_items (workspace_id, product_id) WHERE status = 'done';

ALTER TABLE public.product_relation_run_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.product_relation_run_items FROM authenticated, anon;
GRANT ALL ON public.product_relation_run_items TO service_role;

-- ── 4. Estado incremental do feed ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.product_relation_feed_state (
  feed_id uuid NOT NULL REFERENCES public.supplier_feeds(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL,
  sku_key text NOT NULL,
  related_hash text NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (feed_id, sku_key)
);
ALTER TABLE public.product_relation_feed_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.product_relation_feed_state FROM authenticated, anon;
GRANT ALL ON public.product_relation_feed_state TO service_role;

-- ── 5. Utilitários ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.prb_is_service_role()
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role', '') = 'service_role'
$$;

CREATE OR REPLACE FUNCTION public.prb_assert_service()
RETURNS void LANGUAGE plpgsql STABLE AS $$
BEGIN
  IF NOT public.prb_is_service_role() THEN
    RAISE EXCEPTION 'Reservado ao servidor' USING ERRCODE = '42501';
  END IF;
END;
$$;

-- Categorias da loja escolhidas + todas as descendentes (árvore product_categories.parent_id).
CREATE OR REPLACE FUNCTION public.prb_category_tree(p_workspace uuid, p_category_ids uuid[])
RETURNS TABLE (id uuid) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH RECURSIVE t AS (
    SELECT c.id FROM public.product_categories c
     WHERE c.workspace_id = p_workspace AND c.id = ANY (coalesce(p_category_ids, '{}'::uuid[]))
    UNION
    SELECT c.id FROM public.product_categories c JOIN t ON c.parent_id = t.id
     WHERE c.workspace_id = p_workspace
  )
  SELECT t.id FROM t
$$;
REVOKE ALL ON FUNCTION public.prb_category_tree(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.prb_category_tree(uuid, uuid[]) TO authenticated, service_role;

-- ── 6. IA: fila, reserva e conclusão (servidor) ─────────────────────────────
-- Enfileira os produtos do âmbito da execução (catálogo completo ou categorias + descendentes),
-- só ativos e rascunhos. Com scope.reanalyse = false (omissão), salta os produtos já analisados
-- por uma execução de IA anterior concluída (prevenção de duplicados e de créditos gastos 2x).
CREATE OR REPLACE FUNCTION public.product_relation_ai_enqueue(p_run uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_run public.product_relation_runs%ROWTYPE;
  v_cats uuid[];
  v_reanalyse boolean;
  v_published_only boolean;
  v_count integer;
BEGIN
  PERFORM public.prb_assert_service();
  SELECT * INTO v_run FROM public.product_relation_runs WHERE id = p_run AND kind = 'ai';
  IF v_run.id IS NULL THEN RAISE EXCEPTION 'Execução não encontrada'; END IF;

  v_reanalyse := coalesce((v_run.scope->>'reanalyse')::boolean, false);
  v_published_only := coalesce((v_run.scope->>'published_only')::boolean, false);
  IF jsonb_typeof(v_run.scope->'category_ids') = 'array' AND jsonb_array_length(v_run.scope->'category_ids') > 0 THEN
    SELECT array_agg(t.id) INTO v_cats
      FROM public.prb_category_tree(v_run.workspace_id,
             ARRAY(SELECT jsonb_array_elements_text(v_run.scope->'category_ids')::uuid)) t;
  END IF;

  INSERT INTO public.product_relation_run_items (run_id, product_id, workspace_id)
  SELECT p_run, p.id, p.workspace_id
    FROM public.products p
   WHERE p.workspace_id = v_run.workspace_id
     AND coalesce(p.status, 'active') IN ('active', 'draft')
     AND (NOT v_published_only OR p.store_published IS TRUE)
     AND (v_cats IS NULL OR p.store_category_id = ANY (v_cats))
     AND (v_reanalyse OR NOT EXISTS (
           SELECT 1 FROM public.product_relation_run_items i
             JOIN public.product_relation_runs r ON r.id = i.run_id
            WHERE i.workspace_id = p.workspace_id AND i.product_id = p.id
              AND i.status = 'done' AND NOT r.dry_run))
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_count = ROW_COUNT;

  UPDATE public.product_relation_runs
     SET total = v_count, credits_estimated = v_count, status = 'running',
         started_at = coalesce(started_at, now()), updated_at = now()
   WHERE id = p_run;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.product_relation_ai_enqueue(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.product_relation_ai_enqueue(uuid) TO service_role;

-- Reserva até p_limit produtos (SKIP LOCKED). Reservas com mais de 15 min voltam à fila;
-- no máximo 3 tentativas por produto.
CREATE OR REPLACE FUNCTION public.product_relation_ai_claim(p_run uuid, p_limit integer)
RETURNS TABLE (product_id uuid, claim_token uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
BEGIN
  PERFORM public.prb_assert_service();
  IF NOT EXISTS (SELECT 1 FROM public.product_relation_runs r WHERE r.id = p_run AND r.status = 'running') THEN
    RETURN;
  END IF;
  RETURN QUERY
  WITH cand AS (
    SELECT i.product_id
      FROM public.product_relation_run_items i
     WHERE i.run_id = p_run
       AND i.attempts < 3
       AND (i.status = 'pending' OR (i.status = 'claimed' AND i.claimed_at < now() - interval '15 minutes'))
     ORDER BY i.product_id
     LIMIT greatest(1, least(p_limit, 50))
     FOR UPDATE SKIP LOCKED
  )
  UPDATE public.product_relation_run_items i
     SET status = 'claimed', claimed_at = now(), attempts = i.attempts + 1, claim_token = gen_random_uuid()
    FROM cand
   WHERE i.run_id = p_run AND i.product_id = cand.product_id
  RETURNING i.product_id, i.claim_token;
END;
$$;
REVOKE ALL ON FUNCTION public.product_relation_ai_claim(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.product_relation_ai_claim(uuid, integer) TO service_role;

-- Regista o resultado de um produto (só o dono da reserva) e atualiza o progresso da execução.
-- p_status: done | failed | retry (volta à fila sem gastar tentativa, ex.: limite de pedidos).
CREATE OR REPLACE FUNCTION public.product_relation_ai_finish(
  p_run uuid, p_product uuid, p_token uuid, p_status text,
  p_created integer DEFAULT 0, p_rejected integer DEFAULT 0, p_error text DEFAULT NULL, p_credits integer DEFAULT 0)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ok boolean;
BEGIN
  PERFORM public.prb_assert_service();
  UPDATE public.product_relation_run_items
     SET status = CASE p_status WHEN 'retry' THEN 'pending' WHEN 'failed' THEN CASE WHEN attempts >= 3 THEN 'failed' ELSE 'pending' END ELSE 'done' END,
         attempts = CASE WHEN p_status = 'retry' THEN greatest(attempts - 1, 0) ELSE attempts END,
         suggestions_created = coalesce(p_created, 0),
         rejected = coalesce(p_rejected, 0),
         last_error = left(p_error, 500),
         finished_at = CASE WHEN p_status = 'done' OR (p_status = 'failed' AND attempts >= 3) THEN now() ELSE NULL END,
         claim_token = NULL
   WHERE run_id = p_run AND product_id = p_product AND claim_token = p_token
  RETURNING true INTO v_ok;
  IF NOT coalesce(v_ok, false) THEN RETURN false; END IF;

  UPDATE public.product_relation_runs r
     SET processed = s.done + s.failed,
         failed = s.failed,
         relations_created = s.created,
         credits_used = r.credits_used + greatest(coalesce(p_credits, 0), 0),
         status = CASE WHEN s.open = 0 AND r.status = 'running' THEN 'done' ELSE r.status END,
         finished_at = CASE WHEN s.open = 0 AND r.status = 'running' THEN now() ELSE r.finished_at END,
         updated_at = now()
    FROM (
      SELECT count(*) FILTER (WHERE status = 'done') AS done,
             count(*) FILTER (WHERE status = 'failed') AS failed,
             count(*) FILTER (WHERE status IN ('pending', 'claimed')) AS open,
             coalesce(sum(suggestions_created), 0)::int AS created
        FROM public.product_relation_run_items WHERE run_id = p_run
    ) s
   WHERE r.id = p_run;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.product_relation_ai_finish(uuid, uuid, uuid, text, integer, integer, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.product_relation_ai_finish(uuid, uuid, uuid, text, integer, integer, text, integer) TO service_role;

-- ── 7. Revisão em lote (gestores) ───────────────────────────────────────────
-- Aprova (ativa na loja) ou rejeita relações PENDENTES, por ids ou por filtro:
--   p_filters: { source, relation_type, run_id, category_ids (categoria do produto de origem) }.
-- Nunca toca em relações já aprovadas, rejeitadas ou manuais aprovadas.
CREATE OR REPLACE FUNCTION public.product_relations_review(
  p_workspace uuid, p_action text, p_ids uuid[] DEFAULT NULL, p_filters jsonb DEFAULT '{}'::jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_cats uuid[];
  v_count integer;
  v_filters jsonb := coalesce(p_filters, '{}'::jsonb);
BEGIN
  PERFORM public.sir_assert_manager(p_workspace);
  IF p_action NOT IN ('approve', 'reject') THEN
    RAISE EXCEPTION 'Ação inválida' USING ERRCODE = '22023';
  END IF;
  IF p_ids IS NULL AND v_filters = '{}'::jsonb THEN
    RAISE EXCEPTION 'Indique as relações ou um filtro' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(v_filters->'category_ids') = 'array' AND jsonb_array_length(v_filters->'category_ids') > 0 THEN
    SELECT array_agg(t.id) INTO v_cats
      FROM public.prb_category_tree(p_workspace, ARRAY(SELECT jsonb_array_elements_text(v_filters->'category_ids')::uuid)) t;
  END IF;

  UPDATE public.product_relations pr
     SET validation_status = CASE WHEN p_action = 'approve' THEN 'approved' ELSE 'rejected' END,
         is_active = (p_action = 'approve'),
         validated_by = auth.uid(),
         validated_at = now(),
         updated_at = now()
   WHERE pr.workspace_id = p_workspace
     AND coalesce(pr.validation_status, 'pending') = 'pending'
     AND (p_ids IS NULL OR pr.id = ANY (p_ids))
     AND (v_filters->>'source' IS NULL OR pr.source = v_filters->>'source')
     AND (v_filters->>'relation_type' IS NULL OR pr.relation_type = v_filters->>'relation_type')
     AND (v_filters->>'run_id' IS NULL OR pr.run_id = (v_filters->>'run_id')::uuid)
     AND (v_cats IS NULL OR EXISTS (
           SELECT 1 FROM public.products p
            WHERE p.id = pr.source_product_id AND p.store_category_id = ANY (v_cats)));
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.product_relations_review(uuid, text, uuid[], jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_relations_review(uuid, text, uuid[], jsonb) TO authenticated;

-- ── 8. Contagens (membros) ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.product_relations_bulk_counts(p_workspace uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.prb_is_service_role() AND NOT (
       p_workspace IN (SELECT public.get_user_workspace_ids()) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'Sem acesso a este workspace' USING ERRCODE = '42501';
  END IF;
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
             'source', coalesce(source, 'manual'),
             'relation_type', relation_type,
             'validation_status', coalesce(validation_status, 'pending'),
             'count', n))
      FROM (
        SELECT source, relation_type, validation_status, count(*) AS n
          FROM public.product_relations
         WHERE workspace_id = p_workspace
         GROUP BY 1, 2, 3
      ) g
  ), '[]'::jsonb);
END;
$$;
REVOKE ALL ON FUNCTION public.product_relations_bulk_counts(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_relations_bulk_counts(uuid) TO authenticated, service_role;
