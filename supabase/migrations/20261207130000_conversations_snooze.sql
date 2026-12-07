-- Adiar conversas na Caixa de Entrada.
-- snoozed_until: até quando a conversa fica fora da lista principal.
-- snoozed_at: quando foi adiada; uma mensagem do cliente depois deste momento
-- «acorda» a conversa (regra avaliada na aplicação, sem tarefas agendadas).
-- Colunas opcionais: nada muda nas conversas existentes.

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS snoozed_until timestamptz,
  ADD COLUMN IF NOT EXISTS snoozed_at timestamptz;

CREATE INDEX IF NOT EXISTS conversations_workspace_snoozed_until_idx
  ON public.conversations (workspace_id, snoozed_until)
  WHERE snoozed_until IS NOT NULL;

NOTIFY pgrst, 'reload schema';
