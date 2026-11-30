-- Primeiro contacto detetado automaticamente
-- Conta como resposta à lead, venha de onde vier:
--   • atividade da ficha: mensagem WhatsApp (FastCRM, GHL, envio assistido confirmado), email enviado, chamada registada;
--   • mensagem enviada numa conversa (Inbox, email do CRM, WhatsApp Z-API — incluindo as enviadas
--     diretamente no telemóvel ligado ao FastCRM), ligada à lead ou com o mesmo número de telefone;
--   • chamada CloudTalk feita para a lead.
-- Efeito (lead_register_first_contact): first_contacted_at (se vazio), «Novo» → «Em Progresso»,
-- deixa de estar «por abrir» e a tarefa automática «Responder ao lead Meta: …» fica concluída (done).
-- Nunca bloqueia o registo da mensagem, atividade ou chamada.

CREATE OR REPLACE FUNCTION public.lead_register_first_contact(p_workspace uuid, p_lead uuid, p_at timestamptz)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_workspace IS NULL OR p_lead IS NULL THEN RETURN; END IF;
  UPDATE public.leads l
     SET first_contacted_at = COALESCE(l.first_contacted_at, p_at, now()),
         status = CASE WHEN l.status::text = 'new' THEN 'in_progress' ELSE l.status END,
         awaiting_open = false
   WHERE l.id = p_lead
     AND l.workspace_id = p_workspace
     AND l.created_at <= COALESCE(p_at, now()) + interval '1 minute'
     AND (l.first_contacted_at IS NULL OR l.status::text = 'new' OR l.awaiting_open);
  IF FOUND THEN
    UPDATE public.tasks t
       SET status = 'done', updated_at = now()
     WHERE t.workspace_id = p_workspace
       AND t.related_type = 'lead'
       AND t.related_id::text = p_lead::text
       AND t.status = 'pending'
       AND t.title LIKE 'Responder ao lead Meta:%';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.lead_register_first_contact(uuid, uuid, timestamptz) FROM PUBLIC, anon, authenticated;

-- Leads ainda por contactar (últimos 90 dias) com este número (compara os últimos 9 dígitos).
CREATE OR REPLACE FUNCTION public.leads_pending_by_phone(p_workspace uuid, p_phone text)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT l.id
    FROM public.leads l
   WHERE l.workspace_id = p_workspace
     AND length(regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g')) >= 9
     AND l.phone IS NOT NULL
     AND l.created_at > now() - interval '90 days'
     AND (l.first_contacted_at IS NULL OR l.status::text = 'new')
     AND right(regexp_replace(l.phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9);
$$;
REVOKE ALL ON FUNCTION public.leads_pending_by_phone(uuid, text) FROM PUBLIC, anon, authenticated;

-- 1) Atividade da ficha
CREATE OR REPLACE FUNCTION public.lead_first_contact_from_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.entity_type = 'lead' AND NEW.activity_type IN ('message_sent', 'email_sent', 'call_made') THEN
    BEGIN
      PERFORM public.lead_register_first_contact(NEW.workspace_id, NEW.entity_id::uuid, NEW.created_at);
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'lead_first_contact_from_activity: %', SQLERRM;
    END;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS entity_activities_lead_first_contact ON public.entity_activities;
CREATE TRIGGER entity_activities_lead_first_contact
  AFTER INSERT ON public.entity_activities
  FOR EACH ROW EXECUTE FUNCTION public.lead_first_contact_from_activity();

-- 2) Mensagem enviada numa conversa
CREATE OR REPLACE FUNCTION public.lead_first_contact_from_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv record;
  v_lead uuid;
  v_at timestamptz := COALESCE(NEW.sent_at, NEW.created_at, now());
BEGIN
  IF COALESCE(NEW.direction::text, '') <> 'outbound' THEN RETURN NEW; END IF;
  BEGIN
    SELECT c.id, c.workspace_id, c.channel::text AS channel, c.lead_id, c.channel_metadata
      INTO v_conv FROM public.conversations c WHERE c.id = NEW.conversation_id;
    IF NOT FOUND THEN RETURN NEW; END IF;

    IF v_conv.lead_id IS NOT NULL THEN
      PERFORM public.lead_register_first_contact(v_conv.workspace_id, v_conv.lead_id, v_at);
    ELSIF v_conv.channel = 'whatsapp' THEN
      FOR v_lead IN SELECT * FROM public.leads_pending_by_phone(v_conv.workspace_id, v_conv.channel_metadata ->> 'phone') LOOP
        PERFORM public.lead_register_first_contact(v_conv.workspace_id, v_lead, v_at);
      END LOOP;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'lead_first_contact_from_message: %', SQLERRM;
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS messages_lead_first_contact ON public.messages;
CREATE TRIGGER messages_lead_first_contact
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.lead_first_contact_from_message();

-- 3) Chamada CloudTalk feita para a lead
CREATE OR REPLACE FUNCTION public.lead_first_contact_from_call()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lead uuid;
  v_at timestamptz := COALESCE(NEW.started_at, NEW.created_at, now());
BEGIN
  IF lower(COALESCE(NEW.direction::text, '')) NOT IN ('outbound', 'outgoing') THEN RETURN NEW; END IF;
  BEGIN
    IF NEW.lead_id IS NOT NULL THEN
      PERFORM public.lead_register_first_contact(NEW.workspace_id, NEW.lead_id, v_at);
    ELSE
      FOR v_lead IN SELECT * FROM public.leads_pending_by_phone(NEW.workspace_id, NEW.external_number) LOOP
        PERFORM public.lead_register_first_contact(NEW.workspace_id, v_lead, v_at);
      END LOOP;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'lead_first_contact_from_call: %', SQLERRM;
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS cloudtalk_calls_lead_first_contact ON public.cloudtalk_calls;
CREATE TRIGGER cloudtalk_calls_lead_first_contact
  AFTER INSERT ON public.cloudtalk_calls
  FOR EACH ROW EXECUTE FUNCTION public.lead_first_contact_from_call();

-- Recuperação: leads dos últimos 30 dias que já tiveram resposta.
DO $$
DECLARE r record; v_lead uuid;
BEGIN
  FOR r IN
    SELECT a.workspace_id, a.entity_id::text AS lead_id, min(a.created_at) AS at
      FROM public.entity_activities a
     WHERE a.entity_type = 'lead' AND a.activity_type IN ('message_sent', 'email_sent', 'call_made')
       AND a.created_at > now() - interval '30 days'
     GROUP BY 1, 2
  LOOP
    BEGIN PERFORM public.lead_register_first_contact(r.workspace_id, r.lead_id::uuid, r.at);
    EXCEPTION WHEN OTHERS THEN NULL; END;
  END LOOP;

  FOR r IN
    SELECT c.workspace_id, c.lead_id, c.channel::text AS channel, c.channel_metadata ->> 'phone' AS phone,
           min(COALESCE(m.sent_at, m.created_at)) AS at
      FROM public.messages m JOIN public.conversations c ON c.id = m.conversation_id
     WHERE m.direction::text = 'outbound' AND m.created_at > now() - interval '30 days'
       AND (c.lead_id IS NOT NULL OR c.channel::text = 'whatsapp')
     GROUP BY 1, 2, 3, 4
  LOOP
    BEGIN
      IF r.lead_id IS NOT NULL THEN
        PERFORM public.lead_register_first_contact(r.workspace_id, r.lead_id, r.at);
      ELSE
        FOR v_lead IN SELECT * FROM public.leads_pending_by_phone(r.workspace_id, r.phone) LOOP
          PERFORM public.lead_register_first_contact(r.workspace_id, v_lead, r.at);
        END LOOP;
      END IF;
    EXCEPTION WHEN OTHERS THEN NULL; END;
  END LOOP;

  FOR r IN
    SELECT k.workspace_id, k.lead_id, k.external_number, min(COALESCE(k.started_at, k.created_at)) AS at
      FROM public.cloudtalk_calls k
     WHERE lower(COALESCE(k.direction::text, '')) IN ('outbound', 'outgoing') AND k.created_at > now() - interval '30 days'
     GROUP BY 1, 2, 3
  LOOP
    BEGIN
      IF r.lead_id IS NOT NULL THEN
        PERFORM public.lead_register_first_contact(r.workspace_id, r.lead_id, r.at);
      ELSE
        FOR v_lead IN SELECT * FROM public.leads_pending_by_phone(r.workspace_id, r.external_number) LOOP
          PERFORM public.lead_register_first_contact(r.workspace_id, v_lead, r.at);
        END LOOP;
      END IF;
    EXCEPTION WHEN OTHERS THEN NULL; END;
  END LOOP;
END $$;
