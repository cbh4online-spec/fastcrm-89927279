import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { sendWhatsAppMessageNow } from "@/hooks/useWhatsAppMessage";
import type { WhatsAppCallEntityType } from "@/hooks/useWhatsAppCall";
import type { ScheduledWhatsAppMessage } from "@/hooks/useWhatsAppScheduled";
import { phoneOptOutVariants } from "@/lib/whatsapp/phoneVariants";
import { BROWSER_DISPATCH, decideDue } from "@/lib/whatsapp/scheduledSend";

const CHECK_EVERY_MS = 60_000;
const ENTITY_TYPES: WhatsAppCallEntityType[] = ["lead", "contact", "company"];

// A tabela ainda não está nos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const scheduledTable = () => (supabase as any).from("whatsapp_scheduled_messages");

type Meta = Record<string, unknown>;

/** Fecha o registo com o resultado; `browser_state` impede que volte a ser tentado sozinho. */
async function finish(row: ScheduledWhatsAppMessage, patch: Record<string, unknown>, state: string) {
  await scheduledTable()
    .update({ ...patch, metadata: { ...(row.metadata as Meta), browser_state: state, browser_finished_at: new Date().toISOString() } })
    .eq("id", row.id);
}

/** Oposição ou consentimento retirado para este número. Em caso de erro, não envia (fail-closed). */
async function isStopped(workspaceId: string, phone: string): Promise<boolean> {
  const variants = phoneOptOutVariants(phone);
  if (variants.length === 0) return true;
  const [opt, cons] = await Promise.all([
    supabase.from("whatsapp_optouts").select("id").eq("workspace_id", workspaceId).in("phone", variants).limit(1),
    supabase.from("whatsapp_consents").select("status,updated_at").eq("workspace_id", workspaceId).in("phone", variants)
      .order("updated_at", { ascending: false }).limit(1),
  ]);
  if (opt.error || cons.error) throw new Error("Não foi possível confirmar a oposição do contacto.");
  const last = (cons.data ?? [])[0] as { status?: string } | undefined;
  return (opt.data ?? []).length > 0 || last?.status === "revoked";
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
        for (const row of data as ScheduledWhatsAppMessage[]) {
          if (stopped) break;
          const decision = decideDue(row.scheduled_at);
          if (decision === "wait" || decision === "outside_hours") continue;
          touched = true;

          if (decision === "too_late") {
            await finish(row, { status: "failed", last_error: "Não enviada: passou mais de um dia da hora marcada sem o FastCRM aberto." }, "expired");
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
          const entityType = ENTITY_TYPES.find((t) => t === meta.entity_type) ?? null;
          const entityId = typeof meta.entity_id === "string" ? meta.entity_id : null;
          const name = typeof meta.entity_name === "string" && meta.entity_name ? meta.entity_name : row.to_phone;

          try {
            if (!entityType || !entityId) throw new Error("Falta a ficha de origem da mensagem.");
            if (await isStopped(workspaceId, row.to_phone)) {
              await finish(reserved, { status: "cancelled", last_error: "Não enviada: o contacto pediu para não ser contactado por WhatsApp." }, "stopped");
              toast.warning(`Mensagem agendada para ${name} não enviada`, { description: "O contacto pediu para não ser contactado por WhatsApp." });
              continue;
            }
            // Última verificação: se foi cancelada entretanto (no diálogo ou na lista), não sai.
            const { data: current, error: currentError } = await scheduledTable().select("status").eq("id", row.id).maybeSingle();
            if (currentError) throw new Error("Não foi possível confirmar o estado do agendamento.");
            if (current?.status !== "pending") continue;
            const result = await sendWhatsAppMessageNow(
              {
                channel: "pro",
                message: row.body,
                phone: row.to_phone,
                entityType,
                entityId,
                entityName: typeof meta.entity_name === "string" ? meta.entity_name : null,
                conversationId: row.conversation_id,
                templateName: typeof meta.template_name === "string" ? meta.template_name : null,
              },
              { workspaceId, userId, source: "scheduled_send" },
            );
            await finish(reserved, { status: "sent", sent_at: new Date().toISOString(), external_message_id: result.providerMessageId, last_error: null }, "sent");
            toast.success(`Mensagem agendada enviada a ${name}`);
          } catch (err) {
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
