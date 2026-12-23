-- Controlo único de envios de WhatsApp por instância Z-API (número), partilhado pelos workspaces
-- que usam esse número. Ainda NÃO está ligado a nenhum envio: whatsapp_send_reserve só passa a
-- decidir quando os caminhos de envio a chamarem (passo seguinte).
--
-- Definições (decididas no servidor, nunca pelo cliente):
--   reply        a pessoa escreveu para este número nas últimas 24 horas
--   new          a pessoa nunca escreveu para este número
--   continuation a pessoa nunca escreveu, mas este workspace escreveu-lhe há menos de 60 minutos
--                (segunda mensagem do mesmo contacto: texto + anexo)
--   followup     a pessoa já escreveu, há mais de 24 horas
--   group        envio para um grupo

-- 1. Chave de telefone: só dígitos, com 351 nos números portugueses sem indicativo.
CREATE OR REPLACE FUNCTION public.wa_phone_key(p_phone text)
RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public'
AS $function$
DECLARE d text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
BEGIN
  IF left(d, 2) = '00' THEN d := substr(d, 3); END IF;
  IF length(d) = 9 AND left(d, 1) IN ('2', '3', '9') THEN d := '351' || d; END IF;
  IF length(d) < 7 OR length(d) > 15 THEN RETURN NULL; END IF;
  RETURN d;
END;
$function$;

-- 2. Política de envio por instância
CREATE TABLE public.whatsapp_instance_send_policy (
  instance_key text PRIMARY KEY,
  new_daily_limit integer NOT NULL DEFAULT 10 CHECK (new_daily_limit BETWEEN 0 AND 200),
  new_min_gap_seconds integer NOT NULL DEFAULT 300 CHECK (new_min_gap_seconds BETWEEN 60 AND 3600),
  cold_gap_days integer NOT NULL DEFAULT 7 CHECK (cold_gap_days BETWEEN 0 AND 90),
  followup_daily_limit integer NOT NULL DEFAULT 20 CHECK (followup_daily_limit BETWEEN 0 AND 500),
  timezone text NOT NULL DEFAULT 'Europe/Lisbon',
  paused_until timestamptz,
  pause_blocks_replies boolean NOT NULL DEFAULT false,
  pause_reason text CHECK (pause_reason IS NULL OR length(pause_reason) <= 500),
  paused_by uuid,
  paused_at timestamptz,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.whatsapp_instance_send_policy TO authenticated;
GRANT ALL ON public.whatsapp_instance_send_policy TO service_role;
ALTER TABLE public.whatsapp_instance_send_policy ENABLE ROW LEVEL SECURITY;

-- 3. Registo de envios por instância (sem o texto da mensagem)
CREATE TABLE public.whatsapp_instance_send_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_key text NOT NULL,
  workspace_id uuid NOT NULL,
  phone_key text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('new', 'continuation', 'followup', 'reply', 'group')),
  origin text NOT NULL CHECK (length(origin) BETWEEN 1 AND 60),
  result text NOT NULL DEFAULT 'reserved' CHECK (result IN ('reserved', 'sent', 'failed', 'released')),
  error_code text CHECK (error_code IS NULL OR length(error_code) <= 120),
  reserved_at timestamptz NOT NULL DEFAULT now(),
  settled_at timestamptz
);
CREATE INDEX whatsapp_instance_send_log_instance_time_idx ON public.whatsapp_instance_send_log (instance_key, reserved_at);
CREATE INDEX whatsapp_instance_send_log_instance_phone_idx ON public.whatsapp_instance_send_log (instance_key, phone_key, reserved_at);
CREATE INDEX whatsapp_instance_send_log_workspace_time_idx ON public.whatsapp_instance_send_log (workspace_id, reserved_at);
GRANT SELECT ON public.whatsapp_instance_send_log TO authenticated;
GRANT ALL ON public.whatsapp_instance_send_log TO service_role;
ALTER TABLE public.whatsapp_instance_send_log ENABLE ROW LEVEL SECURITY;

-- 4. Instâncias a que o utilizador tem acesso (sem expor tokens)
CREATE OR REPLACE FUNCTION public.whatsapp_instance_key_for(p_workspace_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT btrim(c.instance_id) FROM public.whatsapp_zapi_connections c
   WHERE c.workspace_id = p_workspace_id AND nullif(btrim(c.instance_id), '') IS NOT NULL
   ORDER BY c.created_at DESC LIMIT 1
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_instance_key_for(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whatsapp_instance_key_for(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.whatsapp_my_instance_keys()
RETURNS SETOF text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT DISTINCT btrim(c.instance_id) FROM public.whatsapp_zapi_connections c
   WHERE c.workspace_id IN (SELECT public.get_user_workspace_ids())
     AND nullif(btrim(c.instance_id), '') IS NOT NULL
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_my_instance_keys() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.whatsapp_my_instance_keys() TO authenticated, service_role;

-- 5. RLS: membros leem a política do seu número e o registo do seu workspace; ninguém escreve
--    pelo cliente (alterações só pelas funções abaixo, registo só pelo servidor).
CREATE POLICY "Members read the send policy of their number" ON public.whatsapp_instance_send_policy
  FOR SELECT TO authenticated
  USING (instance_key IN (SELECT public.whatsapp_my_instance_keys()) OR (SELECT public.is_super_admin(auth.uid())));

CREATE POLICY "Members read the send log of their workspace" ON public.whatsapp_instance_send_log
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));

-- 6. Política da instância, criada com os valores iniciais na primeira utilização
CREATE OR REPLACE FUNCTION public._whatsapp_send_policy_ensure(p_instance_key text)
RETURNS public.whatsapp_instance_send_policy
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v public.whatsapp_instance_send_policy;
BEGIN
  INSERT INTO public.whatsapp_instance_send_policy (instance_key) VALUES (p_instance_key)
    ON CONFLICT (instance_key) DO NOTHING;
  SELECT * INTO v FROM public.whatsapp_instance_send_policy WHERE instance_key = p_instance_key;
  RETURN v;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public._whatsapp_send_policy_ensure(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._whatsapp_send_policy_ensure(text) TO service_role;

-- 7. Reserva atómica por instância. Só o servidor a pode chamar.
CREATE OR REPLACE FUNCTION public.whatsapp_send_reserve(
  p_workspace_id uuid, p_phone text, p_origin text, p_is_group boolean DEFAULT false
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_key text;
  v_pol public.whatsapp_instance_send_policy;
  v_ws uuid[];
  v_phone text;
  v_origin text := left(coalesce(nullif(btrim(p_origin), ''), 'unknown'), 60);
  v_kind text;
  v_last_in timestamptz;
  v_last_out timestamptz;
  v_last_out_ws timestamptz;
  v_day_start timestamptz;
  v_used integer;
  v_limit integer;
  v_last_new timestamptz;
  v_id uuid;
BEGIN
  v_key := public.whatsapp_instance_key_for(p_workspace_id);
  IF v_key IS NULL THEN RETURN jsonb_build_object('state', 'not_applicable'); END IF;

  -- Uma reserva de cada vez por número, seja qual for o workspace.
  PERFORM pg_advisory_xact_lock(hashtextextended('wa_send:' || v_key, 0));
  v_pol := public._whatsapp_send_policy_ensure(v_key);

  SELECT array_agg(DISTINCT c.workspace_id) INTO v_ws FROM public.whatsapp_zapi_connections c
   WHERE btrim(c.instance_id) = v_key;

  IF p_is_group THEN
    v_phone := left(btrim(coalesce(p_phone, '')), 80);
    IF v_phone = '' THEN RETURN jsonb_build_object('state', 'invalid_target'); END IF;
    v_kind := 'group';
  ELSE
    v_phone := public.wa_phone_key(p_phone);
    IF v_phone IS NULL THEN RETURN jsonb_build_object('state', 'invalid_target'); END IF;

    -- Quem se opôs neste número não recebe nada, nem respostas.
    IF EXISTS (SELECT 1 FROM public.whatsapp_optouts o
                WHERE o.workspace_id = ANY (v_ws) AND public.wa_phone_key(o.phone) = v_phone) THEN
      RETURN jsonb_build_object('state', 'opted_out');
    END IF;

    SELECT max(m.created_at) FILTER (WHERE m.direction = 'inbound'),
           max(m.created_at) FILTER (WHERE m.direction = 'outbound'),
           max(m.created_at) FILTER (WHERE m.direction = 'outbound' AND c.workspace_id = p_workspace_id)
      INTO v_last_in, v_last_out, v_last_out_ws
      FROM public.conversations c
      JOIN public.messages m ON m.conversation_id = c.id
     WHERE c.workspace_id = ANY (v_ws) AND c.channel = 'whatsapp'
       AND public.wa_phone_key(coalesce(nullif(c.channel_metadata->>'phone', ''), c.external_thread_id)) = v_phone;

    SELECT greatest(v_last_out, max(l.reserved_at)),
           greatest(v_last_out_ws, max(l.reserved_at) FILTER (WHERE l.workspace_id = p_workspace_id))
      INTO v_last_out, v_last_out_ws
      FROM public.whatsapp_instance_send_log l
     WHERE l.instance_key = v_key AND l.phone_key = v_phone AND l.result IN ('reserved', 'sent');

    IF v_last_in > now() - interval '24 hours' THEN v_kind := 'reply';
    ELSIF v_last_in IS NOT NULL THEN v_kind := 'followup';
    ELSIF v_last_out_ws > now() - interval '60 minutes' THEN v_kind := 'continuation';
    ELSE v_kind := 'new';
    END IF;
  END IF;

  IF v_pol.paused_until IS NOT NULL AND v_pol.paused_until > now()
     AND (v_kind <> 'reply' OR v_pol.pause_blocks_replies) THEN
    RETURN jsonb_build_object('state', 'paused', 'kind', v_kind, 'reason', v_pol.pause_reason,
      'retry_at', CASE WHEN v_pol.paused_until = 'infinity' THEN NULL ELSE v_pol.paused_until END);
  END IF;

  v_day_start := date_trunc('day', now() AT TIME ZONE v_pol.timezone) AT TIME ZONE v_pol.timezone;

  IF v_kind = 'new' THEN
    IF v_last_out IS NOT NULL AND v_last_out > now() - make_interval(days => v_pol.cold_gap_days) THEN
      RETURN jsonb_build_object('state', 'recent_contact', 'kind', v_kind,
        'retry_at', v_last_out + make_interval(days => v_pol.cold_gap_days));
    END IF;
    v_limit := v_pol.new_daily_limit;
    SELECT count(*), max(l.reserved_at) INTO v_used, v_last_new FROM public.whatsapp_instance_send_log l
     WHERE l.instance_key = v_key AND l.kind = 'new' AND l.result IN ('reserved', 'sent') AND l.reserved_at >= v_day_start;
    IF v_used >= v_limit THEN
      RETURN jsonb_build_object('state', 'daily_limit', 'kind', v_kind, 'used', v_used, 'limit', v_limit,
        'retry_at', v_day_start + interval '1 day');
    END IF;
    IF v_last_new IS NOT NULL AND v_last_new > now() - make_interval(secs => v_pol.new_min_gap_seconds) THEN
      RETURN jsonb_build_object('state', 'wait', 'kind', v_kind, 'used', v_used, 'limit', v_limit,
        'retry_at', v_last_new + make_interval(secs => v_pol.new_min_gap_seconds));
    END IF;
  ELSIF v_kind IN ('followup', 'continuation', 'group') THEN
    v_limit := v_pol.followup_daily_limit;
    SELECT count(*) INTO v_used FROM public.whatsapp_instance_send_log l
     WHERE l.instance_key = v_key AND l.kind IN ('followup', 'continuation', 'group')
       AND l.result IN ('reserved', 'sent') AND l.reserved_at >= v_day_start;
    IF v_used >= v_limit THEN
      RETURN jsonb_build_object('state', 'daily_limit', 'kind', v_kind, 'used', v_used, 'limit', v_limit,
        'retry_at', v_day_start + interval '1 day');
    END IF;
  END IF;

  INSERT INTO public.whatsapp_instance_send_log (instance_key, workspace_id, phone_key, kind, origin)
  VALUES (v_key, p_workspace_id, v_phone, v_kind, v_origin) RETURNING id INTO v_id;

  RETURN jsonb_build_object('state', 'allowed', 'kind', v_kind, 'reservation_id', v_id,
    'used', CASE WHEN v_kind = 'reply' THEN NULL ELSE v_used + 1 END, 'limit', v_limit);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_send_reserve(uuid, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whatsapp_send_reserve(uuid, text, text, boolean) TO service_role;

-- 8. Resultado de uma reserva. Uma reserva falhada ou libertada deixa de contar para os limites.
CREATE OR REPLACE FUNCTION public.whatsapp_send_settle(p_reservation_id uuid, p_result text, p_error_code text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_done boolean;
BEGIN
  IF p_result NOT IN ('sent', 'failed', 'released') THEN
    RAISE EXCEPTION 'Resultado inválido' USING ERRCODE = '22023';
  END IF;
  UPDATE public.whatsapp_instance_send_log
     SET result = p_result, error_code = left(p_error_code, 120), settled_at = now()
   WHERE id = p_reservation_id AND result = 'reserved';
  v_done := FOUND;
  RETURN v_done;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_send_settle(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whatsapp_send_settle(uuid, text, text) TO service_role;

-- 9. Estado para os membros: limites e totais do número, sem dados de outros workspaces.
CREATE OR REPLACE FUNCTION public.whatsapp_send_status(p_workspace_id uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  v_key text;
  v_pol public.whatsapp_instance_send_policy;
  v_day_start timestamptz;
  v_new integer; v_new_ws integer; v_follow integer; v_follow_ws integer;
  v_last_new timestamptz;
  v_shared boolean;
  v_paused boolean;
BEGIN
  IF uid IS NULL OR NOT (public.is_workspace_member(uid, p_workspace_id) OR public.is_super_admin(uid)) THEN
    RAISE EXCEPTION 'Workspace access denied' USING ERRCODE = '42501';
  END IF;
  v_key := public.whatsapp_instance_key_for(p_workspace_id);
  IF v_key IS NULL THEN RETURN jsonb_build_object('state', 'not_applicable'); END IF;

  SELECT * INTO v_pol FROM public.whatsapp_instance_send_policy WHERE instance_key = v_key;
  IF NOT FOUND THEN
    v_pol.new_daily_limit := 10; v_pol.new_min_gap_seconds := 300; v_pol.cold_gap_days := 7;
    v_pol.followup_daily_limit := 20; v_pol.timezone := 'Europe/Lisbon'; v_pol.pause_blocks_replies := false;
  END IF;
  v_day_start := date_trunc('day', now() AT TIME ZONE v_pol.timezone) AT TIME ZONE v_pol.timezone;

  SELECT count(*) FILTER (WHERE l.kind = 'new'),
         count(*) FILTER (WHERE l.kind = 'new' AND l.workspace_id = p_workspace_id),
         count(*) FILTER (WHERE l.kind IN ('followup', 'continuation', 'group')),
         count(*) FILTER (WHERE l.kind IN ('followup', 'continuation', 'group') AND l.workspace_id = p_workspace_id),
         max(l.reserved_at) FILTER (WHERE l.kind = 'new')
    INTO v_new, v_new_ws, v_follow, v_follow_ws, v_last_new
    FROM public.whatsapp_instance_send_log l
   WHERE l.instance_key = v_key AND l.result IN ('reserved', 'sent') AND l.reserved_at >= v_day_start;

  SELECT count(DISTINCT c.workspace_id) > 1 INTO v_shared
    FROM public.whatsapp_zapi_connections c WHERE btrim(c.instance_id) = v_key;
  v_paused := v_pol.paused_until IS NOT NULL AND v_pol.paused_until > now();

  RETURN jsonb_build_object(
    'state', 'ok', 'shared_number', v_shared,
    'new_daily_limit', v_pol.new_daily_limit, 'new_min_gap_seconds', v_pol.new_min_gap_seconds,
    'cold_gap_days', v_pol.cold_gap_days, 'followup_daily_limit', v_pol.followup_daily_limit,
    'new_used_today', v_new, 'new_used_today_workspace', v_new_ws,
    'followup_used_today', v_follow, 'followup_used_today_workspace', v_follow_ws,
    'next_new_at', CASE
      WHEN v_new >= v_pol.new_daily_limit THEN v_day_start + interval '1 day'
      WHEN v_last_new IS NOT NULL AND v_last_new > now() - make_interval(secs => v_pol.new_min_gap_seconds)
        THEN v_last_new + make_interval(secs => v_pol.new_min_gap_seconds)
      ELSE NULL END,
    'paused', v_paused,
    'paused_until', CASE WHEN v_paused AND v_pol.paused_until <> 'infinity' THEN v_pol.paused_until ELSE NULL END,
    'paused_indefinitely', v_paused AND v_pol.paused_until = 'infinity',
    'pause_blocks_replies', v_paused AND v_pol.pause_blocks_replies,
    'pause_reason', CASE WHEN v_paused THEN v_pol.pause_reason ELSE NULL END,
    'can_manage', public.is_workspace_admin(uid, p_workspace_id) OR public.is_super_admin(uid));
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_send_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.whatsapp_send_status(uuid) TO authenticated, service_role;

-- 10. Alterar limites: só administradores do workspace (dono ou administrador), com registo.
CREATE OR REPLACE FUNCTION public.whatsapp_send_policy_update(
  p_workspace_id uuid, p_new_daily_limit integer DEFAULT NULL, p_new_min_gap_seconds integer DEFAULT NULL,
  p_cold_gap_days integer DEFAULT NULL, p_followup_daily_limit integer DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  v_key text;
  v_old public.whatsapp_instance_send_policy;
  v_new public.whatsapp_instance_send_policy;
BEGIN
  IF uid IS NULL OR NOT (public.is_workspace_admin(uid, p_workspace_id) OR public.is_super_admin(uid)) THEN
    RAISE EXCEPTION 'Só administradores podem alterar os limites de envio' USING ERRCODE = '42501';
  END IF;
  v_key := public.whatsapp_instance_key_for(p_workspace_id);
  IF v_key IS NULL THEN RAISE EXCEPTION 'Este workspace não tem um número Z-API' USING ERRCODE = '22023'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('wa_send:' || v_key, 0));
  v_old := public._whatsapp_send_policy_ensure(v_key);

  UPDATE public.whatsapp_instance_send_policy SET
    new_daily_limit = coalesce(p_new_daily_limit, new_daily_limit),
    new_min_gap_seconds = coalesce(p_new_min_gap_seconds, new_min_gap_seconds),
    cold_gap_days = coalesce(p_cold_gap_days, cold_gap_days),
    followup_daily_limit = coalesce(p_followup_daily_limit, followup_daily_limit),
    updated_by = uid, updated_at = now()
  WHERE instance_key = v_key RETURNING * INTO v_new;

  INSERT INTO public.activity_logs (workspace_id, user_id, table_name, action, old_data, new_data, module)
  VALUES (p_workspace_id, uid, 'whatsapp_instance_send_policy', 'send_limits_update',
    jsonb_build_object('new_daily_limit', v_old.new_daily_limit, 'new_min_gap_seconds', v_old.new_min_gap_seconds,
      'cold_gap_days', v_old.cold_gap_days, 'followup_daily_limit', v_old.followup_daily_limit),
    jsonb_build_object('new_daily_limit', v_new.new_daily_limit, 'new_min_gap_seconds', v_new.new_min_gap_seconds,
      'cold_gap_days', v_new.cold_gap_days, 'followup_daily_limit', v_new.followup_daily_limit),
    'whatsapp');
  RETURN public.whatsapp_send_status(p_workspace_id);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_send_policy_update(uuid, integer, integer, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.whatsapp_send_policy_update(uuid, integer, integer, integer, integer) TO authenticated, service_role;

-- 11. Pausar e retomar: só administradores. p_until NULL retoma; 'infinity' pausa até retomar.
CREATE OR REPLACE FUNCTION public.whatsapp_send_pause(
  p_workspace_id uuid, p_until timestamptz, p_reason text DEFAULT NULL, p_block_replies boolean DEFAULT false
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  v_key text;
  v_old public.whatsapp_instance_send_policy;
  v_reason text := nullif(left(btrim(coalesce(p_reason, '')), 500), '');
BEGIN
  IF uid IS NULL OR NOT (public.is_workspace_admin(uid, p_workspace_id) OR public.is_super_admin(uid)) THEN
    RAISE EXCEPTION 'Só administradores podem pausar ou retomar os envios' USING ERRCODE = '42501';
  END IF;
  IF p_until IS NOT NULL AND p_until <= now() THEN
    RAISE EXCEPTION 'A pausa tem de terminar no futuro' USING ERRCODE = '22023';
  END IF;
  v_key := public.whatsapp_instance_key_for(p_workspace_id);
  IF v_key IS NULL THEN RAISE EXCEPTION 'Este workspace não tem um número Z-API' USING ERRCODE = '22023'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('wa_send:' || v_key, 0));
  v_old := public._whatsapp_send_policy_ensure(v_key);

  UPDATE public.whatsapp_instance_send_policy SET
    paused_until = p_until,
    pause_blocks_replies = CASE WHEN p_until IS NULL THEN false ELSE coalesce(p_block_replies, false) END,
    pause_reason = CASE WHEN p_until IS NULL THEN NULL ELSE v_reason END,
    paused_by = CASE WHEN p_until IS NULL THEN NULL ELSE uid END,
    paused_at = CASE WHEN p_until IS NULL THEN NULL ELSE now() END,
    updated_by = uid, updated_at = now()
  WHERE instance_key = v_key;

  INSERT INTO public.activity_logs (workspace_id, user_id, table_name, action, old_data, new_data, module)
  VALUES (p_workspace_id, uid, 'whatsapp_instance_send_policy',
    CASE WHEN p_until IS NULL THEN 'send_resume' ELSE 'send_pause' END,
    jsonb_build_object('paused_until', v_old.paused_until, 'pause_blocks_replies', v_old.pause_blocks_replies, 'pause_reason', v_old.pause_reason),
    jsonb_build_object('paused_until', p_until, 'pause_blocks_replies', coalesce(p_block_replies, false), 'pause_reason', v_reason),
    'whatsapp');
  RETURN public.whatsapp_send_status(p_workspace_id);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_send_pause(uuid, timestamptz, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.whatsapp_send_pause(uuid, timestamptz, text, boolean) TO authenticated, service_role;

-- REVERSÃO (correr à mão para desfazer; apaga a política e o registo de envios):
-- DROP FUNCTION IF EXISTS public.whatsapp_send_pause(uuid, timestamptz, text, boolean);
-- DROP FUNCTION IF EXISTS public.whatsapp_send_policy_update(uuid, integer, integer, integer, integer);
-- DROP FUNCTION IF EXISTS public.whatsapp_send_status(uuid);
-- DROP FUNCTION IF EXISTS public.whatsapp_send_settle(uuid, text, text);
-- DROP FUNCTION IF EXISTS public.whatsapp_send_reserve(uuid, text, text, boolean);
-- DROP FUNCTION IF EXISTS public._whatsapp_send_policy_ensure(text);
-- DROP TABLE IF EXISTS public.whatsapp_instance_send_log;
-- DROP TABLE IF EXISTS public.whatsapp_instance_send_policy;
-- DROP FUNCTION IF EXISTS public.whatsapp_my_instance_keys();
-- DROP FUNCTION IF EXISTS public.whatsapp_instance_key_for(uuid);
-- DROP FUNCTION IF EXISTS public.wa_phone_key(text);
