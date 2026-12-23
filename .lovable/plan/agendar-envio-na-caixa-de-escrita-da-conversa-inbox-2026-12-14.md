# Agendar envio na caixa de escrita da conversa (Inbox)

## Objetivo
Na conversa aberta na Inbox (conversas privadas e grupos de WhatsApp), poder escrever a mensagem e escolher data e hora de saída, em vez de enviar logo.

## O que o utilizador vê
- Ao lado do botão de enviar, um botão com relógio «Agendar envio» (o botão «Agendamento» atual continua a inserir o link de marcação, sem mudanças).
- Abre um pequeno painel com data e hora (sugestão: amanhã às 9h00), o texto da mensagem pré-visualizado e o botão «Agendar».
- Mesmas regras do agendamento que já existe no diálogo «Enviar WhatsApp»: só entre as 8h00 e as 22h00 de Lisboa, mínimo 2 minutos à frente, máximo 60 dias.
- Depois de agendar: a caixa de escrita fica vazia e aparece, por cima dela, a faixa «1 mensagem agendada para <dia> às <hora>» com «Cancelar».
- Aviso claro: a mensagem sai quando o FastCRM estiver aberto num separador (como os restantes agendamentos); se passar mais de um dia, não é enviada sozinha.
- Lead em pausa de contacto: a confirmação «Enviar mesmo assim» aparece também ao agendar.
- Só texto nesta versão (anexos e áudio continuam só em envio imediato; o botão fica desativado com anexos).

## Regras de segurança (iguais ao envio manual)
- Guardada em `whatsapp_scheduled_messages` com `metadata.dispatch = "browser"`, enviada só pelo `ScheduledWhatsAppDispatcher`, na sessão do autor, pelo mesmo caminho do envio manual; reservada antes de enviar e nunca repetida automaticamente.
- Opt-out verificado no momento da saída; grupos passam pelas mesmas verificações de grupo do envio manual.

## Detalhes técnicos
- `src/lib/whatsapp/scheduledSend.ts`: reutilizar `defaultScheduleSlot`, `validateScheduleSlot`, `lisbonDateTimeToIso`.
- Novo `src/components/inbox/ScheduleSendPopover.tsx` (Popover + inputs data/hora do design system) e faixa `ConversationScheduledBanner.tsx` (lista pendentes por `conversation_id`, cancelar via `useCancelScheduledMessage`).
- `ConversationDetail.tsx`: botão junto ao enviar; insere via `useScheduleWhatsAppMessage` com `conversation_id`, `to_phone` (número da conversa ou id do grupo), `metadata.entity_type/entity_id` quando a conversa tem lead/contacto, `metadata.source = "inbox"`.
- `ScheduledWhatsAppDispatcher.tsx`: hoje exige ficha (lead/contacto) e telefone; aceitar também linhas com `conversation_id` sem ficha (grupos e conversas sem ficha), enviando com `conversationId` e sem opt-out por telefone para grupos; mantém a reserva e o «nunca repetir».
- Testes: regra de que uma linha da inbox sem ficha é aceite pelo dispatcher e uma linha sem ficha nem conversa continua recusada.
- Sem migrações (a tabela já tem `conversation_id`).

## Critérios de aceitação
- Agendar numa conversa privada e num grupo cria um agendamento pendente visível na faixa.
- À hora marcada, com o FastCRM aberto, a mensagem sai uma única vez e aparece na conversa.
- Cancelar antes da hora impede o envio.
- Hora fora de 8h–22h ou no passado mostra o erro e não agenda.
