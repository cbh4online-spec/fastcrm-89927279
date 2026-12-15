# src/lib/whatsapp
- Inbox composer scheduling (WhatsApp, text only, groups included) saves rows with `metadata.source = "inbox"` + `conversation_id`; `scheduledRowRoute` sends them through the inbox `useSendMessage` path inside `ScheduledWhatsAppDispatcher`, same claim/never-retry rules.
