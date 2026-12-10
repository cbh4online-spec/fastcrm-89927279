-- 0242 — Quota de IA com reserva atómica (reserve / commit / release)
--
-- Problema (código atual, main 2e6c35e):
--   * _shared/ai-gate.ts lê workspace_plans.calls_used e depois grava calls_used = <valor lido> + 1.
--     Pedidos em paralelo leem o mesmo valor: passam todos o limite e perdem incrementos.
--   * A chamada é contada antes de o modelo responder; se o modelo falhar, a chamada fica gasta
--     e o excedente (heavy/agent) já foi faturado em overage_charges.
--   * O orçamento de tokens (ai_settings.current_month_tokens) só sobe depois da resposta, em
--     fire-and-forget; pedidos em paralelo passam todos a verificação.
--
-- Solução: as edge functions passam a reservar antes de chamar o modelo e a confirmar (commit) ou
-- devolver (release) depois. Cada workspace é serializado com um advisory lock de transação, por
-- isso a verificação e o incremento acontecem como um só passo.
--
-- Comportamento preservado do ai-gate.ts: mesmas tabelas de planos/tiers e preços de excedente.
-- Diferenças: um tier fora do plano (que não seja excedente) é recusado; a chamada só é registada em ai_call_log e o excedente só é cobrado no commit;
-- um release devolve a chamada à quota. Reservas esquecidas expiram (TTL) e são devolvidas.
--
-- Não substitui increment_ai_usage: os tokens reais continuam a ser somados pelo logAIUsage.
-- O commit apenas liberta os tokens reservados (ai_settings.reserved_tokens).
--
-- Idempotente. Só service_role pode executar as funções.

ALTER TABLE public.ai_settings
  ADD COLUMN IF NOT EXISTS reserved_tokens bigint NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.ai_quota_reservations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id    uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  plan_id         uuid,
  tier            text NOT NULL CHECK (tier IN ('micro','light','medium','heavy','agent')),
  edge_function   text NOT NULL,
  user_id         uuid,
  counts_call     boolean NOT NULL DEFAULT false,
  is_overage      boolean NOT NULL DEFAULT false,
  overage_price   numeric(10,4),
  tokens_reserved bigint NOT NULL DEFAULT 0,
  tokens_input    bigint,
  tokens_output   bigint,
  status          text NOT NULL DEFAULT 'reserved'
                  CHECK (status IN ('reserved','committed','released','expired')),
  expires_at      timestamptz NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  settled_at      timestamptz
);

CREATE INDEX IF NOT EXISTS idx_ai_quota_reservations_open
  ON public.ai_quota_reservations (workspace_id, expires_at)
  WHERE status = 'reserved';

ALTER TABLE public.ai_quota_reservations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_quota_reservations FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.ai_quota_reservations TO service_role;

-- Serializa todas as operações de quota de um workspace até ao fim da transação.
CREATE OR REPLACE FUNCTION public._ai_quota_lock(p_workspace_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pg_advisory_xact_lock(hashtextextended('ai_quota:' || p_workspace_id::text, 0));
$$;

-- Fecha uma reserva. Transições: reserved -> committed | released | expired; expired -> committed
-- (a chamada demorou mais do que o TTL mas aconteceu: volta a ser contada).
CREATE OR REPLACE FUNCTION public._ai_quota_settle(
  p_reservation_id uuid,
  p_status         text,
  p_tokens_input   bigint DEFAULT NULL,
  p_tokens_output  bigint DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ws uuid;
  r    public.ai_quota_reservations%ROWTYPE;
BEGIN
  IF p_status NOT IN ('committed','released','expired') THEN
    RAISE EXCEPTION 'ai_quota: estado inválido %', p_status;
  END IF;

  SELECT workspace_id INTO v_ws FROM public.ai_quota_reservations WHERE id = p_reservation_id;
  IF v_ws IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  PERFORM public._ai_quota_lock(v_ws);
  SELECT * INTO r FROM public.ai_quota_reservations WHERE id = p_reservation_id FOR UPDATE;

  IF NOT (r.status = 'reserved' OR (r.status = 'expired' AND p_status = 'committed')) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'already_settled', 'status', r.status);
  END IF;

  IF r.status = 'reserved' THEN
    IF r.tokens_reserved > 0 THEN
      UPDATE public.ai_settings
         SET reserved_tokens = greatest(reserved_tokens - r.tokens_reserved, 0)
       WHERE workspace_id = r.workspace_id;
    END IF;
    IF p_status <> 'committed' AND r.counts_call AND r.plan_id IS NOT NULL THEN
      UPDATE public.workspace_plans
         SET calls_used = greatest(calls_used - 1, 0), updated_at = now()
       WHERE id = r.plan_id;
    END IF;
  ELSIF r.counts_call AND r.plan_id IS NOT NULL THEN
    -- expired -> committed: a expiração já tinha devolvido a chamada.
    UPDATE public.workspace_plans
       SET calls_used = calls_used + 1, updated_at = now()
     WHERE id = r.plan_id;
  END IF;

  IF p_status = 'committed' THEN
    INSERT INTO public.ai_call_log (workspace_id, edge_function, tier, tokens_input, tokens_output,
                                    is_overage, overage_charge, user_id)
    VALUES (r.workspace_id, r.edge_function, r.tier, p_tokens_input, p_tokens_output,
            r.is_overage, r.overage_price, r.user_id);
    IF r.is_overage AND coalesce(r.overage_price, 0) > 0 AND r.plan_id IS NOT NULL THEN
      PERFORM public.upsert_overage_charge(r.workspace_id, r.plan_id, r.tier, r.overage_price);
    END IF;
  END IF;

  UPDATE public.ai_quota_reservations
     SET status        = p_status,
         settled_at    = now(),
         tokens_input  = coalesce(p_tokens_input, tokens_input),
         tokens_output = coalesce(p_tokens_output, tokens_output)
   WHERE id = p_reservation_id;

  RETURN jsonb_build_object('ok', true, 'status', p_status, 'previous_status', r.status);
END;
$$;

-- Devolve as reservas expiradas (de um workspace ou de todos). Devolve quantas fechou.
CREATE OR REPLACE FUNCTION public.ai_quota_expire(p_workspace_id uuid DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_n  integer := 0;
BEGIN
  FOR v_id IN
    SELECT id FROM public.ai_quota_reservations
     WHERE status = 'reserved' AND expires_at <= now()
       AND (p_workspace_id IS NULL OR workspace_id = p_workspace_id)
     ORDER BY expires_at
  LOOP
    IF (public._ai_quota_settle(v_id, 'expired') ->> 'ok')::boolean THEN
      v_n := v_n + 1;
    END IF;
  END LOOP;
  RETURN v_n;
END;
$$;

CREATE OR REPLACE FUNCTION public.ai_quota_reserve(
  p_workspace_id     uuid,
  p_tier             text,
  p_edge_function    text,
  p_user_id          uuid    DEFAULT NULL,
  p_estimated_tokens bigint  DEFAULT 0,
  p_ttl_seconds      integer DEFAULT 600
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan       record;
  v_settings   record;
  v_included   text[];
  v_price      numeric;
  v_is_overage boolean := false;
  v_tokens     bigint  := greatest(coalesce(p_estimated_tokens, 0), 0);
  v_id         uuid;
BEGIN
  IF p_tier NOT IN ('micro','light','medium','heavy','agent') THEN
    RAISE EXCEPTION 'ai_quota: tier inválido %', p_tier;
  END IF;
  IF coalesce(p_ttl_seconds, 0) <= 0 THEN
    RAISE EXCEPTION 'ai_quota: ttl tem de ser positivo';
  END IF;

  PERFORM public._ai_quota_lock(p_workspace_id);
  PERFORM public.ai_quota_expire(p_workspace_id);

  SELECT id, plan, calls_included, calls_used INTO v_plan
    FROM public.workspace_plans
   WHERE workspace_id = p_workspace_id AND status = 'active'
   ORDER BY created_at DESC
   LIMIT 1
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'no_plan');
  END IF;
  IF v_plan.plan = 'free' THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'plan_free');
  END IF;

  v_included := CASE v_plan.plan
    WHEN 'basic'  THEN ARRAY['micro','light','medium']
    WHEN 'growth' THEN ARRAY['micro','light','medium']
    WHEN 'pro'    THEN ARRAY['micro','light','medium','heavy']
    WHEN 'agency' THEN ARRAY['micro','light','medium','heavy']
    ELSE ARRAY[]::text[]
  END;
  v_price := CASE p_tier WHEN 'heavy' THEN 0.05 WHEN 'agent' THEN 0.25 ELSE NULL END;
  v_is_overage := p_tier = 'agent' OR (p_tier = 'heavy' AND v_plan.plan = 'growth');

  -- Decisão (10 dez 2026): um tier que o plano não inclui e que não é excedente é recusado
  -- (o aiGate atual deixava-o passar e contava-o sem limite).
  IF NOT v_is_overage AND NOT (p_tier = ANY (v_included)) THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'tier_not_in_plan', 'plan', v_plan.plan);
  END IF;

  IF NOT v_is_overage AND v_plan.calls_used >= v_plan.calls_included THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'quota_exhausted',
                              'calls_used', v_plan.calls_used, 'calls_included', v_plan.calls_included);
  END IF;

  -- Orçamento de tokens (0 = sem limite). Conta o que já foi gasto e o que está reservado.
  SELECT monthly_token_budget, current_month_tokens, reserved_tokens INTO v_settings
    FROM public.ai_settings
   WHERE workspace_id = p_workspace_id
   FOR UPDATE;

  IF FOUND AND coalesce(v_settings.monthly_token_budget, 0) > 0 AND (
       v_settings.current_month_tokens >= v_settings.monthly_token_budget
    OR v_settings.current_month_tokens + v_settings.reserved_tokens + v_tokens > v_settings.monthly_token_budget
  ) THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'token_budget',
                              'current_month_tokens', v_settings.current_month_tokens,
                              'reserved_tokens', v_settings.reserved_tokens,
                              'monthly_token_budget', v_settings.monthly_token_budget);
  END IF;

  IF NOT FOUND THEN
    v_tokens := 0; -- sem linha em ai_settings não há orçamento a proteger
  ELSIF v_tokens > 0 THEN
    UPDATE public.ai_settings SET reserved_tokens = reserved_tokens + v_tokens
     WHERE workspace_id = p_workspace_id;
  END IF;

  IF NOT v_is_overage THEN
    UPDATE public.workspace_plans
       SET calls_used = calls_used + 1, updated_at = now()
     WHERE id = v_plan.id;
  END IF;

  INSERT INTO public.ai_quota_reservations (workspace_id, plan_id, tier, edge_function, user_id,
                                            counts_call, is_overage, overage_price,
                                            tokens_reserved, expires_at)
  VALUES (p_workspace_id, v_plan.id, p_tier, p_edge_function, p_user_id,
          NOT v_is_overage, v_is_overage, CASE WHEN v_is_overage THEN v_price END,
          v_tokens, now() + make_interval(secs => p_ttl_seconds))
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('allowed', true, 'reservation_id', v_id,
                            'is_overage', v_is_overage,
                            'overage_price', CASE WHEN v_is_overage THEN v_price END);
END;
$$;

CREATE OR REPLACE FUNCTION public.ai_quota_commit(
  p_reservation_id uuid,
  p_tokens_input   bigint DEFAULT NULL,
  p_tokens_output  bigint DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public._ai_quota_settle(p_reservation_id, 'committed', p_tokens_input, p_tokens_output);
$$;

CREATE OR REPLACE FUNCTION public.ai_quota_release(p_reservation_id uuid)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public._ai_quota_settle(p_reservation_id, 'released');
$$;

REVOKE ALL ON FUNCTION public._ai_quota_lock(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._ai_quota_settle(uuid, text, bigint, bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ai_quota_expire(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ai_quota_reserve(uuid, text, text, uuid, bigint, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ai_quota_commit(uuid, bigint, bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ai_quota_release(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public._ai_quota_lock(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public._ai_quota_settle(uuid, text, bigint, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.ai_quota_expire(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.ai_quota_reserve(uuid, text, text, uuid, bigint, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.ai_quota_commit(uuid, bigint, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.ai_quota_release(uuid) TO service_role;
