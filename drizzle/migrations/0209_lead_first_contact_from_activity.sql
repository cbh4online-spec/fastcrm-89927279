-- Primeiro contacto a partir da atividade da ficha
-- Uma mensagem WhatsApp enviada (FastCRM WhatsApp, GHL ou envio assistido confirmado),
-- um email enviado ou uma chamada feita a partir da ficha da lead passam a contar como resposta:
--   • leads.first_contacted_at fica com a hora do envio (se ainda vazio);
--   • a lead sai de «Novo» para «Em Progresso» e deixa de estar «por abrir»;
--   • a tarefa automática «Responder ao lead Meta: …» pendente fica concluída.
-- Nunca bloqueia o registo da atividade.

CREATE OR REPLACE FUNCTION public.lead_first_contact_from_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.entity_type <> 'lead' OR NEW.activity_type NOT IN ('message_sent', 'email_sent', 'call_made') THEN
    RETURN NEW;
  END IF;
  BEGIN
    UPDATE public.leads l
       SET first_contacted_at = COALESCE(l.first_contacted_at, NEW.created_at, now()),
           status = CASE WHEN l.status::text = 'new' THEN 'in_progress' ELSE l.status END,
           awaiting_open = false
     WHERE l.id::text = NEW.entity_id::text
       AND l.workspace_id = NEW.workspace_id
       AND (l.first_contacted_at IS NULL OR l.status::text = 'new' OR l.awaiting_open);

    UPDATE public.tasks t
       SET status = 'done', updated_at = now()
     WHERE t.workspace_id = NEW.workspace_id
       AND t.related_type = 'lead'
       AND t.related_id::text = NEW.entity_id::text
       AND t.status = 'pending'
       AND t.title LIKE 'Responder ao lead Meta:%';
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'lead_first_contact_from_activity: %', SQLERRM;
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS entity_activities_lead_first_contact ON public.entity_activities;
CREATE TRIGGER entity_activities_lead_first_contact
  AFTER INSERT ON public.entity_activities
  FOR EACH ROW EXECUTE FUNCTION public.lead_first_contact_from_activity();

-- Recupera as leads dos últimos 30 dias que já tiveram resposta registada na atividade.
WITH firsts AS (
  SELECT a.workspace_id, a.entity_id::text AS lead_id, min(a.created_at) AS at
    FROM public.entity_activities a
   WHERE a.entity_type = 'lead'
     AND a.activity_type IN ('message_sent', 'email_sent', 'call_made')
     AND a.created_at > now() - interval '30 days'
   GROUP BY 1, 2
)
UPDATE public.leads l
   SET first_contacted_at = COALESCE(l.first_contacted_at, f.at),
       status = CASE WHEN l.status::text = 'new' THEN 'in_progress' ELSE l.status END,
       awaiting_open = false
  FROM firsts f
 WHERE l.id::text = f.lead_id
   AND l.workspace_id = f.workspace_id
   AND l.created_at <= f.at
   AND (l.first_contacted_at IS NULL OR l.status::text = 'new');

UPDATE public.tasks t
   SET status = 'done', updated_at = now()
  FROM public.leads l
 WHERE t.related_type = 'lead'
   AND t.related_id::text = l.id::text
   AND t.workspace_id = l.workspace_id
   AND t.status = 'pending'
   AND t.title LIKE 'Responder ao lead Meta:%'
   AND l.first_contacted_at IS NOT NULL
   AND EXISTS (SELECT 1 FROM public.entity_activities a
                WHERE a.entity_type = 'lead' AND a.entity_id::text = l.id::text
                  AND a.activity_type IN ('message_sent', 'email_sent', 'call_made'));
