-- Corrections from independent review: trustworthy pause signals and non-bypassable ramp.
-- Existing opt-outs remain effective; no historical signals are guessed or backfilled.
ALTER TABLE public.whatsapp_optouts ADD COLUMN auto_pause_signal boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.whatsapp_optouts.auto_pause_signal IS 'Protected evidence: automatic keyword insert by service_role only; manual opt-outs always block the recipient but cannot pause the shared number.';
CREATE OR REPLACE FUNCTION public._whatsapp_optout_pause_signal_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.auto_pause_signal := coalesce(auth.role() = 'service_role' AND NEW.source = 'auto_keyword', false);
  ELSE
    -- Changing the target invalidates the evidence; no client can add/transfer it.
    NEW.auto_pause_signal := OLD.auto_pause_signal AND NEW.phone IS NOT DISTINCT FROM OLD.phone
      AND NEW.workspace_id IS NOT DISTINCT FROM OLD.workspace_id;
  END IF;
  RETURN NEW;
END;
$function$;
CREATE TRIGGER whatsapp_optout_pause_signal_guard BEFORE INSERT OR UPDATE ON public.whatsapp_optouts
FOR EACH ROW EXECUTE FUNCTION public._whatsapp_optout_pause_signal_guard();
REVOKE EXECUTE ON FUNCTION public._whatsapp_optout_pause_signal_guard() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._whatsapp_optout_pause_signal_guard() TO service_role;
CREATE OR REPLACE FUNCTION public._whatsapp_send_policy_transition()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE
  v_was_active boolean := OLD.paused_until IS NOT NULL AND OLD.paused_until > now();
BEGIN
  IF NEW.paused_until IS NULL THEN
    IF OLD.paused_until IS NOT NULL THEN
      NEW.resumed_at := now();
      IF OLD.pause_source IN ('restriction', 'auto_provider', 'auto_no_delivery', 'auto_optouts') THEN
        NEW.ramp_limit := 10; NEW.ramp_started_at := now(); NEW.ramp_raised_at := now();
      END IF;
    END IF;
    NEW.pause_source := NULL;
  ELSIF (NEW.paused_at IS DISTINCT FROM OLD.paused_at OR NEW.pause_reason IS DISTINCT FROM OLD.pause_reason)
    AND NEW.pause_source IS NOT DISTINCT FROM OLD.pause_source THEN
    -- Pausa pedida por uma pessoa (a pausa automática indica sempre a sua origem).
    NEW.pause_source := CASE
      WHEN NEW.pause_reason = 'O número foi restringido pelo WhatsApp' THEN 'restriction'
      WHEN v_was_active AND OLD.pause_source IN ('restriction', 'auto_provider', 'auto_no_delivery', 'auto_optouts') THEN OLD.pause_source
      ELSE 'manual' END;
  END IF;
  -- Establish the safety ceiling at pause time too: a finite pause may expire without an UPDATE.
  IF NEW.paused_until IS NOT NULL AND NEW.pause_source IN ('restriction', 'auto_provider', 'auto_no_delivery', 'auto_optouts')
     AND (NEW.pause_source IS DISTINCT FROM OLD.pause_source OR NEW.paused_at IS DISTINCT FROM OLD.paused_at) THEN
    NEW.ramp_limit := 10; NEW.ramp_started_at := now(); NEW.ramp_raised_at := now();
  END IF;
  RETURN NEW;
END;
$function$;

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
  v_receipts boolean;
BEGIN
  SELECT * INTO v_pol FROM public.whatsapp_instance_send_policy WHERE instance_key = p_key;
  IF NOT FOUND OR (v_pol.paused_until IS NOT NULL AND v_pol.paused_until > now()) THEN RETURN NULL; END IF;
  SELECT array_agg(DISTINCT c.workspace_id) INTO v_ws FROM public.whatsapp_zapi_connections c
   WHERE btrim(c.instance_id) = p_key;
  v_since := greatest(coalesce(v_pol.resumed_at, '-infinity'::timestamptz), now() - interval '7 days');

  -- No absence-of-delivery inference unless this number demonstrably receives receipts.
  SELECT EXISTS (SELECT 1 FROM public.messages m JOIN public.conversations c ON c.id = m.conversation_id
     WHERE c.workspace_id = ANY (v_ws) AND c.channel = 'whatsapp' AND m.direction = 'outbound'
       AND (m.delivered_at > now() - interval '7 days' OR m.read_at > now() - interval '7 days'))
    INTO v_receipts;
  IF v_receipts THEN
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
  END IF;

  SELECT count(*) INTO v_new FROM public.whatsapp_instance_send_log l
   WHERE l.instance_key = p_key AND l.kind = 'new' AND l.result = 'sent' AND l.reserved_at > v_since;
  IF v_new >= 20 THEN
    SELECT count(DISTINCT public.wa_phone_key(o.phone)) INTO v_opt FROM public.whatsapp_optouts o
     WHERE o.workspace_id = ANY (v_ws) AND o.created_at > v_since AND o.auto_pause_signal
       AND EXISTS (SELECT 1 FROM public.whatsapp_instance_send_log l
          WHERE l.instance_key = p_key AND l.kind = 'new' AND l.result = 'sent'
            AND l.reserved_at > v_since AND l.reserved_at <= o.created_at
            AND l.phone_key = public.wa_phone_key(o.phone));
    IF v_opt::numeric / v_new > 0.03 THEN
      PERFORM public._whatsapp_send_auto_pause(p_key, p_workspace_id, 'auto_optouts',
        format('Pausa automática: %s pedidos para parar em %s conversas novas nos últimos 7 dias (acima de 3%%).', v_opt, v_new));
      RETURN 'auto_optouts';
    END IF;
  END IF;
  RETURN NULL;
END;
$function$;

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
    'ramp_next_raise_at', CASE WHEN v_pol.ramp_limit IS NOT NULL AND v_pol.ramp_limit < v_pol.new_daily_limit THEN v_pol.ramp_raised_at + interval '7 days' ELSE NULL END,
    'pause_source', CASE WHEN v_paused THEN v_pol.pause_source ELSE NULL END,
    'can_manage', public.is_workspace_admin(uid, p_workspace_id) OR public.is_super_admin(uid));
END;
$function$;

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

  IF v_pol.ramp_limit >= v_pol.new_daily_limit THEN
    RAISE EXCEPTION 'O limite definido já foi atingido' USING ERRCODE = '22023';
  END IF;
  v_next := least(v_pol.ramp_limit + 5, 200);
  UPDATE public.whatsapp_instance_send_policy SET
    ramp_limit = CASE WHEN v_next >= 200 THEN NULL ELSE v_next END,
    ramp_started_at = CASE WHEN v_next >= 200 THEN NULL ELSE ramp_started_at END,
    ramp_raised_at = CASE WHEN v_next >= 200 THEN NULL ELSE now() END,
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
