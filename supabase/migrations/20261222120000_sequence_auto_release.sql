-- Controlo de envios por número, ligação aos envios (prompt 4).
-- Uma mensagem automática da sequência que o controlo do número recusou ANTES de falar com a Z-API
-- (pausa, limite diário, intervalo, contacto recente) volta à fila em vez de ficar em erro.
-- A libertação só acontece quando o servidor confirma as duas coisas:
--   1. nenhuma tentativa de envio para esse número passou pela reserva desde que a mensagem foi reservada
--      (se passou, a mensagem pode ter saído e nunca é libertada);
--   2. a decisão do número, agora, continua a ser uma recusa.
-- Assim o navegador não consegue devolver à fila uma mensagem que já saiu.

CREATE OR REPLACE FUNCTION public.sequence_auto_release(p_log_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  l public.sequence_message_log%ROWTYPE;
  v_phones text[] := ARRAY[]::text[];
  v_phone text;
  v_key text;
  v_phone_key text;
  v_d jsonb;
  v_state text;
  v_retry timestamptz;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  SELECT * INTO l FROM public.sequence_message_log WHERE id = p_log_id FOR UPDATE;
  IF NOT FOUND OR l.claimed_by IS DISTINCT FROM uid THEN
    RAISE EXCEPTION 'Message unavailable' USING ERRCODE = '42501';
  END IF;
  IF l.send_mode <> 'automatic' OR l.status <> 'scheduled' OR l.claimed_at IS NULL THEN
    RAISE EXCEPTION 'Message is not awaiting an automatic send result';
  END IF;

  -- O mesmo número que a reserva da sequência escolheu.
  IF l.lead_id IS NOT NULL THEN
    SELECT ARRAY[x.preferred_contact_phone, x.phone] INTO v_phones
      FROM public.leads x WHERE x.id = l.lead_id AND x.workspace_id = l.workspace_id;
  ELSIF l.contact_id IS NOT NULL THEN
    SELECT ARRAY[x.whatsapp_number, x.phone] INTO v_phones
      FROM public.contacts x WHERE x.id = l.contact_id AND x.workspace_id = l.workspace_id;
  END IF;
  SELECT p.phone INTO v_phone FROM unnest(coalesce(v_phones, ARRAY[]::text[])) WITH ORDINALITY p(phone, ord)
   WHERE nullif(btrim(p.phone), '') IS NOT NULL ORDER BY p.ord LIMIT 1;

  v_key := public.whatsapp_instance_key_for(l.workspace_id);
  v_phone_key := public.wa_phone_key(v_phone);
  IF v_key IS NULL OR v_phone_key IS NULL THEN
    RETURN jsonb_build_object('state', 'not_released', 'reason', 'not_applicable');
  END IF;

  -- Uma reserva só termina depois de qualquer outra em curso para este número.
  PERFORM pg_advisory_xact_lock(hashtextextended('wa_send:' || v_key, 0));

  IF EXISTS (SELECT 1 FROM public.whatsapp_instance_send_log s
              WHERE s.instance_key = v_key AND s.phone_key = v_phone_key AND s.reserved_at >= l.claimed_at) THEN
    RETURN jsonb_build_object('state', 'not_released', 'reason', 'attempted');
  END IF;

  v_d := public._whatsapp_send_decide(l.workspace_id, v_phone, false);
  v_state := v_d->>'state';
  IF v_state NOT IN ('paused', 'daily_limit', 'wait', 'recent_contact') THEN
    RETURN jsonb_build_object('state', 'not_released', 'reason', coalesce(v_state, 'unknown'));
  END IF;
  v_retry := nullif(v_d->>'retry_at', '')::timestamptz;

  UPDATE public.sequence_message_log
     SET claimed_at = NULL, claimed_by = NULL,
         attempt_count = greatest(coalesce(attempt_count, 0) - 1, 0),
         -- Contacto recente é desta pessoa: a mensagem dela espera, as das outras pessoas seguem.
         scheduled_at = CASE WHEN v_state = 'recent_contact'
                             THEN greatest(scheduled_at, coalesce(v_retry, now() + interval '1 day'))
                             ELSE scheduled_at END,
         error_message = CASE v_state
           WHEN 'paused' THEN 'À espera: os envios deste número estão em pausa.'
           WHEN 'daily_limit' THEN 'À espera: o limite diário deste número foi atingido.'
           WHEN 'wait' THEN 'À espera: intervalo mínimo entre conversas novas.'
           ELSE 'À espera: esta pessoa já recebeu uma mensagem há pouco tempo.' END
   WHERE id = l.id;

  RETURN jsonb_build_object('state', 'released', 'reason', v_state, 'retry_at', v_retry);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.sequence_auto_release(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sequence_auto_release(uuid) TO authenticated, service_role;

-- REVERSÃO
-- DROP FUNCTION IF EXISTS public.sequence_auto_release(uuid);
