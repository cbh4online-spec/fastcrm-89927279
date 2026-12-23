-- Módulos pagos: 7 dias de teste e depois pagamento.
--
-- 1. module_requires_payment(): diz se um módulo é pago para o plano atual do workspace.
-- 2. Guarda em workspace_modules: um pedido do browser (owner/admin) não pode pôr
--    um módulo pago como 'active' sem pagamento, nem repetir ou prolongar o teste.
--    O backend (service_role), o pg_cron e os super admins não são bloqueados.
-- 3. start_module_trial(): 7 dias, um só teste por módulo, só para membros.
-- 4. module_trials_expire(): no fim do teste o módulo passa a 'expired' (pg_cron, de hora a hora).
-- 5. Ativações pagas que nunca foram pagas passam a teste de 7 dias a contar de hoje
--    (exceto workspaces cujo dono é super admin).
-- 6. Catálogo: os módulos pagos mostram «7 dias grátis».

-- ─── 1. Módulo pago para este workspace? ─────────────────────────────────────

CREATE OR REPLACE FUNCTION public.module_plan_level(p_workspace uuid)
RETURNS int
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((
    SELECT CASE lower(ws.plan::text)
             WHEN 'basic' THEN 1 WHEN 'growth' THEN 1
             WHEN 'pro' THEN 2 WHEN 'agency' THEN 2 WHEN 'scale' THEN 2
             ELSE 0 END
      FROM public.workspace_subscriptions ws
     WHERE ws.workspace_id = p_workspace
       AND ws.status IN ('active', 'trialing')
       AND (ws.current_period_end IS NULL OR ws.current_period_end > now())
     LIMIT 1
  ), 0);
$$;

CREATE OR REPLACE FUNCTION public.module_requires_payment(p_module uuid, p_workspace uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  m record;
  v_levels jsonb;
  v_idx int;
BEGIN
  SELECT pricing_model, pricing, price_eur, one_time_price_eur, stripe_price_id, stripe_one_time_price_id
    INTO m
    FROM public.marketplace_modules WHERE id = p_module;
  IF NOT FOUND THEN RETURN false; END IF;
  IF COALESCE(m.pricing_model, '') IN ('free', 'included', 'template') THEN RETURN false; END IF;

  v_levels := m.pricing -> 'by_plan_level';
  IF jsonb_typeof(v_levels) = 'array' AND jsonb_array_length(v_levels) > 0 THEN
    v_idx := LEAST(public.module_plan_level(p_workspace), jsonb_array_length(v_levels) - 1);
    RETURN COALESCE((v_levels ->> v_idx)::numeric, 0) > 0;
  END IF;

  RETURN COALESCE(m.price_eur, 0) > 0
      OR COALESCE(m.one_time_price_eur, 0) > 0
      OR m.stripe_price_id IS NOT NULL
      OR m.stripe_one_time_price_id IS NOT NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.module_plan_level(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.module_requires_payment(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.module_plan_level(uuid), public.module_requires_payment(uuid, uuid) TO authenticated, service_role;

-- ─── 2. Guarda ───────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.workspace_modules_payment_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text := COALESCE(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '');
  v_paid_evidence boolean;
BEGIN
  -- Backend, pg_cron, migrações e super admins: sem restrições
  IF v_role IN ('', 'service_role') OR public.is_super_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  -- Alterações que não mexem no estado (ex.: value_generated) passam
  IF TG_OP = 'UPDATE'
     AND NEW.status IS NOT DISTINCT FROM OLD.status
     AND NEW.trial_ends_at IS NOT DISTINCT FROM OLD.trial_ends_at
     AND NEW.trial_started_at IS NOT DISTINCT FROM OLD.trial_started_at
     AND NEW.stripe_sub_id IS NOT DISTINCT FROM OLD.stripe_sub_id
     AND NEW.pricing_model IS NOT DISTINCT FROM OLD.pricing_model THEN
    RETURN NEW;
  END IF;

  IF NOT public.module_requires_payment(NEW.module_id, NEW.workspace_id) THEN
    RETURN NEW;
  END IF;

  IF NEW.status = 'active' THEN
    v_paid_evidence := TG_OP = 'UPDATE'
      AND OLD.status = 'active'
      AND (OLD.stripe_sub_id IS NOT NULL OR OLD.pricing_model = 'one_time');
    IF NOT v_paid_evidence THEN
      RAISE EXCEPTION 'Este módulo é pago: inicie o teste ou conclua o pagamento.'
        USING ERRCODE = 'P0001', HINT = 'payment_required';
    END IF;
  ELSIF NEW.status IN ('trial', 'trialing') THEN
    IF TG_OP = 'UPDATE' AND OLD.trial_started_at IS NOT NULL
       AND (OLD.status NOT IN ('trial', 'trialing')
            OR NEW.trial_ends_at IS DISTINCT FROM OLD.trial_ends_at
            OR NEW.trial_started_at IS DISTINCT FROM OLD.trial_started_at) THEN
      RAISE EXCEPTION 'O teste deste módulo já foi usado.'
        USING ERRCODE = 'P0001', HINT = 'trial_used';
    END IF;
    NEW.trial_started_at := COALESCE(NEW.trial_started_at, now());
    IF NEW.trial_ends_at IS NULL OR NEW.trial_ends_at > NEW.trial_started_at + interval '7 days' THEN
      NEW.trial_ends_at := NEW.trial_started_at + interval '7 days';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS workspace_modules_payment_guard ON public.workspace_modules;
CREATE TRIGGER workspace_modules_payment_guard
  BEFORE INSERT OR UPDATE ON public.workspace_modules
  FOR EACH ROW EXECUTE FUNCTION public.workspace_modules_payment_guard();

-- ─── 3. Iniciar teste (RPC usada pela app) ───────────────────────────────────

CREATE OR REPLACE FUNCTION public.start_module_trial(
  p_workspace_id uuid,
  p_module_id uuid,
  p_user_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_module record;
  v_existing record;
  v_ends timestamptz := now() + interval '7 days';
BEGIN
  IF NOT public.is_super_admin(auth.uid()) AND NOT EXISTS (
    SELECT 1 FROM public.workspace_members
     WHERE workspace_id = p_workspace_id AND user_id = auth.uid()
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'not_a_member');
  END IF;

  SELECT * INTO v_module FROM public.marketplace_modules WHERE id = p_module_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'module_not_found');
  END IF;

  SELECT * INTO v_existing FROM public.workspace_modules
   WHERE workspace_id = p_workspace_id AND module_id = p_module_id;

  IF FOUND AND v_existing.status IN ('active', 'trial') THEN
    RETURN jsonb_build_object('success', true, 'already_active', true, 'status', v_existing.status);
  END IF;
  IF FOUND AND v_existing.trial_started_at IS NOT NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'trial_used', 'requires_payment', true);
  END IF;

  INSERT INTO public.workspace_modules (
    workspace_id, module_id, status, subscribed_at, subscribed_by,
    trial_ends_at, trial_started_at, trial_uses_consumed, current_period_start
  ) VALUES (
    p_workspace_id, p_module_id, 'trial', now(), COALESCE(p_user_id, auth.uid()),
    v_ends, now(), 0, now()
  )
  ON CONFLICT (workspace_id, module_id) DO UPDATE SET
    status = 'trial',
    trial_ends_at = v_ends,
    trial_started_at = now(),
    trial_uses_consumed = 0,
    current_period_start = now();

  INSERT INTO public.module_trial_logs (
    workspace_id, module_id, user_id, action_type, uses_before, uses_after, metadata
  ) VALUES (
    p_workspace_id, p_module_id, COALESCE(p_user_id, auth.uid()),
    'trial_started', 0, 0,
    jsonb_build_object('trial_ends_at', v_ends, 'trial_days', 7)
  );

  RETURN jsonb_build_object(
    'success', true,
    'trial_ends_at', v_ends,
    'trial_days', 7,
    'trial_uses_limit', v_module.trial_uses_limit
  );
END;
$$;

REVOKE ALL ON FUNCTION public.start_module_trial(uuid, uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_module_trial(uuid, uuid, uuid) TO authenticated;

-- ─── 4. Fim do teste ─────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.module_trials_expire()
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count int;
BEGIN
  CREATE TEMP TABLE IF NOT EXISTS pg_temp.mte_expired (workspace_id uuid, module_id uuid) ON COMMIT DROP;
  TRUNCATE pg_temp.mte_expired;

  WITH e AS (
    UPDATE public.workspace_modules
       SET status = 'expired', updated_at = now()
     WHERE status IN ('trial', 'trialing')
       AND trial_ends_at IS NOT NULL
       AND trial_ends_at < now()
       AND stripe_sub_id IS NULL
    RETURNING workspace_id, module_id
  )
  INSERT INTO pg_temp.mte_expired SELECT * FROM e;
  GET DIAGNOSTICS v_count = ROW_COUNT;

  -- Desliga as funcionalidades do módulo, se nenhum outro módulo ativo as fornecer
  UPDATE public.workspace_feature_flags f
     SET enabled = false
    FROM pg_temp.mte_expired x
    JOIN public.marketplace_modules mm ON mm.id = x.module_id
   WHERE f.workspace_id = x.workspace_id
     AND jsonb_typeof(mm.manifest_json -> 'feature_flags') = 'array'
     AND f.flag_key IN (SELECT jsonb_array_elements_text(mm.manifest_json -> 'feature_flags'))
     AND NOT EXISTS (
       SELECT 1
         FROM public.workspace_modules wm2
         JOIN public.marketplace_modules mm2 ON mm2.id = wm2.module_id
        WHERE wm2.workspace_id = x.workspace_id
          AND wm2.module_id <> x.module_id
          AND wm2.status IN ('active', 'trial', 'trialing')
          AND jsonb_typeof(mm2.manifest_json -> 'feature_flags') = 'array'
          AND mm2.manifest_json -> 'feature_flags' ? f.flag_key
     );

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.module_trials_expire() FROM PUBLIC, anon, authenticated;

-- Adaptação autorizada: list_http_schedules confirmou que module-trials-expire não existe; não é necessário remover um agendamento anterior.
SELECT cron.schedule('module-trials-expire', '7 * * * *', $$SELECT public.module_trials_expire()$$);

-- ─── 5. Ativações pagas que nunca foram pagas → 7 dias de teste a partir de hoje ─

UPDATE public.workspace_modules wm
   SET status = 'trial',
       trial_started_at = now(),
       trial_ends_at = now() + interval '7 days',
       updated_at = now()
 WHERE wm.status = 'active'
   AND wm.stripe_sub_id IS NULL
   AND COALESCE(wm.pricing_model, '') NOT IN ('one_time', 'included')
   AND public.module_requires_payment(wm.module_id, wm.workspace_id)
   AND NOT EXISTS (
     SELECT 1 FROM public.workspaces w
      WHERE w.id = wm.workspace_id AND public.is_super_admin(w.owner_id)
   );

-- Testes antigos sem fim ou com mais de 7 dias pela frente (o antigo padrão era 365 dias)
UPDATE public.workspace_modules
   SET trial_ends_at = LEAST(trial_ends_at, now() + interval '7 days'),
       trial_started_at = COALESCE(trial_started_at, now())
 WHERE status IN ('trial', 'trialing')
   AND stripe_sub_id IS NULL
   AND (trial_ends_at IS NULL OR trial_ends_at > now() + interval '7 days');
UPDATE public.workspace_modules
   SET trial_ends_at = now() + interval '7 days'
 WHERE status IN ('trial', 'trialing') AND trial_ends_at IS NULL;

-- ─── 6. Catálogo: 7 dias grátis nos módulos pagos ────────────────────────────

UPDATE public.marketplace_modules mm
   SET pricing = COALESCE(mm.pricing, '{}'::jsonb) || jsonb_build_object('trial_days', 7),
       trial_time_limit_days = 7
 WHERE COALESCE(mm.pricing_model, '') NOT IN ('free', 'included', 'template')
   AND (
     COALESCE(mm.price_eur, 0) > 0
     OR COALESCE(mm.one_time_price_eur, 0) > 0
     OR mm.stripe_price_id IS NOT NULL
     OR mm.stripe_one_time_price_id IS NOT NULL
     OR EXISTS (
       SELECT 1 FROM jsonb_array_elements_text(
         CASE WHEN jsonb_typeof(mm.pricing -> 'by_plan_level') = 'array' THEN mm.pricing -> 'by_plan_level' ELSE '[]'::jsonb END
       ) v WHERE v::numeric > 0
     )
   );