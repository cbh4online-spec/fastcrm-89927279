-- Envio automático de passos WhatsApp das sequências de tarefas, pela sessão do utilizador
-- (FastCRM aberto), para ligações sem modelos Meta (Z-API).
--
-- O que muda:
--   1. Um passo WhatsApp automático passa a ser válido com texto de mensagem, sem modelo Meta.
--   2. sequence_message_log ganha a reserva (claimed_at/claimed_by): cada mensagem é reservada antes
--      de sair e nunca é repetida sozinha depois de uma tentativa.
--   3. workspace_send_windows ganha o limite diário e o intervalo mínimo entre envios automáticos.
--   4. sequence_auto_claim_next / sequence_auto_finish: as únicas vias de escrita do envio automático.
--      O browser continua sem escrever diretamente em sequence_message_log.
--
-- Nada é enviado por esta migração; os passos existentes continuam em modo manual.

ALTER TABLE public.task_sequence_steps DROP CONSTRAINT IF EXISTS task_sequence_steps_auto_whatsapp_check;
ALTER TABLE public.task_sequence_steps ADD CONSTRAINT task_sequence_steps_auto_whatsapp_check CHECK (
  channel <> 'whatsapp' OR send_mode <> 'automatic'
  OR nullif(btrim(message_body), '') IS NOT NULL
  OR (nullif(btrim(whatsapp_template_name), '') IS NOT NULL AND nullif(btrim(whatsapp_template_language), '') IS NOT NULL)
);

ALTER TABLE public.sequence_message_log
  ADD COLUMN IF NOT EXISTS claimed_at timestamptz,
  ADD COLUMN IF NOT EXISTS claimed_by uuid;
CREATE INDEX IF NOT EXISTS sequence_message_log_auto_claimed_idx
  ON public.sequence_message_log(workspace_id, claimed_at) WHERE claimed_at IS NOT NULL;

ALTER TABLE public.workspace_send_windows
  ADD COLUMN IF NOT EXISTS auto_daily_limit integer NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS auto_min_gap_seconds integer NOT NULL DEFAULT 120;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.workspace_send_windows'::regclass AND conname = 'workspace_send_windows_auto_limit_check') THEN
    ALTER TABLE public.workspace_send_windows ADD CONSTRAINT workspace_send_windows_auto_limit_check CHECK (auto_daily_limit BETWEEN 1 AND 200);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.workspace_send_windows'::regclass AND conname = 'workspace_send_windows_auto_gap_check') THEN
    ALTER TABLE public.workspace_send_windows ADD CONSTRAINT workspace_send_windows_auto_gap_check CHECK (auto_min_gap_seconds BETWEEN 60 AND 3600);
  END IF;
END $$;

-- Reserva a próxima mensagem automática de WhatsApp que pode sair agora neste workspace.
-- Devolve {state}: claimed | idle | unsupported_provider | outside_window | daily_limit | wait | skipped.
CREATE OR REPLACE FUNCTION public.sequence_auto_claim_next(p_workspace_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  v_manager boolean;
  v_tz text := 'Europe/Lisbon';
  v_limit integer := 30;
  v_gap integer := 120;
  v_day_start timestamptz;
  v_used integer;
  v_last timestamptz;
  l public.sequence_message_log%ROWTYPE;
  v_started timestamptz;
  v_body text;
  v_type text;
  v_id uuid;
  v_name text;
  v_email text;
  v_company text;
  v_phones text[] := ARRAY[]::text[];
  v_phone text;
  v_eligible boolean := false;
  v_reason text;
  v_provider text;
BEGIN
  IF uid IS NULL OR NOT (public.is_workspace_member(uid, p_workspace_id) OR public.is_super_admin(uid)) THEN
    RAISE EXCEPTION 'Workspace access denied' USING ERRCODE = '42501';
  END IF;
  v_manager := public.is_workspace_manager_or_admin(p_workspace_id, uid);

  -- Só ligações sem modelos (Z-API). Mesma escolha de instância que ensure_whatsapp_provider_instance,
  -- sem a criar: com a API oficial da Meta um texto livre a frio seria recusado e a mensagem ficaria
  -- em erro, por isso essas filas ficam intactas.
  SELECT provider_name INTO v_provider FROM public.whatsapp_provider_instances
   WHERE workspace_id = p_workspace_id AND active = true ORDER BY created_at ASC LIMIT 1;
  IF v_provider IS NOT NULL AND v_provider NOT IN ('zapi', 'zapy') THEN
    RETURN jsonb_build_object('state', 'unsupported_provider');
  END IF;

  -- Uma reserva de cada vez por workspace: duas abas ou dois utilizadores nunca reservam em paralelo.
  PERFORM pg_advisory_xact_lock(hashtextextended('sequence_auto:' || p_workspace_id::text, 0));

  SELECT timezone, auto_daily_limit, auto_min_gap_seconds INTO v_tz, v_limit, v_gap
    FROM public.workspace_send_windows WHERE workspace_id = p_workspace_id;
  IF NOT FOUND THEN v_tz := 'Europe/Lisbon'; v_limit := 30; v_gap := 120; END IF;

  IF public.apply_send_window(now(), p_workspace_id) IS DISTINCT FROM now() THEN
    RETURN jsonb_build_object('state', 'outside_window');
  END IF;

  v_day_start := date_trunc('day', now() AT TIME ZONE v_tz) AT TIME ZONE v_tz;
  SELECT count(*), max(claimed_at) INTO v_used, v_last FROM public.sequence_message_log
    WHERE workspace_id = p_workspace_id AND claimed_at >= v_day_start;
  IF v_used >= v_limit THEN RETURN jsonb_build_object('state', 'daily_limit', 'limit', v_limit); END IF;
  IF v_last IS NOT NULL AND v_last > now() - make_interval(secs => v_gap) THEN
    RETURN jsonb_build_object('state', 'wait');
  END IF;

  SELECT m.* INTO l
    FROM public.sequence_message_log m
    JOIN public.task_sequence_enrollments e ON e.id = m.enrollment_id
    JOIN public.task_sequences q ON q.id = m.sequence_id
    JOIN public.task_sequence_steps s ON s.id = m.step_id
    JOIN public.tasks t ON t.id = m.task_id
   WHERE m.workspace_id = p_workspace_id
     AND m.status = 'scheduled' AND m.claimed_at IS NULL
     AND m.send_mode = 'automatic' AND m.channel = 'whatsapp'
     AND m.scheduled_at <= now()
     AND (m.lead_id IS NOT NULL OR m.contact_id IS NOT NULL)
     AND e.status = 'active'
     AND q.is_active AND q.archived_at IS NULL
     AND s.send_mode = 'automatic' AND s.channel = 'whatsapp'
     AND nullif(btrim(s.message_body), '') IS NOT NULL
     -- Passos com modelo Meta pertencem à API oficial; este emissor só envia texto.
     AND nullif(btrim(s.whatsapp_template_name), '') IS NULL
     AND t.status = 'pending' AND t.sequence_stopped_at IS NULL
     -- Nunca dois toques automáticos seguidos à mesma pessoa, mesmo com passos em atraso.
     AND NOT EXISTS (SELECT 1 FROM public.sequence_message_log p
                      WHERE p.enrollment_id = m.enrollment_id AND p.id <> m.id
                        AND p.sent_at > now() - interval '20 hours')
     AND (v_manager OR EXISTS (SELECT 1 FROM public.leads x
                                WHERE x.id = m.lead_id AND x.workspace_id = p_workspace_id AND x.assigned_to = uid))
   ORDER BY m.scheduled_at, m.id
   LIMIT 1
   FOR UPDATE OF m SKIP LOCKED;
  IF NOT FOUND THEN RETURN jsonb_build_object('state', 'idle'); END IF;

  SELECT e.started_at, s.message_body INTO v_started, v_body
    FROM public.task_sequence_enrollments e, public.task_sequence_steps s
   WHERE e.id = l.enrollment_id AND s.id = l.step_id;

  IF l.lead_id IS NOT NULL THEN
    v_type := 'lead'; v_id := l.lead_id;
    SELECT x.name, x.email, x.company_name, ARRAY[x.preferred_contact_phone, x.phone],
           (x.archived_at IS NULL AND NOT x.is_blocked AND x.status NOT IN ('completed', 'merged'))
      INTO v_name, v_email, v_company, v_phones, v_eligible
      FROM public.leads x WHERE x.id = l.lead_id AND x.workspace_id = p_workspace_id;
  ELSE
    v_type := 'contact'; v_id := l.contact_id;
    SELECT x.name, x.email, NULL::text, ARRAY[x.whatsapp_number, x.phone],
           (x.archived_at IS NULL AND NOT x.is_blocked)
      INTO v_name, v_email, v_company, v_phones, v_eligible
      FROM public.contacts x WHERE x.id = l.contact_id AND x.workspace_id = p_workspace_id;
  END IF;
  SELECT p.phone INTO v_phone FROM unnest(v_phones) WITH ORDINALITY p(phone, ord)
   WHERE nullif(btrim(p.phone), '') IS NOT NULL ORDER BY p.ord LIMIT 1;

  IF NOT coalesce(v_eligible, false) THEN
    v_reason := 'Não enviada: a ficha foi arquivada, bloqueada ou fechada.';
  ELSIF EXISTS (SELECT 1 FROM public.whatsapp_optouts o
                 WHERE o.workspace_id = p_workspace_id
                   AND EXISTS (SELECT 1 FROM unnest(v_phones) p(phone)
                                WHERE nullif(btrim(p.phone), '') IS NOT NULL
                                  AND public.prospecting_phone_variants(o.phone) && public.prospecting_phone_variants(p.phone))) THEN
    v_reason := 'Não enviada: o contacto pediu para não ser contactado por WhatsApp.';
  ELSIF EXISTS (SELECT 1 FROM public.messages msg
                 JOIN public.conversations c ON c.id = msg.conversation_id
                WHERE c.workspace_id = p_workspace_id
                  AND msg.direction = 'inbound' AND msg.sent_at > v_started
                  AND ((l.lead_id IS NOT NULL AND c.lead_id = l.lead_id)
                    OR (l.contact_id IS NOT NULL AND c.contact_id = l.contact_id)
                    OR (c.channel = 'whatsapp' AND EXISTS (
                          SELECT 1 FROM unnest(v_phones) p(phone)
                           WHERE length(regexp_replace(coalesce(p.phone, ''), '\D', '', 'g')) >= 9
                             AND right(regexp_replace(coalesce(c.external_thread_id, ''), '\D', '', 'g'), 9)
                               = right(regexp_replace(p.phone, '\D', '', 'g'), 9))))) THEN
    v_reason := 'Não enviada: a pessoa respondeu. Sequência em pausa.';
  END IF;

  IF v_reason IS NOT NULL THEN
    -- A pausa marca como «skipped» as mensagens por sair desta inscrição (sequence_enrollment_state_effects).
    UPDATE public.task_sequence_enrollments SET status = 'paused', paused_at = now(), next_run_at = NULL
     WHERE id = l.enrollment_id AND status = 'active';
    UPDATE public.sequence_message_log SET status = 'skipped', error_message = v_reason WHERE id = l.id;
    RETURN jsonb_build_object('state', 'skipped', 'log_id', l.id, 'reason', v_reason);
  END IF;

  IF v_phone IS NULL THEN
    UPDATE public.sequence_message_log SET status = 'error', failed_at = now(),
           error_message = 'Não enviada: a ficha não tem número de telefone.' WHERE id = l.id;
    RETURN jsonb_build_object('state', 'skipped', 'log_id', l.id, 'reason', 'no_phone');
  END IF;

  UPDATE public.sequence_message_log
     SET claimed_at = now(), claimed_by = uid, attempt_count = attempt_count + 1
   WHERE id = l.id;

  RETURN jsonb_build_object(
    'state', 'claimed', 'log_id', l.id, 'task_id', l.task_id,
    'entity_type', v_type, 'entity_id', v_id,
    'name', v_name, 'email', v_email, 'company_name', v_company,
    'phone', v_phone, 'body', v_body);
END $$;

-- Fecha uma mensagem reservada. Enviada: regista o envio e conclui a tarefa (o trigger existente cria
-- o passo seguinte). Falhada: fica em erro e a tarefa continua aberta para tratar à mão.
CREATE OR REPLACE FUNCTION public.sequence_auto_finish(
  p_log_id uuid, p_sent boolean, p_provider_message_id text DEFAULT NULL, p_body text DEFAULT NULL, p_error text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  l public.sequence_message_log%ROWTYPE;
  v_provider_id text := nullif(btrim(coalesce(p_provider_message_id, '')), '');
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  SELECT * INTO l FROM public.sequence_message_log WHERE id = p_log_id FOR UPDATE;
  IF NOT FOUND OR l.claimed_by IS DISTINCT FROM uid THEN RAISE EXCEPTION 'Message unavailable' USING ERRCODE = '42501'; END IF;
  IF l.send_mode <> 'automatic' OR l.status <> 'scheduled' OR l.claimed_at IS NULL THEN
    RAISE EXCEPTION 'Message is not awaiting an automatic send result';
  END IF;

  IF NOT coalesce(p_sent, false) THEN
    UPDATE public.sequence_message_log SET status = 'error', failed_at = now(),
           error_message = left(coalesce(nullif(btrim(p_error), ''), 'Erro desconhecido'), 500)
     WHERE id = l.id;
    RETURN jsonb_build_object('state', 'error');
  END IF;

  IF v_provider_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.sequence_message_log
       WHERE provider = 'whatsapp_pro' AND provider_message_id = v_provider_id AND id <> l.id) THEN
    v_provider_id := NULL;
  END IF;
  UPDATE public.sequence_message_log
     SET status = 'sent', sent_at = now(), provider = 'whatsapp_pro', provider_message_id = v_provider_id,
         rendered_body = coalesce(nullif(p_body, ''), rendered_body), error_message = NULL
   WHERE id = l.id;
  UPDATE public.tasks SET status = 'done'
   WHERE id = l.task_id AND workspace_id = l.workspace_id AND status = 'pending';
  RETURN jsonb_build_object('state', 'sent', 'task_id', l.task_id);
END $$;

REVOKE ALL ON FUNCTION public.sequence_auto_claim_next(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.sequence_auto_finish(uuid, boolean, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sequence_auto_claim_next(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sequence_auto_finish(uuid, boolean, text, text, text) TO authenticated;

/* DOWN (só depois de não haver passos WhatsApp automáticos sem modelo):
DROP FUNCTION IF EXISTS public.sequence_auto_finish(uuid, boolean, text, text, text);
DROP FUNCTION IF EXISTS public.sequence_auto_claim_next(uuid);
ALTER TABLE public.workspace_send_windows DROP CONSTRAINT IF EXISTS workspace_send_windows_auto_limit_check, DROP CONSTRAINT IF EXISTS workspace_send_windows_auto_gap_check;
ALTER TABLE public.workspace_send_windows DROP COLUMN IF EXISTS auto_daily_limit, DROP COLUMN IF EXISTS auto_min_gap_seconds;
DROP INDEX IF EXISTS public.sequence_message_log_auto_claimed_idx;
ALTER TABLE public.sequence_message_log DROP COLUMN IF EXISTS claimed_at, DROP COLUMN IF EXISTS claimed_by;
ALTER TABLE public.task_sequence_steps DROP CONSTRAINT IF EXISTS task_sequence_steps_auto_whatsapp_check;
ALTER TABLE public.task_sequence_steps ADD CONSTRAINT task_sequence_steps_auto_whatsapp_check CHECK (channel<>'whatsapp' OR send_mode<>'automatic' OR (nullif(btrim(whatsapp_template_name),'') IS NOT NULL AND nullif(btrim(whatsapp_template_language),'') IS NOT NULL)) NOT VALID;
*/
