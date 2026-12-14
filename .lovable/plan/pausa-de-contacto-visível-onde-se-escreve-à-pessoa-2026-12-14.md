# Pausa de contacto visível onde se escreve à pessoa

## Objetivo
Mostrar a pausa de contacto (colunas `leads.contact_paused`, `contact_paused_reason`, `contact_paused_at`, `contact_pause_hard`, `contact_pause_lifted_at`, já existentes) em todos os pontos de escrita, sem mudar a lógica de envio nem tabelas.

## O que o utilizador vê
- **Ficha da lead**: faixa de aviso no topo — ícone + título «Sem interesse. Não contactar até a pessoa escrever.», motivo e data (Lisboa). Com «não contactar»: título «Não contactar.» (bloqueio total, não se levanta sozinho).
- **Conversa de WhatsApp**: a mesma faixa por cima da caixa de escrita, quando a conversa está ligada a uma lead em pausa.
- **Listas** (leads, tarefas, conversas à espera de resposta): selo «Sem interesse» (ou «Não contactar») com ícone junto ao nome.
- **Envio manual**: ao carregar em enviar numa lead em pausa abre uma confirmação com o motivo, botões «Cancelar» (foco por omissão) e «Enviar mesmo assim». Cancelar mantém o texto escrito.
- **Pausa levantada**: na ficha, nota discreta «Voltou a escrever a <data>. Pausa levantada.» quando `contact_pause_lifted_at` existe e a lead já não está em pausa.
- Nunca só cor: ícone + texto em todos os casos; faixa com `role="status"`; mobile-first (texto quebra, sem cortes).

## Componentes partilhados (novos)
- `src/lib/leads/contactPauseDisplay.ts` — regras puras: estado (`none` | `soft` | `hard` | `lifted`), textos e data formatada. Com testes.
- `src/components/leads/ContactPauseBanner.tsx` — faixa (usa `Alert` existente).
- `src/components/leads/ContactPauseBadge.tsx` — selo (usa `Badge` existente).
- `src/components/leads/ContactPauseConfirmDialog.tsx` — `AlertDialog` existente; `Cancelar` com autoFocus.
- `src/hooks/useLeadContactPause.ts` — lê as colunas da pausa para uma lead (e em lote para listas, por ids da página visível), falha suave: sem dados → não mostra nada.

## Onde entra
- Ficha: `LeadDetail.tsx` / `LeadDetailWithSidebar.tsx` (faixa + nota levantada).
- Conversa: `ConversationDetail.tsx` (faixa acima de `MessageInput`) e intercetar o envio manual em `MessageInput.tsx` com a confirmação.
- Diálogo «Enviar WhatsApp» e «Respostas para validar» (`WhatsAppRepliesToValidatePage.tsx`): mesma confirmação antes de enviar.
- Listas: `Leads.tsx` (linhas), `TasksPage.tsx` (tarefas relacionadas com lead), `ConversationList` / lista «à espera de resposta».

## Fora de âmbito
Envios automáticos (já bloqueados no servidor), tabelas, outros módulos.

## Critérios de aceitação
1. Lead com «não tem interesse» mostra faixa na ficha e na conversa e selo nas listas.
2. Envio manual abre a confirmação; «Cancelar» é a opção por omissão.
3. Lead sem pausa não mostra nada de novo.
4. Verificação no browser em 390 px e 1280 px; testes das regras de apresentação passam.
