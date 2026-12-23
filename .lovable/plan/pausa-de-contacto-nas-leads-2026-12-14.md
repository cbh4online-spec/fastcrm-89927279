# Pausa de contacto nas leads

## Diagnóstico (estado atual confirmado)
- Etiquetas: coluna `leads.tags` (array de texto), sincronizada pelo gatilho `trg_leads_tags_sync`. Existem hoje as etiquetas «não tem interesse», «sem interesse» e «não contactar»; 9 leads já têm «não tem interesse»/«não contactar».
- Resultado «sem interesse»: `not_interested` em `src/lib/leads/nextStep.ts` (barra «Próximo passo» e MCP `record_lead_outcome`), que já para sequências e altera o estado da lead.
- Sequências: `task_sequence_enrollments` (status, stop_reason, stopped_at), `sequence_message_log`, funções `task_sequence_stop`, `sequence_auto_claim_next`, `sequence_auto_finish`.
- Fila WhatsApp: `whatsapp_scheduled_messages` (lead_id, to_phone, status), enviada pelo `ScheduledWhatsAppDispatcher` e lembretes de agendamento.
- Oposições: `whatsapp_optouts` (phone, reason, source) e `register_whatsapp_optout` — não serão alterados.
- Mensagens recebidas: tabela `messages` com gatilhos como `trg_sdr_stop_on_inbound` e `messages_lead_first_contact`.
- Campanhas de email: `marketing_campaigns_claim_due` + `marketing-send-campaign`.

## O que muda
1. Migração: novas colunas em `leads` — `contact_paused` (sim/não, por omissão não), `contact_paused_reason`, `contact_paused_at`, `contact_paused_by`, `contact_pause_lifted_at`, `contact_pause_hard` (verdadeiro quando é «não contactar»). As políticas RLS existentes de `leads` cobrem estas colunas; nada é aberto a mais.
2. Função `lead_apply_contact_pause(lead, motivo, hard)` (SECURITY DEFINER, `search_path=public`, verifica pertença ao workspace salvo service role):
   - marca a pausa na lead;
   - para todas as inscrições ativas da lead (`task_sequence_stop`, motivo `contact_pause`);
   - cancela as mensagens pendentes da fila para a lead e para as variantes do número (`status='cancelled'`, `metadata.cancel_reason='contact_pause'`), sem apagar nada;
   - regista em `activity_logs`.
3. Gatilho em `leads` (após inserir/atualizar `tags`): quando entra «não tem interesse» ou «sem interesse» → pausa normal; «não contactar» → pausa total. Retirar a etiqueta não levanta a pausa sozinha (só a mensagem recebida, nos casos normais).
4. Resultado «sem interesse»: o gatilho existente de estado/nota não é fiável para detetar o resultado, por isso a barra «Próximo passo» e o MCP `record_lead_outcome` passam a chamar `lead_apply_contact_pause` (só a lógica, sem mudar a interface).
5. Bloqueio de envios automáticos com a pausa ativa:
   - `sequence_auto_claim_next` salta inscrições de leads em pausa;
   - o pedido de reserva da fila (`metadata.browser_state`) e o envio de lembretes recusam leads em pausa (verificação no servidor por função `lead_contact_blocked(lead_id, phone)`);
   - `marketing_campaigns`: destinatários com lead em pausa são excluídos na seleção de envio.
   - O envio manual continua permitido (o aviso fica para outra fase).
6. Levantamento automático: gatilho em `messages` (inbound, com lead ligada por conversa ou número pelos últimos 9 dígitos, como `leads_pending_by_phone`): se a pausa está ativa e não é total → `contact_paused=false`, `contact_pause_lifted_at=now()`, registo em `activity_logs`. Sequências não são retomadas. Pausas totais e oposições mantêm-se.
7. Leads existentes: a migração aplica a regra às leads que já têm as etiquetas (para sequências e cancela fila).

## Critérios de aceitação (a verificar no fim)
- Etiqueta «não tem interesse» numa lead de teste com sequência ativa e mensagem em fila → inscrição `stopped`, mensagem `cancelled`.
- `sequence_auto_claim_next` não devolve passo para essa lead.
- Inserir mensagem inbound → pausa desativada com `contact_pause_lifted_at` preenchido; com «não contactar» continua ativa.
- Testes unitários para as regras de etiqueta → tipo de pausa.

## Detalhes técnicos
- Ficheiros previstos: nova migração em `drizzle/migrations/`, `src/lib/leads/nextStep.ts` (efeito), `src/lib/mcp/...record_lead_outcome`, novo `src/lib/leads/contactPause.ts` (regras de etiqueta, espelhadas no SQL) e teste em `src/test/leads/`. Regenerar tipos. Regra nova em AGENTS.md.
- Comparação de etiquetas sem maiúsculas/acentos.

## Pontos por validar
- Considero «sem interesse» (etiqueta já existente) igual a «não tem interesse».
