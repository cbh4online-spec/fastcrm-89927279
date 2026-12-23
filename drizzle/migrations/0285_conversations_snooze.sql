-- Adiar conversas na Caixa de Entrada.
-- snoozed_until: até quando a conversa fica fora da lista principal.
-- snoozed_at: quando foi adiada. Uma mensagem do cliente «acorda» a conversa: o gatilho
-- abaixo limpa o adiamento, e a aplicação aplica a mesma regra enquanto a lista não refresca.
-- Colunas opcionais: nada muda nas conversas existentes.

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS snoozed_until timestamptz,
  ADD COLUMN IF NOT EXISTS snoozed_at timestamptz;

CREATE INDEX IF NOT EXISTS conversations_workspace_snoozed_until_idx
  ON public.conversations (workspace_id, snoozed_until)
  WHERE snoozed_until IS NOT NULL;

-- Uma mensagem do cliente retira o adiamento de vez: sem isto, a resposta seguinte
-- da equipa voltaria a esconder a conversa até à hora antiga.
-- Nunca bloqueia a gravação da mensagem.
CREATE OR REPLACE FUNCTION public.conversations_clear_snooze_on_inbound()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.direction = 'inbound' AND NEW.conversation_id IS NOT NULL THEN
    BEGIN
      UPDATE public.conversations
         SET snoozed_until = NULL, snoozed_at = NULL
       WHERE id = NEW.conversation_id
         AND snoozed_until IS NOT NULL;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.conversations_clear_snooze_on_inbound() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS messages_clear_conversation_snooze ON public.messages;
CREATE TRIGGER messages_clear_conversation_snooze
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.conversations_clear_snooze_on_inbound();

NOTIFY pgrst, 'reload schema';
