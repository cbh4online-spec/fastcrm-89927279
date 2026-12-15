-- «Completar fichas» no servidor.
--
-- O preenchimento em massa com o «Preencher com IA (AI Commerce)» corria só no
-- browser (5 produtos em paralelo, parava quando o computador adormecia). Esta
-- migração cria uma tarefa por workspace que a função ai-commerce-bulk-worker
-- processa de minuto a minuto (pg_cron), em lotes retomáveis:
--   - ai_commerce_bulk_jobs: uma tarefa ativa por workspace, com contadores.
--   - ai_commerce_bulk_claims: reserva de cada produto em tratamento (SKIP LOCKED),
--     para que execuções sobrepostas nunca tratem o mesmo produto; no máximo
--     3 tentativas por produto.
-- Um produto está «em falta» quando não tem product_ai_commerce.ai_last_validation
-- (o mesmo critério do browser). Nunca mexe em preços, stock ou EAN.
-- Iniciar/parar: só gestores do workspace. Ler o estado: membros.

CREATE TABLE IF NOT EXISTS public.ai_commerce_bulk_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'stopped', 'done')),
  base_url text,
  concurrency integer NOT NULL DEFAULT 20 CHECK (concurrency BETWEEN 1 AND 30),
  started_by uuid,
  processed integer NOT NULL DEFAULT 0,
  failed integer NOT NULL DEFAULT 0,
  last_error text,
  started_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_tick_at timestamptz,
  finished_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS ai_commerce_bulk_jobs_one_running
  ON public.ai_commerce_bulk_jobs (workspace_id) WHERE status = 'running';
CREATE INDEX IF NOT EXISTS ai_commerce_bulk_jobs_ws ON public.ai_commerce_bulk_jobs (workspace_id, started_at DESC);

ALTER TABLE public.ai_commerce_bulk_jobs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members read ai commerce bulk jobs" ON public.ai_commerce_bulk_jobs;
CREATE POLICY "Members read ai commerce bulk jobs" ON public.ai_commerce_bulk_jobs
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));
REVOKE INSERT, UPDATE, DELETE ON public.ai_commerce_bulk_jobs FROM authenticated, anon;
GRANT SELECT ON public.ai_commerce_bulk_jobs TO authenticated;
GRANT ALL ON public.ai_commerce_bulk_jobs TO service_role;

CREATE TABLE IF NOT EXISTS public.ai_commerce_bulk_claims (
  product_id uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 1,
  released boolean NOT NULL DEFAULT false,
  claim_token uuid NOT NULL DEFAULT gen_random_uuid(),
  last_error text
);
CREATE INDEX IF NOT EXISTS ai_commerce_bulk_claims_ws ON public.ai_commerce_bulk_claims (workspace_id);

ALTER TABLE public.ai_commerce_bulk_claims ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_commerce_bulk_claims FROM authenticated, anon;
GRANT ALL ON public.ai_commerce_bulk_claims TO service_role;

-- ── Permissões ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.acb_is_service_role()
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role', '') = 'service_role'
$$;

CREATE OR REPLACE FUNCTION public.acb_assert_service()
RETURNS void LANGUAGE plpgsql STABLE AS $$
BEGIN
  IF NOT public.acb_is_service_role() THEN
    RAISE EXCEPTION 'Reservado ao servidor' USING ERRCODE = '42501';
  END IF;
END;
$$;

-- ── Estado (membros) ─────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.ai_commerce_bulk_status(p_workspace uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_job public.ai_commerce_bulk_jobs%ROWTYPE;
  v_pending integer;
  v_given_up integer;
BEGIN
  IF NOT public.acb_is_service_role() AND NOT (
       p_workspace IN (SELECT public.get_user_workspace_ids()) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'Sem acesso a este workspace' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_job FROM public.ai_commerce_bulk_jobs
   WHERE workspace_id = p_workspace ORDER BY started_at DESC LIMIT 1;

  SELECT count(*) INTO v_pending
    FROM public.products p
    LEFT JOIN public.product_ai_commerce a ON a.product_id = p.id
   WHERE p.workspace_id = p_workspace AND a.ai_last_validation IS NULL;

  SELECT count(*) INTO v_given_up
    FROM public.ai_commerce_bulk_claims c
    LEFT JOIN public.product_ai_commerce a ON a.product_id = c.product_id
   WHERE c.workspace_id = p_workspace AND c.attempts >= 3 AND c.released AND a.ai_last_validation IS NULL;

  RETURN jsonb_build_object(
    'job', CASE WHEN v_job.id IS NULL THEN NULL ELSE to_jsonb(v_job) - 'base_url' END,
    'pending', v_pending,
    'given_up', v_given_up
  );
END;
$$;
REVOKE ALL ON FUNCTION public.ai_commerce_bulk_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ai_commerce_bulk_status(uuid) TO authenticated, service_role;

-- ── Iniciar / parar (gestores) ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.ai_commerce_bulk_start(p_workspace uuid, p_base_url text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT (
       public.is_workspace_manager_or_admin(p_workspace, auth.uid()) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'Só os gestores do workspace podem completar fichas em massa' USING ERRCODE = '42501';
  END IF;

  SELECT id INTO v_id FROM public.ai_commerce_bulk_jobs
   WHERE workspace_id = p_workspace AND status = 'running';
  IF v_id IS NOT NULL THEN
    RETURN v_id;
  END IF;

  -- Nova tarefa: os produtos que falharam antes voltam a ter 3 tentativas. As reservas
  -- ainda em tratamento (de uma tarefa parada há pouco) mantêm-se, para nunca serem
  -- tratadas duas vezes ao mesmo tempo.
  DELETE FROM public.ai_commerce_bulk_claims
   WHERE workspace_id = p_workspace
     AND (released OR claimed_at < now() - interval '15 minutes');

  INSERT INTO public.ai_commerce_bulk_jobs (workspace_id, base_url, started_by)
  VALUES (
    p_workspace,
    CASE WHEN p_base_url ~* '^https://[a-z0-9.-]+/?$' THEN rtrim(p_base_url, '/') ELSE NULL END,
    auth.uid()
  )
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.ai_commerce_bulk_start(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ai_commerce_bulk_start(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.ai_commerce_bulk_stop(p_workspace uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT (
       public.is_workspace_manager_or_admin(p_workspace, auth.uid()) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'Só os gestores do workspace podem parar esta tarefa' USING ERRCODE = '42501';
  END IF;
  UPDATE public.ai_commerce_bulk_jobs
     SET status = 'stopped', finished_at = now(), updated_at = now()
   WHERE workspace_id = p_workspace AND status = 'running';
END;
$$;
REVOKE ALL ON FUNCTION public.ai_commerce_bulk_stop(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ai_commerce_bulk_stop(uuid) TO authenticated;

-- ── Servidor: reservar, registar e concluir ──────────────────────────────────
-- Reserva até p_limit produtos em falta (do mais recente para o mais antigo).
-- Uma reserva com mais de 15 minutos é considerada perdida e pode ser retomada.
CREATE OR REPLACE FUNCTION public.ai_commerce_bulk_claim(p_job uuid, p_limit integer)
RETURNS TABLE (product_id uuid, claim_token uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
  v_ws uuid;
BEGIN
  PERFORM public.acb_assert_service();
  SELECT j.workspace_id INTO v_ws FROM public.ai_commerce_bulk_jobs j WHERE j.id = p_job AND j.status = 'running';
  IF v_ws IS NULL THEN RETURN; END IF;

  RETURN QUERY
  WITH cand AS (
    SELECT p.id
      FROM public.products p
      LEFT JOIN public.product_ai_commerce a ON a.product_id = p.id
      LEFT JOIN public.ai_commerce_bulk_claims c ON c.product_id = p.id
     WHERE p.workspace_id = v_ws
       AND a.ai_last_validation IS NULL
       AND (c.product_id IS NULL OR (c.attempts < 3 AND (c.released OR c.claimed_at < now() - interval '15 minutes')))
     ORDER BY p.id DESC
     LIMIT greatest(1, least(p_limit, 50))
     FOR UPDATE OF p SKIP LOCKED
  ), ins AS (
    INSERT INTO public.ai_commerce_bulk_claims AS c (product_id, workspace_id, claimed_at, attempts, released, claim_token)
    SELECT cand.id, v_ws, now(), 1, false, gen_random_uuid() FROM cand
    ON CONFLICT ON CONSTRAINT ai_commerce_bulk_claims_pkey DO UPDATE
      SET claimed_at = now(), attempts = c.attempts + 1, released = false, claim_token = gen_random_uuid()
    RETURNING c.product_id, c.claim_token
  )
  SELECT ins.product_id, ins.claim_token FROM ins;

  UPDATE public.ai_commerce_bulk_jobs SET last_tick_at = now(), updated_at = now() WHERE id = p_job;
END;
$$;
REVOKE ALL ON FUNCTION public.ai_commerce_bulk_claim(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_commerce_bulk_claim(uuid, integer) TO service_role;

-- p_outcome: 'done' (gravado), 'error' (conta como tentativa falhada),
-- 'retry' (limite de pedidos: liberta sem gastar tentativa).
-- Só a execução dona da reserva (p_token) a pode concluir ou libertar: uma
-- execução antiga nunca apaga a reserva de outra mais recente.
CREATE OR REPLACE FUNCTION public.ai_commerce_bulk_record(p_job uuid, p_product uuid, p_token uuid, p_outcome text, p_error text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.acb_assert_service();
  IF p_outcome = 'done' THEN
    DELETE FROM public.ai_commerce_bulk_claims WHERE product_id = p_product AND claim_token = p_token;
    UPDATE public.ai_commerce_bulk_jobs SET processed = processed + 1, updated_at = now() WHERE id = p_job;
  ELSIF p_outcome = 'retry' THEN
    UPDATE public.ai_commerce_bulk_claims
       SET released = true, attempts = greatest(0, attempts - 1), last_error = left(p_error, 500)
     WHERE product_id = p_product AND claim_token = p_token;
  ELSE
    UPDATE public.ai_commerce_bulk_claims
       SET released = true, last_error = left(p_error, 500)
     WHERE product_id = p_product AND claim_token = p_token;
    UPDATE public.ai_commerce_bulk_jobs
       SET failed = failed + 1, last_error = left(p_error, 500), updated_at = now()
     WHERE id = p_job;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.ai_commerce_bulk_record(uuid, uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_commerce_bulk_record(uuid, uuid, uuid, text, text) TO service_role;

-- Conclui a tarefa quando já não há nada por reservar nem em tratamento.
CREATE OR REPLACE FUNCTION public.ai_commerce_bulk_maybe_finish(p_job uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ws uuid;
BEGIN
  PERFORM public.acb_assert_service();
  SELECT workspace_id INTO v_ws FROM public.ai_commerce_bulk_jobs WHERE id = p_job AND status = 'running';
  IF v_ws IS NULL THEN RETURN false; END IF;

  IF EXISTS (
    SELECT 1
      FROM public.products p
      LEFT JOIN public.product_ai_commerce a ON a.product_id = p.id
      LEFT JOIN public.ai_commerce_bulk_claims c ON c.product_id = p.id
     WHERE p.workspace_id = v_ws
       AND a.ai_last_validation IS NULL
       AND (c.product_id IS NULL OR c.attempts < 3 OR (NOT c.released AND c.claimed_at >= now() - interval '15 minutes'))
  ) THEN
    RETURN false;
  END IF;

  UPDATE public.ai_commerce_bulk_jobs
     SET status = 'done', finished_at = now(), updated_at = now()
   WHERE id = p_job;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.ai_commerce_bulk_maybe_finish(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_commerce_bulk_maybe_finish(uuid) TO service_role;

-- ── Agendador: de minuto a minuto ────────────────────────────────────────────
INSERT INTO public._cron_config (key, value)
VALUES ('ai_commerce_bulk_cron_secret', gen_random_uuid()::text)
ON CONFLICT (key) DO NOTHING;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'ai-commerce-bulk-worker';
    PERFORM cron.schedule(
      'ai-commerce-bulk-worker',
      '* * * * *',
      $cron$
      SELECT net.http_post(
        url := 'https://eumnfkccyvlyoyjchiwe.supabase.co/functions/v1/ai-commerce-bulk-worker',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', (SELECT value FROM public._cron_config WHERE key = 'ai_commerce_bulk_cron_secret')
        ),
        body := jsonb_build_object('action', 'tick'),
        timeout_milliseconds := 5000
      )
      WHERE EXISTS (SELECT 1 FROM public.ai_commerce_bulk_jobs WHERE status = 'running');
      $cron$
    );
  END IF;
END $$;
