-- Emails para validar.
-- Rascunhos de email individuais (por exemplo, preparados pelo conector) que ficam à espera
-- de uma pessoa os rever e enviar. Nada aqui envia: o envio é sempre o clique da pessoa em
-- «Aprovar e enviar», pelo mesmo caminho de um email escrito à mão (email-send).
-- Tabela nova: nada muda nos emails, campanhas ou conversas existentes.

CREATE TABLE IF NOT EXISTS public.email_review_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES public.leads(id) ON DELETE CASCADE,
  contact_id uuid REFERENCES public.contacts(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  to_email text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sending', 'sent', 'failed', 'cancelled')),
  source text NOT NULL DEFAULT 'mcp',
  created_by uuid NOT NULL DEFAULT auth.uid(),
  sent_by uuid,
  sent_at timestamptz,
  conversation_id uuid REFERENCES public.conversations(id) ON DELETE SET NULL,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT email_review_queue_one_target CHECK (num_nonnulls(lead_id, contact_id) = 1),
  CONSTRAINT email_review_queue_subject_len CHECK (char_length(subject) BETWEEN 1 AND 200),
  CONSTRAINT email_review_queue_body_len CHECK (char_length(body) BETWEEN 1 AND 10000)
);

CREATE INDEX IF NOT EXISTS email_review_queue_workspace_status_idx
  ON public.email_review_queue (workspace_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS email_review_queue_lead_idx
  ON public.email_review_queue (lead_id) WHERE lead_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS email_review_queue_contact_idx
  ON public.email_review_queue (contact_id) WHERE contact_id IS NOT NULL;

-- Um só email por validar com o mesmo assunto para o mesmo destinatário:
-- repetir o pedido não cria um segundo rascunho.
CREATE UNIQUE INDEX IF NOT EXISTS email_review_queue_pending_unique
  ON public.email_review_queue (workspace_id, lower(to_email), subject)
  WHERE status IN ('pending', 'sending');

DROP TRIGGER IF EXISTS email_review_queue_set_updated_at ON public.email_review_queue;
CREATE TRIGGER email_review_queue_set_updated_at
  BEFORE UPDATE ON public.email_review_queue
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.email_review_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS email_review_queue_select ON public.email_review_queue;
CREATE POLICY email_review_queue_select ON public.email_review_queue
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()));

DROP POLICY IF EXISTS email_review_queue_insert ON public.email_review_queue;
CREATE POLICY email_review_queue_insert ON public.email_review_queue
  FOR INSERT TO authenticated
  WITH CHECK (
    workspace_id IN (SELECT public.get_user_workspace_ids())
    AND created_by = (SELECT auth.uid())
    AND status = 'pending'
  );

DROP POLICY IF EXISTS email_review_queue_update ON public.email_review_queue;
CREATE POLICY email_review_queue_update ON public.email_review_queue
  FOR UPDATE TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()))
  WITH CHECK (workspace_id IN (SELECT public.get_user_workspace_ids()));

-- Sem política de DELETE: um rascunho é cancelado (status), nunca apagado, para ficar o registo.
REVOKE ALL ON public.email_review_queue FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.email_review_queue TO authenticated;
