-- Chat do site na Caixa de entrada.
-- A função chat-widget passa a copiar as mensagens do widget para conversations/messages (canal
-- `web_widget`, channel_metadata.source = 'website_widget'). Aqui:
--   1. a ligação entre a conversa do widget e a conversa da Caixa de entrada;
--   2. o momento em que uma pessoa da equipa respondeu (a IA cala-se durante 2 horas);
--   3. o gatilho que devolve ao visitante a resposta escrita na Caixa de entrada.

ALTER TABLE public.widget_conversations
  ADD COLUMN IF NOT EXISTS inbox_conversation_id uuid REFERENCES public.conversations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS human_takeover_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_widget_conversations_inbox_conversation
  ON public.widget_conversations(inbox_conversation_id) WHERE inbox_conversation_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_widget_messages_conversation_created
  ON public.widget_messages(conversation_id, created_at);

-- Resposta de uma pessoa (sender_id preenchido) numa conversa do chat do site → widget_messages.
-- As respostas automáticas são copiadas pela função sem sender_id, por isso não voltam ao widget.
-- Nunca bloqueia a gravação da mensagem na Caixa de entrada.
CREATE OR REPLACE FUNCTION public.messages_web_widget_reply()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv record;
  v_widget_conv_id uuid;
BEGIN
  IF NEW.direction IS DISTINCT FROM 'outbound' OR NEW.sender_id IS NULL OR coalesce(btrim(NEW.content), '') = '' THEN
    RETURN NEW;
  END IF;

  SELECT c.workspace_id, c.channel, c.channel_metadata INTO v_conv
  FROM public.conversations c WHERE c.id = NEW.conversation_id;

  IF v_conv IS NULL OR v_conv.channel <> 'web_widget'
     OR coalesce(v_conv.channel_metadata->>'source', '') <> 'website_widget' THEN
    RETURN NEW;
  END IF;

  BEGIN
    -- A conversa do widget tem de apontar para esta conversa e ser do mesmo workspace.
    SELECT wc.id INTO v_widget_conv_id
    FROM public.widget_conversations wc
    WHERE wc.inbox_conversation_id = NEW.conversation_id
      AND wc.workspace_id = v_conv.workspace_id
    ORDER BY wc.created_at DESC
    LIMIT 1;

    IF v_widget_conv_id IS NULL THEN
      RETURN NEW;
    END IF;

    INSERT INTO public.widget_messages (conversation_id, role, content)
    VALUES (v_widget_conv_id, 'assistant', left(NEW.content, 4000));

    UPDATE public.widget_conversations
    SET human_takeover_at = now(), last_message_at = now()
    WHERE id = v_widget_conv_id;
  EXCEPTION WHEN others THEN
    RAISE WARNING 'messages_web_widget_reply: %', SQLSTATE;
  END;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.messages_web_widget_reply() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS messages_web_widget_reply ON public.messages;
CREATE TRIGGER messages_web_widget_reply
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.messages_web_widget_reply();
