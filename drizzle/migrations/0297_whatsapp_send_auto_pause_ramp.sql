-- Controlo de envios por número, prompt 4: pausa automática e subida gradual depois de uma restrição.
--
-- Pausa automática (conversas novas e seguimentos; as respostas continuam), com aviso aos administradores
-- e motivo guardado, quando acontece um destes:
--   auto_provider     a Z-API recusou um envio com indicação de restrição ou bloqueio
--   auto_no_delivery  3 conversas novas seguidas sem confirmação de entrega ao fim de 30 minutos
--   auto_optouts      pedidos para parar acima de 3% das conversas novas em 7 dias, com pelo menos 20 enviadas
-- Os dois últimos são avaliados na reserva seguinte (antes de qualquer envio), só com envios feitos depois
-- da última retoma, para que retomar não volte a pausar pelos mesmos sinais.
--
-- Subida gradual: ao retomar depois de uma restrição (botão «O número foi restringido» ou pausa automática)
-- o limite em vigor passa a 10 conversas novas por dia; sobe 5 por semana, só com taxa de resposta de pelo
-- menos 20% nos últimos 7 dias e por confirmação de um administrador (whatsapp_send_ramp_raise).

-- 1. Colunas
ALTER TABLE public.whatsapp_instance_send_policy
  ADD COLUMN pause_source text CHECK (pause_source IS NULL OR pause_source IN ('manual', 'restriction', 'auto_provider', 'auto_no_delivery', 'auto_optouts')),
  ADD COLUMN resumed_at timestamptz,
  ADD COLUMN ramp_limit integer CHECK (ramp_limit IS NULL OR ramp_limit BETWEEN 1 AND 200),
  ADD COLUMN ramp_started_at timestamptz,
  ADD COLUMN ramp_raised_at timestamptz;

-- 2. Transições de pausa: origem da pausa, hora da retoma e início da subida gradual.
--    O botão «O número foi restringido» usa whatsapp_send_pause com este motivo exato.
CREATE OR REPLACE FUNCTION public._whatsapp_send_policy_transition()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE
  v_was_active boolean := OLD.paused_until IS NOT NULL AND OLD.paused_until > now();
BEGIN
  IF NEW.paused_until IS NULL THEN
    IF OLD.paused_until IS NOT NULL THEN
      NEW.resumed_at := now();
      IF v_was_active AND OLD.pause_source IN ('restriction', 'auto_provider', 'auto_no_delivery', 'auto_optouts') THEN
        NEW.ramp_limit := 10; NEW.ramp_started_at := now(); NEW.ramp_raised_at := now();
      END IF;
    END IF;
    NEW.pause_source := NULL;
  ELSIF NEW.paused_at IS DISTINCT FROM OLD.paused_at AND NEW.pause_source IS NOT DISTINCT FROM OLD.pause_source THEN
    -- Pausa pedida por uma pessoa (a pausa automática indica sempre a sua origem).
    NEW.pause_source := CASE
      WHEN NEW.pause_reason = 'O número foi restringido pelo WhatsApp' THEN 'restriction'
      WHEN v_was_active AND OLD.pause_source IN ('restriction', 'auto_provider', 'auto_no_delivery', 'auto_optouts') THEN OLD.pause_source
      ELSE 'manual' END;
  END IF;
  RETURN NEW;
END;
$function$;
CREATE TRIGGER whatsapp_send_policy_transition BEFORE UPDATE ON public.whatsapp_instance_send_policy
  FOR EACH ROW EXECUTE FUNCTION public._whatsapp_send_policy_transition();

-- 3. Estado de entrega de um envio registado: 'delivered', 'undelivered' ou 'unknown'
--    (sem mensagem guardada na caixa de entrada não se conclui nada).
CREATE OR REPLACE FUNCTION public._whatsapp_send_delivery_state(p_ws uuid[], p_phone_key text, p_since timestamptz)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT CASE
           WHEN count(*) = 0 THEN 'unknown'
           WHEN bool_or(m.direction = 'inbound' OR m.delivered_at IS NOT NULL OR m.read_at IS NOT NULL) THEN 'delivered'
           ELSE 'undelivered' END
    FROM public.conversations c
    JOIN public.messages m ON m.conversation_id = c.id
   WHERE c.workspace_id = ANY (p_ws) AND c.channel = 'whatsapp'
     AND m.created_at >= p_since - interval '2 minutes'
     AND public.wa_phone_key(coalesce(nullif(c.channel_metadata->>'phone', ''), c.external_thread_id)) = p_phone_key
$function$;
REVOKE EXECUTE ON FUNCTION public._whatsapp_send_delivery_state(uuid[], text, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._whatsapp_send_delivery_state(uuid[], text, timestamptz) TO service_role;

-- 4. Pausa automática: não mexe numa pausa em curso; regista e avisa os administradores de todos os
--    workspaces que usam o número.
CREATE OR REPLACE FUNCTION public._whatsapp_send_auto_pause(p_key text, p_workspace_id uuid, p_source text, p_reason text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_reason text := left(p_reason, 500);
BEGIN
  PERFORM public._whatsapp_send_policy_ensure(p_key);
  UPDATE public.whatsapp_instance_send_policy
     SET paused_until = 'infinity', pause_blocks_replies = false, pause_reason = v_reason,
         pause_source = p_source, paused_by = NULL, paused_at = now(), updated_at = now()
   WHERE instance_key = p_key AND (paused_until IS NULL OR paused_until <= now());
  IF NOT FOUND THEN RETURN false; END IF;

  INSERT INTO public.activity_logs (workspace_id, user_id, table_name, action, old_data, new_data, module)
  VALUES (p_workspace_id, NULL, 'whatsapp_instance_send_policy', 'send_auto_pause', '{}'::jsonb,
    jsonb_build_object('pause_source', p_source, 'pause_reason', v_reason), 'whatsapp');

  BEGIN
    INSERT INTO public.admin_notifications (workspace_id, user_id, type, title, message, metadata)
    SELECT wm.workspace_id, wm.user_id, 'whatsapp_send_auto_pause', 'Envios de WhatsApp em pausa automática',
           v_reason || ' Conversas novas e seguimentos ficam parados até um administrador os retomar em Definições → Integrações → WhatsApp. As respostas a quem escreveu nas últimas 24 horas continuam a sair.',
           jsonb_build_object('pause_source', p_source)
      FROM public.workspace_members wm
     WHERE wm.role::text IN ('owner', 'admin')
       AND wm.workspace_id IN (SELECT c.workspace_id FROM public.whatsapp_zapi_connections c WHERE btrim(c.instance_id) = p_key);
  EXCEPTION WHEN OTHERS THEN NULL; -- o aviso nunca impede a pausa
  END;
  RETURN true;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public._whatsapp_send_auto_pause(text, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._whatsapp_send_auto_pause(text, uuid, text, text) TO service_role;

-- 5. Sinais lidos do registo. Devolve a origem da pausa que aplicou, ou NULL.
CREATE OR REPLACE FUNCTION public._whatsapp_send_auto_check(p_key text, p_workspace_id uuid)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_pol public.whatsapp_instance_send_policy;
  v_ws uuid[];
  v_since timestamptz;
  v_undelivered integer;
  v_new integer;
  v_opt integer;
BEGIN
  SELECT * INTO v_pol FROM public.whatsapp_instance_send_policy WHERE instance_key = p_key;
  IF NOT FOUND OR (v_pol.paused_until IS NOT NULL AND v_pol.paused_until > now()) THEN RETURN NULL; END IF;
  SELECT array_agg(DISTINCT c.workspace_id) INTO v_ws FROM public.whatsapp_zapi_connections c
   WHERE btrim(c.instance_id) = p_key;
  v_since := greatest(coalesce(v_pol.resumed_at, '-infinity'::timestamptz), now() - interval '7 days');

  -- As 3 conversas novas mais recentes com mais de 30 minutos: todas sem entrega confirmada.
  SELECT count(*) FILTER (WHERE public._whatsapp_send_delivery_state(v_ws, x.phone_key, x.reserved_at) = 'undelivered')
    INTO v_undelivered
    FROM (SELECT l.phone_key, l.reserved_at FROM public.whatsapp_instance_send_log l
           WHERE l.instance_key = p_key AND l.kind = 'new' AND l.result = 'sent'
             AND l.reserved_at > v_since AND l.reserved_at <= now() - interval '30 minutes'
           ORDER BY l.reserved_at DESC LIMIT 3) x;
  IF v_undelivered = 3 THEN
    PERFORM public._whatsapp_send_auto_pause(p_key, p_workspace_id, 'auto_no_delivery',
      'Pausa automática: 3 conversas novas seguidas sem confirmação de entrega ao fim de 30 minutos.');
    RETURN 'auto_no_delivery';
  END IF;

  SELECT count(*) INTO v_new FROM public.whatsapp_instance_send_log l
   WHERE l.instance_key = p_key AND l.kind = 'new' AND l.result = 'sent' AND l.reserved_at > v_since;
  IF v_new >= 20 THEN
    SELECT count(*) INTO v_opt FROM public.whatsapp_optouts o
     WHERE o.workspace_id = ANY (v_ws) AND o.created_at > v_since;
    IF v_opt::numeric / v_new > 0.03 THEN
      PERFORM public._whatsapp_send_auto_pause(p_key, p_workspace_id, 'auto_optouts',
        format('Pausa automática: %s pedidos para parar em %s conversas novas nos últimos 7 dias (acima de 3%%).', v_opt, v_new));
      RETURN 'auto_optouts';
    END IF;
  END IF;
  RETURN NULL;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public._whatsapp_send_auto_check(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._whatsapp_send_auto_check(text, uuid) TO service_role;

-- 6. Sinal vindo da Z-API (erro que indica restrição ou bloqueio). Só o servidor.
CREATE OR REPLACE FUNCTION public.whatsapp_send_report_restriction(p_workspace_id uuid, p_signal text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_key text := public.whatsapp_instance_key_for(p_workspace_id);
BEGIN
  IF v_key IS NULL THEN RETURN false; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('wa_send:' || v_key, 0));
  RETURN public._whatsapp_send_auto_pause(v_key, p_workspace_id, 'auto_provider',
    'Pausa automática: a Z-API recusou um envio com indicação de restrição ou bloqueio do número ('
    || left(coalesce(nullif(btrim(p_signal), ''), 'sem detalhe'), 60) || ').');
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_send_report_restriction(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whatsapp_send_report_restriction(uuid, text) TO service_role;

-- 7. Decisão, reserva e estado com o limite em vigor (o menor entre o limite e a subida gradual).
CREATE OR REPLACE FUNCTION public._whatsapp_send_decide(p_workspace_id uuid, p_phone text, p_is_group boolean)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_key text;
  v_pol public.whatsapp_instance_send_policy;
  v_ws uuid[];
  v_phone text;
  v_kind text;
  v_last_in timestamptz;
  v_last_out timestamptz;
  v_last_out_ws timestamptz;
  v_day_start timestamptz;
  v_used integer;
  v_limit integer;
  v_last_new timestamptz;
  v_base jsonb;
BEGIN
  v_key := public.whatsapp_instance_key_for(p_workspace_id);
  IF v_key IS NULL THEN RETURN jsonb_build_object('state', 'not_applicable'); END IF;

  SELECT * INTO v_pol FROM public.whatsapp_instance_send_policy WHERE instance_key = v_key;
  IF NOT FOUND THEN
    v_pol.new_daily_limit := 10; v_pol.new_min_gap_seconds := 300; v_pol.cold_gap_days := 7;
    v_pol.followup_daily_limit := 20; v_pol.timezone := 'Europe/Lisbon'; v_pol.pause_blocks_replies := false;
  END IF;

  -- Subida gradual depois de uma restrição: o limite em vigor é o menor dos dois.
  IF v_pol.ramp_limit IS NOT NULL THEN v_pol.new_daily_limit := least(v_pol.new_daily_limit, v_pol.ramp_limit); END IF;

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

  v_base := jsonb_build_object('kind', v_kind, '_instance_key', v_key, '_phone_key', v_phone);

  IF v_pol.paused_until IS NOT NULL AND v_pol.paused_until > now()
     AND (v_kind <> 'reply' OR v_pol.pause_blocks_replies) THEN
    RETURN v_base || jsonb_build_object('state', 'paused', 'reason', v_pol.pause_reason,
      'retry_at', CASE WHEN v_pol.paused_until = 'infinity' THEN NULL ELSE v_pol.paused_until END);
  END IF;

  v_day_start := date_trunc('day', now() AT TIME ZONE v_pol.timezone) AT TIME ZONE v_pol.timezone;

  IF v_kind = 'new' THEN
    v_limit := v_pol.new_daily_limit;
    SELECT count(*), max(l.reserved_at) INTO v_used, v_last_new FROM public.whatsapp_instance_send_log l
     WHERE l.instance_key = v_key AND l.kind = 'new' AND l.result IN ('reserved', 'sent') AND l.reserved_at >= v_day_start;
    v_base := v_base || jsonb_build_object('used', v_used, 'limit', v_limit);
    IF v_last_out IS NOT NULL AND v_last_out > now() - make_interval(days => v_pol.cold_gap_days) THEN
      RETURN v_base || jsonb_build_object('state', 'recent_contact',
        'retry_at', v_last_out + make_interval(days => v_pol.cold_gap_days));
    END IF;
    IF v_used >= v_limit THEN
      RETURN v_base || jsonb_build_object('state', 'daily_limit', 'retry_at', v_day_start + interval '1 day');
    END IF;
    IF v_last_new IS NOT NULL AND v_last_new > now() - make_interval(secs => v_pol.new_min_gap_seconds) THEN
      RETURN v_base || jsonb_build_object('state', 'wait',
        'retry_at', v_last_new + make_interval(secs => v_pol.new_min_gap_seconds));
    END IF;
  ELSIF v_kind IN ('followup', 'continuation', 'group') THEN
    v_limit := v_pol.followup_daily_limit;
    SELECT count(*) INTO v_used FROM public.whatsapp_instance_send_log l
     WHERE l.instance_key = v_key AND l.kind IN ('followup', 'continuation', 'group')
       AND l.result IN ('reserved', 'sent') AND l.reserved_at >= v_day_start;
    v_base := v_base || jsonb_build_object('used', v_used, 'limit', v_limit);
    IF v_used >= v_limit THEN
      RETURN v_base || jsonb_build_object('state', 'daily_limit', 'retry_at', v_day_start + interval '1 day');
    END IF;
  END IF;

  RETURN v_base || jsonb_build_object('state', 'allowed');
END;
$function$;
REVOKE EXECUTE ON FUNCTION public._whatsapp_send_decide(uuid, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._whatsapp_send_decide(uuid, text, boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.whatsapp_send_reserve(
  p_workspace_id uuid, p_phone text, p_origin text, p_is_group boolean DEFAULT false
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_key text;
  v_d jsonb;
  v_id uuid;
  v_origin text := left(coalesce(nullif(btrim(p_origin), ''), 'unknown'), 60);
BEGIN
  v_key := public.whatsapp_instance_key_for(p_workspace_id);
  IF v_key IS NULL THEN RETURN jsonb_build_object('state', 'not_applicable'); END IF;

  -- Uma reserva de cada vez por número, seja qual for o workspace.
  PERFORM pg_advisory_xact_lock(hashtextextended('wa_send:' || v_key, 0));
  PERFORM public._whatsapp_send_policy_ensure(v_key);
  -- Sinais de restrição: se algum disparar, o número fica em pausa antes de decidir este envio.
  PERFORM public._whatsapp_send_auto_check(v_key, p_workspace_id);

  v_d := public._whatsapp_send_decide(p_workspace_id, p_phone, coalesce(p_is_group, false));
  IF v_d->>'state' = 'allowed' THEN
    INSERT INTO public.whatsapp_instance_send_log (instance_key, workspace_id, phone_key, kind, origin)
    VALUES (v_key, p_workspace_id, v_d->>'_phone_key', v_d->>'kind', v_origin) RETURNING id INTO v_id;
    v_d := v_d || jsonb_build_object('reservation_id', v_id);
    IF v_d ? 'used' THEN v_d := v_d || jsonb_build_object('used', (v_d->>'used')::integer + 1); END IF;
  END IF;
  RETURN v_d - '_instance_key' - '_phone_key';
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_send_reserve(uuid, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whatsapp_send_reserve(uuid, text, text, boolean) TO service_role;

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
  v_eff integer;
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
  v_eff := least(v_pol.new_daily_limit, coalesce(v_pol.ramp_limit, v_pol.new_daily_limit));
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
      WHEN v_new >= v_eff THEN v_day_start + interval '1 day'
      WHEN v_last_new IS NOT NULL AND v_last_new > now() - make_interval(secs => v_pol.new_min_gap_seconds)
        THEN v_last_new + make_interval(secs => v_pol.new_min_gap_seconds)
      ELSE NULL END,
    'paused', v_paused,
    'paused_until', CASE WHEN v_paused AND v_pol.paused_until <> 'infinity' THEN v_pol.paused_until ELSE NULL END,
    'paused_indefinitely', v_paused AND v_pol.paused_until = 'infinity',
    'pause_blocks_replies', v_paused AND v_pol.pause_blocks_replies,
    'pause_reason', CASE WHEN v_paused THEN v_pol.pause_reason ELSE NULL END,
    'new_effective_limit', v_eff,
    'ramp_limit', v_pol.ramp_limit,
    'ramp_next_raise_at', CASE WHEN v_pol.ramp_limit IS NOT NULL THEN v_pol.ramp_raised_at + interval '7 days' ELSE NULL END,
    'pause_source', CASE WHEN v_paused THEN v_pol.pause_source ELSE NULL END,
    'can_manage', public.is_workspace_admin(uid, p_workspace_id) OR public.is_super_admin(uid));
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_send_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.whatsapp_send_status(uuid) TO authenticated, service_role;

-- 8. Subir um degrau da subida gradual: só administradores, uma semana depois do degrau anterior e com
--    taxa de resposta de pelo menos 20% nos últimos 7 dias. Fica registado.
CREATE OR REPLACE FUNCTION public.whatsapp_send_ramp_raise(p_workspace_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  v_key text;
  v_pol public.whatsapp_instance_send_policy;
  v_health jsonb;
  v_started integer; v_replied integer;
  v_next integer;
BEGIN
  IF uid IS NULL OR NOT (public.is_workspace_admin(uid, p_workspace_id) OR public.is_super_admin(uid)) THEN
    RAISE EXCEPTION 'Só administradores podem subir o limite' USING ERRCODE = '42501';
  END IF;
  v_key := public.whatsapp_instance_key_for(p_workspace_id);
  IF v_key IS NULL THEN RAISE EXCEPTION 'Este workspace não tem um número Z-API' USING ERRCODE = '22023'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('wa_send:' || v_key, 0));
  SELECT * INTO v_pol FROM public.whatsapp_instance_send_policy WHERE instance_key = v_key;
  IF NOT FOUND OR v_pol.ramp_limit IS NULL THEN
    RAISE EXCEPTION 'Não há uma subida gradual em curso' USING ERRCODE = '22023';
  END IF;
  IF v_pol.paused_until IS NOT NULL AND v_pol.paused_until > now() THEN
    RAISE EXCEPTION 'Os envios estão em pausa: retome-os antes de subir o limite' USING ERRCODE = '22023';
  END IF;
  IF now() < v_pol.ramp_raised_at + interval '7 days' THEN
    RAISE EXCEPTION 'O limite só pode subir uma semana depois da última subida' USING ERRCODE = '22023';
  END IF;
  v_health := public.whatsapp_send_health(p_workspace_id);
  v_started := coalesce((v_health->>'started_7d')::integer, 0);
  v_replied := coalesce((v_health->>'replied_7d')::integer, 0);
  IF v_started = 0 OR v_replied::numeric / v_started < 0.20 THEN
    RAISE EXCEPTION 'A taxa de resposta dos últimos 7 dias está abaixo de 20%%: o limite não sobe' USING ERRCODE = '22023';
  END IF;

  v_next := v_pol.ramp_limit + 5;
  UPDATE public.whatsapp_instance_send_policy SET
    ramp_limit = CASE WHEN v_next >= new_daily_limit THEN NULL ELSE v_next END,
    ramp_started_at = CASE WHEN v_next >= new_daily_limit THEN NULL ELSE ramp_started_at END,
    ramp_raised_at = CASE WHEN v_next >= new_daily_limit THEN NULL ELSE now() END,
    updated_by = uid, updated_at = now()
  WHERE instance_key = v_key;

  INSERT INTO public.activity_logs (workspace_id, user_id, table_name, action, old_data, new_data, module)
  VALUES (p_workspace_id, uid, 'whatsapp_instance_send_policy', 'send_ramp_raise',
    jsonb_build_object('ramp_limit', v_pol.ramp_limit),
    jsonb_build_object('ramp_limit', least(v_next, v_pol.new_daily_limit), 'started_7d', v_started, 'replied_7d', v_replied),
    'whatsapp');
  RETURN public.whatsapp_send_status(p_workspace_id);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_send_ramp_raise(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.whatsapp_send_ramp_raise(uuid) TO authenticated, service_role;

-- REVERSÃO (correr à mão; depois voltar a correr 20261222113000_whatsapp_send_preview_health e o ponto 9
-- de 20261222110000_whatsapp_instance_send_control, para repor as versões anteriores da decisão, da reserva
-- e do estado):
-- DROP FUNCTION IF EXISTS public.whatsapp_send_ramp_raise(uuid);
-- DROP FUNCTION IF EXISTS public.whatsapp_send_report_restriction(uuid, text);
-- DROP FUNCTION IF EXISTS public._whatsapp_send_auto_check(text, uuid);
-- DROP FUNCTION IF EXISTS public._whatsapp_send_auto_pause(text, uuid, text, text);
-- DROP FUNCTION IF EXISTS public._whatsapp_send_delivery_state(uuid[], text, timestamptz);
-- DROP TRIGGER IF EXISTS whatsapp_send_policy_transition ON public.whatsapp_instance_send_policy;
-- DROP FUNCTION IF EXISTS public._whatsapp_send_policy_transition();
-- DROP FUNCTION IF EXISTS public.whatsapp_send_status(uuid);
-- DROP FUNCTION IF EXISTS public.whatsapp_send_reserve(uuid, text, text, boolean);
-- DROP FUNCTION IF EXISTS public._whatsapp_send_decide(uuid, text, boolean);
-- ALTER TABLE public.whatsapp_instance_send_policy DROP COLUMN IF EXISTS pause_source, DROP COLUMN IF EXISTS resumed_at, DROP COLUMN IF EXISTS ramp_limit, DROP COLUMN IF EXISTS ramp_started_at, DROP COLUMN IF EXISTS ramp_raised_at;
