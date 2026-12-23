-- Fila de envio WhatsApp: destino de grupo e resposta (citação) a uma mensagem.
-- Só acrescenta colunas; as linhas existentes ficam como estavam, com target_type preenchido.

ALTER TABLE public.whatsapp_scheduled_messages
  ADD COLUMN IF NOT EXISTS target_type text NOT NULL DEFAULT 'lead',
  ADD COLUMN IF NOT EXISTS group_id text,
  ADD COLUMN IF NOT EXISTS reply_to_message_id text;

COMMENT ON COLUMN public.whatsapp_scheduled_messages.target_type IS 'Destino da mensagem: contact, lead ou group.';
COMMENT ON COLUMN public.whatsapp_scheduled_messages.group_id IS 'ID do grupo WhatsApp (termina em -group) quando target_type = group.';
COMMENT ON COLUMN public.whatsapp_scheduled_messages.reply_to_message_id IS 'messageId da Z-API (messages.external_message_id) da mensagem a citar.';

-- Preenche o tipo nas linhas atuais sem tocar em mais nada (nem updated_at, nem o estado).
ALTER TABLE public.whatsapp_scheduled_messages DISABLE TRIGGER trg_wa_scheduled_updated_at;
ALTER TABLE public.whatsapp_scheduled_messages DISABLE TRIGGER whatsapp_scheduled_contact_pause;
UPDATE public.whatsapp_scheduled_messages
   SET target_type = 'contact'
 WHERE contact_id IS NOT NULL AND lead_id IS NULL AND target_type = 'lead';
ALTER TABLE public.whatsapp_scheduled_messages ENABLE TRIGGER trg_wa_scheduled_updated_at;
ALTER TABLE public.whatsapp_scheduled_messages ENABLE TRIGGER whatsapp_scheduled_contact_pause;

ALTER TABLE public.whatsapp_scheduled_messages
  ADD CONSTRAINT whatsapp_scheduled_messages_target_type_check
    CHECK (target_type IN ('contact', 'lead', 'group')),
  ADD CONSTRAINT whatsapp_scheduled_messages_group_target_check
    CHECK (
      CASE WHEN target_type = 'group' THEN
        group_id IS NOT NULL
        AND group_id LIKE '%_-group'
        AND length(group_id) <= 120
        AND to_phone = group_id
        AND lead_id IS NULL
        AND contact_id IS NULL
      ELSE group_id IS NULL END
    ),
  ADD CONSTRAINT whatsapp_scheduled_messages_reply_to_check
    CHECK (reply_to_message_id IS NULL OR (btrim(reply_to_message_id) <> '' AND length(reply_to_message_id) <= 200));

CREATE INDEX IF NOT EXISTS idx_wa_scheduled_group
  ON public.whatsapp_scheduled_messages (workspace_id, group_id, status)
  WHERE group_id IS NOT NULL;

-- O grupo tem de pertencer ao workspace: grupo sincronizado ou conversa de grupo desse workspace.
CREATE OR REPLACE FUNCTION public.whatsapp_group_in_workspace(p_workspace uuid, p_group_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p_workspace IS NOT NULL
     AND p_group_id IS NOT NULL
     AND public.is_workspace_member(auth.uid(), p_workspace)
     AND (
       EXISTS (
         SELECT 1 FROM public.whatsapp_zapi_groups g
          WHERE g.workspace_id = p_workspace
            AND g.group_id IN (p_group_id, regexp_replace(p_group_id, '-group$', ''))
       )
       OR EXISTS (
         SELECT 1 FROM public.conversations c
          WHERE c.workspace_id = p_workspace
            AND c.channel = 'whatsapp'
            AND c.external_thread_id = p_group_id
            AND c.channel_metadata->>'is_group' = 'true'
       )
     );
$$;

REVOKE EXECUTE ON FUNCTION public.whatsapp_group_in_workspace(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.whatsapp_group_in_workspace(uuid, text) TO authenticated, service_role;

-- Mesmas regras por workspace; uma linha de grupo só entra (ou é alterada) para um grupo do próprio workspace.
-- TO authenticated: visitantes sem sessão nunca passaram em is_workspace_member(auth.uid(), ...).
ALTER POLICY wa_sched_insert_members ON public.whatsapp_scheduled_messages
  TO authenticated
  WITH CHECK (
    public.is_workspace_member(auth.uid(), workspace_id)
    AND created_by = auth.uid()
    AND (target_type <> 'group' OR public.whatsapp_group_in_workspace(workspace_id, group_id))
  );

ALTER POLICY wa_sched_update_members ON public.whatsapp_scheduled_messages
  TO authenticated
  WITH CHECK (
    public.is_workspace_member(auth.uid(), workspace_id)
    AND (target_type <> 'group' OR public.whatsapp_group_in_workspace(workspace_id, group_id))
  );