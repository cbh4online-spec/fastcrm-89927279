import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { sendWhatsAppMessageNow } from "@/hooks/useWhatsAppMessage";
import type { WhatsAppCallEntityType } from "@/hooks/useWhatsAppCall";
import type { ScheduledWhatsAppMessage } from "@/hooks/useWhatsAppScheduled";
import { isWhatsAppStopped } from "@/lib/whatsapp/stopCheck";
import { BROWSER_DISPATCH, decideDue, lisbonDayStartIso, queuePaceDecision, scheduledRowRoute } from "@/lib/whatsapp/scheduledSend";
import { sendQueuedGroupMessage } from "@/lib/whatsapp/groupQueueSend";
import { SendControlRefusedError, refusalRetryAt } from "@/lib/whatsapp/sendControlRefusal";
import { controlHoldActive, CONTROL_HOLD_KEY, withControlHold } from "@/lib/whatsapp/sendControlHold";
import { QUEUE_DEFAULT_DAILY_LIMIT, QUEUE_DEFAULT_GAP_SECONDS } from "@/lib/mcp/whatsapp/browserQueue";
import { useSendMessage } from "@/hooks/useMessages";
import { invalidateTaskQueries } from "@/lib/tasks/taskSequence";

const CHECK_EVERY_MS = 60_000;
/** `metadata.source` das mensagens postas em fila pelo conector (ver src/lib/mcp/whatsapp/browserQueue.ts). */
const CONNECTOR_SOURCE = "mcp";
const ENTITY_TYPES: WhatsAppCallEntityType[] = ["lead", "contact", "company"];

// A tabela ainda não está nos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const scheduledTable = () => (supabase as any).from("whatsapp_scheduled_messages");

type Meta = Record<string, unknown>;

/**
 * Uma mensagem de grupo da fila pode sair agora? Conta as mensagens automáticas já enviadas hoje
 * (fila do conector e grupos) contra o máximo diário e o intervalo mínimo do workspace.
 * Sem conseguir ler os limites ou a contagem, não envia (tenta de novo no minuto seguinte).
 */
async function groupQueueMaySend(workspaceId: string): Promise<boolean> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any;
  const [limits, sent] = await Promise.all([
    db.from("workspace_send_windows").select("auto_daily_limit,auto_min_gap_seconds").eq("workspace_id", workspaceId).limit(1).maybeSingle(),
    scheduledTable()
      .select("sent_at", { count: "exact" })
      .eq("workspace_id", workspaceId)
      .eq("status", "sent")
      .gte("sent_at", lisbonDayStartIso())
      .or(`target_type.eq.group,metadata->>source.eq.${CONNECTOR_SOURCE}`)
      .order("sent_at", { ascending: false })
      .limit(1),
  ]);
  if (limits.error || sent.error || typeof sent.count !== "number") return false;
  return queuePaceDecision({
    sentToday: sent.count,
    lastSentAtIso: sent.data?.[0]?.sent_at ?? null,
    dailyLimit: typeof limits.data?.auto_daily_limit === "number" ? limits.data.auto_daily_limit : QUEUE_DEFAULT_DAILY_LIMIT,
    gapSeconds: typeof limits.data?.auto_min_gap_seconds === "number" ? limits.data.auto_min_gap_seconds : QUEUE_DEFAULT_GAP_SECONDS,
  }) === "send";
}

/**
 * O servidor recusou o envio antes de falar com a Z-API (pausa, limite, intervalo, contacto recente):
 * a mensagem não saiu, por isso volta à fila e só é tentada de novo depois da hora indicada.
 */
async function holdForControl(row: ScheduledWhatsAppMessage, err: SendControlRefusedError) {
  await scheduledTable()
    .update({
      status: "pending",
      attempts: row.attempts ?? 0,
      last_error: err.message.slice(0, 300),
      metadata: withControlHold(row.metadata as Meta, err.state, refusalRetryAt(err.retryAt)),
    })
    .eq("id", row.id)
    .eq("metadata->>browser_state", "sending");
}

/** Fecha o registo com o resultado; `browser_state` impede que volte a ser tentado sozinho. */
async function finish(row: ScheduledWhatsAppMessage, patch: Record<string, unknown>, state: string) {
  await scheduledTable()
    .update({ ...patch, metadata: { ...(row.metadata as Meta), browser_state: state, browser_finished_at: new Date().toISOString() } })
    .eq("id", row.id);
}

/**
 * Envia as mensagens WhatsApp que o utilizador agendou no diálogo «Enviar WhatsApp», enquanto tem o
 * FastCRM aberto: usa a sessão dele e o mesmo caminho de um envio feito à mão. Cada mensagem é
 * reservada antes de sair (uma só aba envia) e nunca é repetida sozinha depois de uma tentativa.
 */
export function ScheduledWhatsAppDispatcher() {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  const running = useRef(false);
  // Envio da caixa de escrita da conversa (DMs e grupos), para as agendadas na Inbox.
  const inboxSend = useSendMessage();
  const inboxSendRef = useRef(inboxSend.mutateAsync);
  inboxSendRef.current = inboxSend.mutateAsync;
  const userId = user?.id ?? null;
  const workspaceId = currentWorkspace?.id ?? null;

  useEffect(() => {
    if (!userId || !workspaceId) return;
    let stopped = false;

    const tick = async () => {
      if (running.current || stopped) return;
      running.current = true;
      try {
        const { data, error } = await scheduledTable()
          .select("*")
          .eq("workspace_id", workspaceId)
          .eq("created_by", userId)
          .in("status", ["pending", "failed"])
          .eq("metadata->>dispatch", BROWSER_DISPATCH)
          .filter("metadata->>browser_state", "is", null)
          .lte("scheduled_at", new Date().toISOString())
          .order("scheduled_at", { ascending: true })
          .limit(10);
        if (error || !data?.length) return;

        let touched = false;
        let connectorTried = false;
        let groupTried = false;
        for (const row of data as ScheduledWhatsAppMessage[]) {
          if (stopped) break;
          const decision = decideDue(row.scheduled_at);
          if (decision === "wait" || decision === "outside_hours") continue;
          // Recusada pelo controlo do número: espera pela hora indicada pelo servidor.
          const held = (row.metadata as Meta)?.[CONTROL_HOLD_KEY];
          if (decision === "send" && controlHoldActive(held)) continue;
          // Fila do conector (MCP): no máximo uma mensagem por verificação, para que uma fila
          // acumulada com o FastCRM fechado não saia toda de seguida.
          const fromConnector = (row.metadata as Meta)?.["source"] === CONNECTOR_SOURCE;
          if (fromConnector && decision === "send") {
            if (connectorTried) continue;
            connectorTried = true;
          }
          // Destino de grupo: uma por verificação e só dentro do máximo diário e do intervalo do workspace.
          const toGroup = row.target_type === "group";
          if (toGroup && decision === "send") {
            if (groupTried) continue;
            groupTried = true;
            if (!(await groupQueueMaySend(workspaceId))) continue;
          }
          touched = true;

          if (decision === "too_late") {
            await finish(row, { status: "failed", last_error: held ? "Não enviada: os envios deste número estiveram em pausa ou no limite durante mais de um dia." : "Não enviada: passou mais de um dia da hora marcada sem o FastCRM aberto." }, "expired");
            toast.warning("Uma mensagem agendada não foi enviada", { description: "Passou mais de um dia da hora marcada. Veja em WhatsApp → Agendadas." });
            continue;
          }

          // Reserva: só avança quem conseguir marcar o registo (outra aba ou outro computador ficam de fora).
          const { data: claimed } = await scheduledTable()
            .update({
              status: "pending",
              attempts: (row.attempts ?? 0) + 1,
              metadata: { ...(row.metadata as Meta), browser_state: "sending", browser_claimed_at: new Date().toISOString() },
            })
            .eq("id", row.id)
            .in("status", ["pending", "failed"])
            .filter("metadata->>browser_state", "is", null)
            .select("id");
          if (!claimed?.length) continue;
          const reserved = { ...row, metadata: { ...(row.metadata as Meta), browser_state: "sending" } } as ScheduledWhatsAppMessage;

          const meta = row.metadata as Meta;
          const entityType = ENTITY_TYPES.find((t) => t === meta["entity_type"]) ?? null;
          const entityId = typeof meta["entity_id"] === "string" ? meta["entity_id"] : null;
          const name = typeof meta["entity_name"] === "string" && meta["entity_name"] ? meta["entity_name"] : row.to_phone;

          try {
            const route = scheduledRowRoute(meta, row.conversation_id, row);
            if (route === "invalid" || (route === "entity" && (!entityType || !entityId)))
              throw new Error("Falta a ficha ou a conversa de origem da mensagem.");
            // A oposição (opt-out) é de uma pessoa: não se aplica a um grupo.
            if (route !== "group" && meta["is_group"] !== true && (await isWhatsAppStopped(workspaceId, row.to_phone))) {
              await finish(reserved, { status: "cancelled", last_error: "Não enviada: o contacto pediu para não ser contactado por WhatsApp." }, "stopped");
              toast.warning(`Mensagem agendada para ${name} não enviada`, { description: "O contacto pediu para não ser contactado por WhatsApp." });
              continue;
            }
            // Última verificação: se foi cancelada entretanto (no diálogo ou na lista), não sai.
            const { data: current, error: currentError } = await scheduledTable().select("status").eq("id", row.id).maybeSingle();
            if (currentError) throw new Error("Não foi possível confirmar o estado do agendamento.");
            if (current?.status !== "pending") continue;
            if (route === "group") {
              // A função de envio valida o grupo na instância, cita a mensagem (se houver) e grava a
              // mensagem de saída na conversa do grupo com o messageId devolvido pela Z-API.
              const sent = await sendQueuedGroupMessage(row, workspaceId);
              await finish(reserved, { status: "sent", sent_at: new Date().toISOString(), external_message_id: sent.providerMessageId, last_error: null }, "sent");
              toast.success("Mensagem agendada enviada ao grupo");
              continue;
            }
            if (route === "inbox") {
              const sent = await inboxSendRef.current({ conversationId: row.conversation_id!, content: row.body, replyToMessageId: row.reply_to_message_id?.trim() || null });
              const providerId = (sent as { external_message_id?: string | null | undefined } | undefined)?.external_message_id ?? null;
              await finish(reserved, { status: "sent", sent_at: new Date().toISOString(), external_message_id: providerId, last_error: null }, "sent");
              toast.success(`Mensagem agendada enviada a ${name}`);
              continue;
            }
            const result = await sendWhatsAppMessageNow(
              {
                channel: "pro",
                message: row.body,
                phone: row.to_phone,
                entityType: entityType!,
                entityId: entityId!,
                entityName: typeof meta["entity_name"] === "string" ? meta["entity_name"] : null,
                conversationId: row.conversation_id,
                templateName: typeof meta["template_name"] === "string" ? meta["template_name"] : null,
                replyToMessageId: row.reply_to_message_id?.trim() || null,
              },
              { workspaceId, userId, source: "scheduled_send" },
            );
            await finish(reserved, { status: "sent", sent_at: new Date().toISOString(), external_message_id: result.providerMessageId, last_error: null }, "sent");
            // Tarefa associada pelo conector: fica concluída com o envio (o trigger da base de dados
            // encadeia o passo seguinte). Uma falha aqui não repete nem anula a mensagem.
            if (fromConnector && typeof meta["task_id"] === "string") {
              try {
                await supabase.from("tasks").update({ status: "done" }).eq("id", meta["task_id"]).eq("workspace_id", workspaceId).eq("status", "pending");
                invalidateTaskQueries(queryClient, workspaceId);
              } catch {
                /* a mensagem já saiu e ficou registada como enviada; a tarefa fica por concluir à mão */
              }
            }
            toast.success(`Mensagem agendada enviada a ${name}`);
          } catch (err) {
            if (err instanceof SendControlRefusedError && err.state === "opted_out") {
              await finish(reserved, { status: "cancelled", last_error: `Não enviada: ${err.message}` }, "stopped");
              toast.warning(`Mensagem agendada para ${name} não enviada`, { description: err.message });
              continue;
            }
            if (err instanceof SendControlRefusedError && err.state !== "invalid_target") {
              // Nada saiu: a mensagem fica agendada e volta a ser tentada depois da hora indicada.
              await holdForControl(row, err);
              toast.warning(`Mensagem agendada para ${name} ficou à espera`, { description: err.message });
              continue;
            }
            // Não repete sozinha: uma falha depois de o pedido sair podia enviar a mensagem duas vezes.
            const reason = err instanceof Error ? err.message : "Erro desconhecido";
            await finish(reserved, { status: "failed", last_error: reason.slice(0, 300) }, "failed");
            toast.error(`Mensagem agendada para ${name} não foi enviada`, { description: reason });
          }
        }

        if (touched) {
          ["whatsapp-scheduled", "entity-activities", "entity-timeline", "conversations", "messages"]
            .forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
        }
      } catch {
        /* sem rede ou sessão: tenta de novo no próximo minuto */
      } finally {
        running.current = false;
      }
    };

    const first = window.setTimeout(tick, 5_000);
    const timer = window.setInterval(tick, CHECK_EVERY_MS);
    return () => {
      stopped = true;
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [userId, workspaceId, queryClient]);

  return null;
}
