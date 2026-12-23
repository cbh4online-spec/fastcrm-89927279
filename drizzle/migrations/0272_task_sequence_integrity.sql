-- Sequências de tarefas: integridade (sem tarefas órfãs, duplicadas ou passos fora de ordem).
-- Só lógica: nenhuma linha existente é corrigida aqui (a correção de dados é feita à parte).

-- 1. Tarefas podem ficar «cancelled» (parar uma sequência cancela, nunca apaga).
--    «cancelled» não dispara tasks_chain_next_step (o trigger só reage a done/completed).
ALTER TABLE public.tasks DROP CONSTRAINT IF EXISTS tasks_status_check;
ALTER TABLE public.tasks ADD CONSTRAINT tasks_status_check CHECK (status IN ('pending', 'done', 'cancelled'));

-- 2. Uma só tarefa pendente por sequência e registo. Validação por trigger (só linhas novas ou
--    reabertas), porque já existem duplicados; o índice único parcial fica para depois da correção
--    de dados. O bloqueio consultivo serializa pedidos concorrentes sobre o mesmo registo.
CREATE OR REPLACE FUNCTION public.tasks_sequence_pending_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.sequence_id IS NULL OR NEW.status <> 'pending' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'pending'
     AND (OLD.workspace_id, OLD.sequence_id, OLD.related_type, OLD.related_id)
         IS NOT DISTINCT FROM (NEW.workspace_id, NEW.sequence_id, NEW.related_type, NEW.related_id) THEN
    RETURN NEW;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(
    'task_sequence_pending:' || NEW.workspace_id::text || ':' || NEW.sequence_id::text || ':' || NEW.related_type || ':' || NEW.related_id::text, 0));
  IF EXISTS (SELECT 1 FROM public.tasks t
              WHERE t.workspace_id = NEW.workspace_id AND t.sequence_id = NEW.sequence_id
                AND t.related_type = NEW.related_type AND t.related_id = NEW.related_id
                AND t.status = 'pending' AND t.id <> NEW.id) THEN
    RAISE EXCEPTION 'A pending task of this sequence already exists for this record'
      USING ERRCODE = '23505', CONSTRAINT = 'tasks_sequence_pending_unique';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.tasks_sequence_pending_guard() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tasks_sequence_pending_guard ON public.tasks;
CREATE TRIGGER tasks_sequence_pending_guard
  BEFORE INSERT OR UPDATE OF status, sequence_id, related_type, related_id, workspace_id ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.tasks_sequence_pending_guard();

-- 3. O registo da mensagem acompanha o modo de envio atual do passo enquanto a tarefa está por tratar.
CREATE OR REPLACE FUNCTION public.sequence_message_log_validate()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e public.task_sequence_enrollments%ROWTYPE; s public.task_sequence_steps%ROWTYPE;
BEGIN
 SELECT * INTO e FROM public.task_sequence_enrollments WHERE id=NEW.enrollment_id AND workspace_id=NEW.workspace_id AND sequence_id=NEW.sequence_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Message enrollment workspace mismatch'; END IF;
 IF NEW.lead_id IS DISTINCT FROM e.lead_id OR NEW.contact_id IS DISTINCT FROM e.contact_id THEN RAISE EXCEPTION 'Message recipient mismatch'; END IF;
 SELECT * INTO s FROM public.task_sequence_steps WHERE id=NEW.step_id AND workspace_id=NEW.workspace_id AND sequence_id=NEW.sequence_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Message step workspace mismatch'; END IF;
 IF TG_OP='INSERT' AND (NEW.step_position<>s.position OR NEW.channel::text<>s.channel OR NEW.send_mode<>s.send_mode) THEN RAISE EXCEPTION 'Message step snapshot mismatch'; END IF;
 IF NEW.task_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.tasks WHERE id=NEW.task_id AND workspace_id=NEW.workspace_id AND sequence_id=NEW.sequence_id AND sequence_step_id=NEW.step_id AND sequence_enrollment_id=NEW.enrollment_id) THEN RAISE EXCEPTION 'Message task mismatch'; END IF;
 IF TG_OP='UPDATE' AND row(NEW.id,NEW.workspace_id,NEW.enrollment_id,NEW.sequence_id,NEW.step_id,NEW.step_position,NEW.lead_id,NEW.contact_id,NEW.channel) IS DISTINCT FROM row(OLD.id,OLD.workspace_id,OLD.enrollment_id,OLD.sequence_id,OLD.step_id,OLD.step_position,OLD.lead_id,OLD.contact_id,OLD.channel) THEN RAISE EXCEPTION 'Message identity and step snapshot are immutable'; END IF;
 -- O modo só muda para o modo atual do passo, e só enquanto a mensagem não saiu nem está reservada.
 IF TG_OP='UPDATE' AND NEW.send_mode IS DISTINCT FROM OLD.send_mode
    AND (NEW.send_mode<>s.send_mode OR OLD.sent_at IS NOT NULL OR OLD.claimed_at IS NOT NULL OR OLD.status NOT IN('scheduled','task_created')) THEN
   RAISE EXCEPTION 'Message identity and step snapshot are immutable';
 END IF;
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.sequence_step_sync_pending_logs()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.send_mode IS NOT DISTINCT FROM OLD.send_mode THEN RETURN NEW; END IF;
  UPDATE public.sequence_message_log m
     SET send_mode = NEW.send_mode,
         status = CASE WHEN NEW.send_mode = 'automatic' THEN 'scheduled'::public.sequence_message_status
                       ELSE 'task_created'::public.sequence_message_status END,
         scheduled_at = CASE WHEN NEW.send_mode = 'automatic' THEN public.apply_send_window(t.due_at, m.workspace_id) ELSE t.due_at END,
         error_message = NULL
    FROM public.tasks t, public.task_sequence_enrollments e
   WHERE m.step_id = NEW.id AND m.workspace_id = NEW.workspace_id
     AND t.id = m.task_id AND e.id = m.enrollment_id
     AND e.status = 'active' AND t.status = 'pending' AND t.sequence_stopped_at IS NULL AND t.due_at IS NOT NULL
     AND m.status IN ('scheduled', 'task_created') AND m.claimed_at IS NULL AND m.sent_at IS NULL
     AND m.send_mode <> NEW.send_mode;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.sequence_step_sync_pending_logs() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS sequence_step_sync_pending_logs ON public.task_sequence_steps;
CREATE TRIGGER sequence_step_sync_pending_logs
  AFTER UPDATE OF send_mode ON public.task_sequence_steps
  FOR EACH ROW EXECUTE FUNCTION public.sequence_step_sync_pending_logs();

-- 4. Inscrição: qualquer tarefa pendente da mesma sequência impede nova inscrição (o registo é devolvido como ignorado).
DO $$
DECLARE d text; n text;
BEGIN
  d := pg_get_functiondef('public.task_sequence_enroll(uuid,uuid,text,uuid[],timestamptz)'::regprocedure);
  n := replace(d, 't.status=''pending'' AND t.sequence_stopped_at IS NULL)', 't.status=''pending'')');
  IF n = d THEN RAISE EXCEPTION 'task_sequence_enroll: pending-task clause not found'; END IF;
  EXECUTE n;
END $$;

-- 5. Passo seguinte: não é criado enquanto o registo tiver outra tarefa pendente da mesma sequência.
DO $$
DECLARE d text; n text;
BEGIN
  d := pg_get_functiondef('public.tasks_chain_next_step()'::regprocedure);
  n := replace(d, ' CASE NEW.related_type',
    ' IF EXISTS(SELECT 1 FROM public.tasks t WHERE t.workspace_id=NEW.workspace_id AND t.sequence_id=NEW.sequence_id AND t.related_type=NEW.related_type AND t.related_id=NEW.related_id AND t.status=''pending'' AND t.id<>NEW.id) THEN RETURN NEW; END IF;' || E'\n' || ' CASE NEW.related_type');
  IF n = d THEN RAISE EXCEPTION 'tasks_chain_next_step: anchor not found'; END IF;
  EXECUTE n;
END $$;

-- 6. Parar: tarefas pendentes ficam «cancelled» (nunca apagadas) e mensagens por sair ficam «skipped».
CREATE OR REPLACE FUNCTION public.task_sequence_stop(p_workspace_id uuid, p_related_type text, p_related_id uuid, p_sequence_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tasks uuid[];
BEGIN
 IF auth.uid() IS NULL OR NOT(public.is_workspace_member(auth.uid(),p_workspace_id) OR public.is_super_admin(auth.uid())) THEN RAISE EXCEPTION 'Workspace access denied' USING ERRCODE='42501'; END IF;
 IF NOT public.is_workspace_manager_or_admin(p_workspace_id,auth.uid()) AND NOT(p_related_type='lead' AND EXISTS(SELECT 1 FROM public.leads WHERE id=p_related_id AND workspace_id=p_workspace_id AND assigned_to=auth.uid())) THEN RAISE EXCEPTION 'Lead responsibility or management required' USING ERRCODE='42501'; END IF;
 WITH cancelled AS (
   UPDATE public.tasks SET status='cancelled', sequence_stopped_at=coalesce(sequence_stopped_at,now())
    WHERE workspace_id=p_workspace_id AND related_type=p_related_type AND related_id=p_related_id
      AND (p_sequence_id IS NULL OR sequence_id=p_sequence_id) AND sequence_id IS NOT NULL AND status='pending'
   RETURNING id)
 SELECT coalesce(array_agg(id),ARRAY[]::uuid[]) INTO v_tasks FROM cancelled;
 UPDATE public.task_sequence_enrollments SET status='stopped',stop_reason='manual',stopped_at=now(),next_run_at=NULL WHERE workspace_id=p_workspace_id AND(p_sequence_id IS NULL OR sequence_id=p_sequence_id) AND status IN('active','paused') AND CASE p_related_type WHEN 'lead' THEN lead_id WHEN 'contact' THEN contact_id WHEN 'company' THEN company_id WHEN 'opportunity' THEN opportunity_id END=p_related_id;
 UPDATE public.sequence_message_log SET status='skipped', error_message='Enrollment stopped'
  WHERE workspace_id=p_workspace_id AND task_id=ANY(v_tasks) AND status='scheduled';
 RETURN cardinality(v_tasks);
END $$;

-- 7. Resultado do envio automático: idempotente; uma mensagem que saiu fecha a tarefa pendente
--    mesmo que a inscrição tenha sido parada ou posta em pausa depois do envio (registo «skipped»).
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
  IF l.send_mode <> 'automatic' OR l.claimed_at IS NULL THEN
    RAISE EXCEPTION 'Message is not awaiting an automatic send result';
  END IF;
  -- Repetir a chamada não muda nada.
  IF l.status = 'sent' THEN RETURN jsonb_build_object('state', 'sent', 'task_id', l.task_id, 'already', true); END IF;

  IF NOT coalesce(p_sent, false) THEN
    IF l.status = 'error' THEN RETURN jsonb_build_object('state', 'error', 'already', true); END IF;
    IF l.status <> 'scheduled' THEN RAISE EXCEPTION 'Message is not awaiting an automatic send result'; END IF;
    UPDATE public.sequence_message_log SET status = 'error', failed_at = now(),
           error_message = left(coalesce(nullif(btrim(p_error), ''), 'Erro desconhecido'), 500)
     WHERE id = l.id;
    RETURN jsonb_build_object('state', 'error');
  END IF;

  IF l.status NOT IN ('scheduled', 'skipped') THEN RAISE EXCEPTION 'Message is not awaiting an automatic send result'; END IF;
  IF v_provider_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.sequence_message_log
       WHERE provider = 'whatsapp_pro' AND provider_message_id = v_provider_id AND id <> l.id) THEN
    v_provider_id := NULL;
  END IF;
  -- Só regista o envio: nada é reagendado. Com a inscrição parada ou em pausa o trigger não cria o passo seguinte.
  UPDATE public.sequence_message_log
     SET status = 'sent', sent_at = now(), provider = 'whatsapp_pro', provider_message_id = v_provider_id,
         rendered_body = coalesce(nullif(p_body, ''), rendered_body), error_message = NULL
   WHERE id = l.id;
  UPDATE public.tasks SET status = 'done'
   WHERE id = l.task_id AND workspace_id = l.workspace_id AND status = 'pending';
  RETURN jsonb_build_object('state', 'sent', 'task_id', l.task_id);
END $$;

-- 8. Reconciliação de reservas sem resultado há mais de 15 minutos (sessão interrompida):
--    com mensagem enviada na conversa nos minutos da reserva fecha como enviada; sem essa prova
--    liberta a reserva (até 3 tentativas, depois fica em erro). Nunca reenvia o que já saiu.
--    Reservas anteriores a esta alteração ficam de fora: pertencem à correção de dados existentes.
CREATE OR REPLACE FUNCTION public.sequence_auto_reconcile(p_workspace_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  v_manager boolean;
  l public.sequence_message_log%ROWTYPE;
  v_phones text[];
  v_msg_at timestamptz;
  v_msg_ext text;
  v_closed integer := 0;
  v_released integer := 0;
  v_failed integer := 0;
BEGIN
  IF uid IS NULL OR NOT (public.is_workspace_member(uid, p_workspace_id) OR public.is_super_admin(uid)) THEN
    RAISE EXCEPTION 'Workspace access denied' USING ERRCODE = '42501';
  END IF;
  v_manager := public.is_workspace_manager_or_admin(p_workspace_id, uid);

  FOR l IN
    SELECT m.* FROM public.sequence_message_log m
     WHERE m.workspace_id = p_workspace_id
       AND m.send_mode = 'automatic' AND m.channel = 'whatsapp'
       AND m.status IN ('scheduled', 'skipped')
       AND m.claimed_at IS NOT NULL AND m.sent_at IS NULL
       AND m.claimed_at < now() - interval '15 minutes'
       AND m.claimed_at >= timestamptz '2026-12-17 22:00:00+00'
       AND (v_manager OR m.claimed_by = uid)
     ORDER BY m.claimed_at, m.id
     LIMIT 20
     FOR UPDATE SKIP LOCKED
  LOOP
    BEGIN
      v_phones := ARRAY[]::text[];
      IF l.lead_id IS NOT NULL THEN
        SELECT ARRAY[x.preferred_contact_phone, x.phone] INTO v_phones FROM public.leads x WHERE x.id = l.lead_id;
      ELSIF l.contact_id IS NOT NULL THEN
        SELECT ARRAY[x.whatsapp_number, x.phone] INTO v_phones FROM public.contacts x WHERE x.id = l.contact_id;
      END IF;

      v_msg_at := NULL; v_msg_ext := NULL;
      SELECT coalesce(msg.sent_at, msg.created_at), nullif(btrim(msg.external_message_id), '')
        INTO v_msg_at, v_msg_ext
        FROM public.messages msg
        JOIN public.conversations c ON c.id = msg.conversation_id
       WHERE c.workspace_id = p_workspace_id AND c.channel = 'whatsapp'
         AND msg.direction = 'outbound'
         AND msg.created_at >= l.claimed_at - interval '1 minute'
         AND msg.created_at <= l.claimed_at + interval '15 minutes'
         AND ((l.lead_id IS NOT NULL AND c.lead_id = l.lead_id)
           OR (l.contact_id IS NOT NULL AND c.contact_id = l.contact_id)
           OR EXISTS (SELECT 1 FROM unnest(coalesce(v_phones, ARRAY[]::text[])) p(phone)
                       WHERE length(regexp_replace(coalesce(p.phone, ''), '\D', '', 'g')) >= 9
                         AND right(regexp_replace(coalesce(c.external_thread_id, ''), '\D', '', 'g'), 9)
                           = right(regexp_replace(p.phone, '\D', '', 'g'), 9)))
       ORDER BY msg.created_at
       LIMIT 1;

      IF v_msg_at IS NOT NULL THEN
        IF v_msg_ext IS NOT NULL AND EXISTS (SELECT 1 FROM public.sequence_message_log
             WHERE provider = 'whatsapp_pro' AND provider_message_id = v_msg_ext AND id <> l.id) THEN
          v_msg_ext := NULL;
        END IF;
        UPDATE public.sequence_message_log
           SET status = 'sent', sent_at = v_msg_at, provider = 'whatsapp_pro', provider_message_id = v_msg_ext, error_message = NULL
         WHERE id = l.id;
        UPDATE public.tasks SET status = 'done'
         WHERE id = l.task_id AND workspace_id = l.workspace_id AND status = 'pending';
        v_closed := v_closed + 1;
      ELSIF l.status = 'scheduled' AND l.attempt_count >= 3 THEN
        UPDATE public.sequence_message_log SET status = 'error', failed_at = now(),
               error_message = 'Não enviada: três tentativas sem resultado registado. Veja a conversa e trate à mão.'
         WHERE id = l.id;
        v_failed := v_failed + 1;
      ELSE
        -- Sem prova de envio: liberta a reserva. Uma mensagem «scheduled» volta à fila; uma «skipped» fica como está.
        UPDATE public.sequence_message_log SET claimed_at = NULL, claimed_by = NULL WHERE id = l.id;
        v_released := v_released + 1;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      v_failed := v_failed + 1;
      RAISE WARNING 'sequence_auto_reconcile failed for % (SQLSTATE %)', l.id, SQLSTATE;
    END;
  END LOOP;

  RETURN jsonb_build_object('closed', v_closed, 'released', v_released, 'failed', v_failed);
END $$;
REVOKE ALL ON FUNCTION public.sequence_auto_reconcile(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sequence_auto_reconcile(uuid) TO authenticated, service_role;