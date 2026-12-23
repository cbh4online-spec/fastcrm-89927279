-- Painel «Saúde do número»: a decisão de envio passa a estar numa só função, usada pela reserva
-- (que grava) e pela pré-visualização (que só lê), para o ecrã nunca divergir do servidor.

-- 1. Decisão, sem gravar nada. Interna.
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

-- 2. Reserva: a mesma decisão, com bloqueio por número e registo. Só o servidor.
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

-- 3. Pré-visualização para membros: o que aconteceria a um envio para este número, sem reservar.
CREATE OR REPLACE FUNCTION public.whatsapp_send_preview(p_workspace_id uuid, p_phone text)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL OR NOT (public.is_workspace_member(uid, p_workspace_id) OR public.is_super_admin(uid)) THEN
    RAISE EXCEPTION 'Workspace access denied' USING ERRCODE = '42501';
  END IF;
  RETURN public._whatsapp_send_decide(p_workspace_id, p_phone, false) - '_instance_key' - '_phone_key';
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_send_preview(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.whatsapp_send_preview(uuid, text) TO authenticated, service_role;

-- 4. Saúde do número: estado + resposta dos últimos 7 dias, pedidos para parar e mensagens à espera.
--    Totais do número sem identificar pessoas nem o outro workspace; «à espera» é só deste workspace.
CREATE OR REPLACE FUNCTION public.whatsapp_send_health(p_workspace_id uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_status jsonb;
  v_key text;
  v_ws uuid[];
  v_started integer; v_replied integer; v_optouts integer;
  v_seq_due integer; v_seq_total integer; v_queue_due integer; v_queue_total integer;
BEGIN
  v_status := public.whatsapp_send_status(p_workspace_id); -- verifica o acesso
  IF v_status->>'state' <> 'ok' THEN RETURN v_status; END IF;
  v_key := public.whatsapp_instance_key_for(p_workspace_id);
  SELECT array_agg(DISTINCT c.workspace_id) INTO v_ws FROM public.whatsapp_zapi_connections c
   WHERE btrim(c.instance_id) = v_key;

  WITH firsts AS (
    SELECT DISTINCT ON (m.conversation_id) m.conversation_id, m.direction, m.created_at
      FROM public.messages m JOIN public.conversations c ON c.id = m.conversation_id
     WHERE c.workspace_id = ANY (v_ws) AND c.channel = 'whatsapp'
       AND coalesce(c.external_thread_id, '') NOT LIKE '%group%'
     ORDER BY m.conversation_id, m.created_at
  )
  SELECT count(*), count(*) FILTER (WHERE EXISTS (
           SELECT 1 FROM public.messages i WHERE i.conversation_id = f.conversation_id
              AND i.direction = 'inbound' AND i.created_at > f.created_at))
    INTO v_started, v_replied
    FROM firsts f WHERE f.direction = 'outbound' AND f.created_at >= now() - interval '7 days';

  SELECT count(*) INTO v_optouts FROM public.whatsapp_optouts o
   WHERE o.workspace_id = ANY (v_ws) AND o.created_at >= now() - interval '7 days';

  SELECT count(*) FILTER (WHERE m.scheduled_at <= now()), count(*) INTO v_seq_due, v_seq_total
    FROM public.sequence_message_log m
   WHERE m.workspace_id = p_workspace_id AND m.status::text = 'scheduled' AND m.claimed_at IS NULL
     AND m.send_mode::text = 'automatic' AND m.channel::text = 'whatsapp';

  SELECT count(*) FILTER (WHERE q.scheduled_at <= now()), count(*) INTO v_queue_due, v_queue_total
    FROM public.whatsapp_scheduled_messages q
   WHERE q.workspace_id = p_workspace_id AND q.status = 'pending';

  RETURN v_status || jsonb_build_object(
    'started_7d', v_started, 'replied_7d', v_replied, 'optouts_7d', v_optouts,
    'waiting_due', v_seq_due + v_queue_due, 'waiting_total', v_seq_total + v_queue_total);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.whatsapp_send_health(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.whatsapp_send_health(uuid) TO authenticated, service_role;

-- REVERSÃO (correr à mão; depois, para desfazer tudo, correr a reversão da migração
-- 20261222110000_whatsapp_instance_send_control, que também repõe nada desta):
-- DROP FUNCTION IF EXISTS public.whatsapp_send_health(uuid);
-- DROP FUNCTION IF EXISTS public.whatsapp_send_preview(uuid, text);
-- DROP FUNCTION IF EXISTS public.whatsapp_send_reserve(uuid, text, text, boolean);
-- DROP FUNCTION IF EXISTS public._whatsapp_send_decide(uuid, text, boolean);
