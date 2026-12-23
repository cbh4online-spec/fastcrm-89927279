import { SendControlRefusedError, refusalRetryAt } from "@/lib/whatsapp/sendControlRefusal";
import { controlHoldActive, CONTROL_HOLD_KEY, withControlHold } from "@/lib/whatsapp/sendControlHold";
import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { CONFIRMATION_TYPE, DISPATCHED_REMINDER_TYPES, REMINDER_BROWSER_STATE, REMINDER_SKIP_REASON, decideReminder } from "@/lib/whatsapp/appointmentReminders";
import { WhatsAppStoppedError, sendAppointmentWhatsApp } from "@/lib/whatsapp/appointmentSend";

const CHECK_EVERY_MS = 60_000;

type Meta = Record<string, unknown>;

interface ReminderRow {
  id: string;
  appointment_id: string | null;
  conversation_id: string | null;
  contact_id: string | null;
  reminder_type: string;
  message_content: string;
  to_phone: string | null;
  due_at: string;
  attempts: number | null;
  metadata: Meta | null;
}

interface AppointmentRow {
  id: string;
  title: string | null;
  start_time: string;
  status: string | null;
  contact_id: string | null;
  lead_id: string | null;
}

// `metadata` é JSON livre; os tipos gerados não ajudam nos filtros por chave.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const remindersTable = () => (supabase as any).from("whatsapp_scheduled_reminders");

/** O servidor recusou o envio antes de falar com a Z-API: o lembrete não saiu e volta à fila até à hora indicada. */
async function holdForControl(row: ReminderRow, err: SendControlRefusedError) {
  await remindersTable()
    .update({
      status: "scheduled",
      attempts: row.attempts ?? 0,
      last_error: err.message.slice(0, 300),
      metadata: withControlHold(row.metadata ?? {}, err.state, refusalRetryAt(err.retryAt)),
    })
    .eq("id", row.id)
    .eq(`metadata->>${REMINDER_BROWSER_STATE}`, "sending");
}

/** Fecha o lembrete com o resultado; `browser_state` impede que volte a ser tentado sozinho. */
async function finish(row: ReminderRow, patch: Record<string, unknown>, state: string) {
  await remindersTable()
    .update({ ...patch, metadata: { ...(row.metadata ?? {}), [REMINDER_BROWSER_STATE]: state, browser_finished_at: new Date().toISOString() } })
    .eq("id", row.id);
}

/**
 * Envia os lembretes WhatsApp dos agendamentos (criados em «Agendar interação» ou marcados pelo
 * cliente na página pública, incluindo a confirmação dessa marcação), enquanto o dono dos lembretes
 * tem o FastCRM aberto: usa a sessão dele e o mesmo caminho de um envio feito à mão. Cada
 * lembrete é reservado antes de sair (uma só aba envia) e nunca é repetido sozinho depois de uma
 * tentativa. Lembretes fora de tempo não são enviados (regras em `appointmentReminders.ts`).
 */
export function AppointmentReminderDispatcher() {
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
        const { data, error } = await remindersTable()
          .select("id, appointment_id, conversation_id, contact_id, reminder_type, message_content, to_phone, due_at, attempts, metadata")
          .eq("workspace_id", workspaceId)
          .eq("created_by", userId)
          .eq("channel", "whatsapp")
          .eq("status", "scheduled")
          .in("reminder_type", DISPATCHED_REMINDER_TYPES)
          .filter(`metadata->>${REMINDER_BROWSER_STATE}`, "is", null)
          .lte("due_at", new Date().toISOString())
          .order("due_at", { ascending: true })
          .limit(10);
        if (error || !data?.length) return;
        const rows = data as ReminderRow[];

        const appointmentIds = [...new Set(rows.map((r) => r.appointment_id).filter((id): id is string => !!id))];
        const appointments = new Map<string, AppointmentRow>();
        if (appointmentIds.length > 0) {
          const { data: events, error: eventsError } = await supabase
            .from("calendar_events" as never)
            .select("id, title, start_time, status, contact_id, lead_id")
            .in("id", appointmentIds);
          // Sem saber o estado dos agendamentos não se envia nada: tenta no próximo minuto.
          if (eventsError) return;
          for (const event of (events ?? []) as unknown as AppointmentRow[]) appointments.set(event.id, event);
        }

        let touched = false;
        for (const row of rows) {
          if (stopped) break;
          const appointment = row.appointment_id ? appointments.get(row.appointment_id) ?? null : null;
          const decision = decideReminder({
            reminderType: row.reminder_type,
            dueAt: row.due_at,
            appointmentStart: appointment?.start_time ?? null,
            appointmentStatus: appointment?.status ?? null,
          });
          if (decision === "wait" || decision === "outside_hours") continue;
          // Recusado pelo controlo do número: espera pela hora indicada pelo servidor.
          if (decision === "send" && controlHoldActive((row.metadata ?? {})[CONTROL_HOLD_KEY])) continue;
          touched = true;

          if (decision !== "send") {
            await finish(row, { status: decision === "appointment_closed" ? "cancelled" : "skipped", last_error: REMINDER_SKIP_REASON[decision] }, decision);
            continue;
          }
          if (!row.to_phone) {
            await finish(row, { status: "skipped", last_error: "Não enviado: o agendamento não tem telefone." }, "no_phone");
            continue;
          }

          // Reserva: só avança quem conseguir marcar o registo (outra aba ou outro computador ficam de fora).
          const { data: claimed } = await remindersTable()
            .update({
              status: "pending",
              attempts: (row.attempts ?? 0) + 1,
              metadata: { ...(row.metadata ?? {}), [REMINDER_BROWSER_STATE]: "sending", browser_claimed_at: new Date().toISOString() },
            })
            .eq("id", row.id)
            .eq("status", "scheduled")
            .filter(`metadata->>${REMINDER_BROWSER_STATE}`, "is", null)
            .select("id");
          if (!claimed?.length) continue;
          const reserved: ReminderRow = { ...row, metadata: { ...(row.metadata ?? {}), [REMINDER_BROWSER_STATE]: "sending" } };
          const label = appointment?.title || "agendamento";

          try {
            const result = await sendAppointmentWhatsApp({
              workspaceId,
              userId,
              phone: row.to_phone,
              message: row.message_content,
              contactId: appointment?.contact_id ?? row.contact_id,
              leadId: appointment?.lead_id ?? null,
              conversationId: row.conversation_id,
              source: "appointment_reminder",
            });
            await finish(reserved, { status: "sent", sent_at: new Date().toISOString(), provider_message_id: result.providerMessageId, last_error: null }, "sent");
            if (row.reminder_type === CONFIRMATION_TYPE && appointment) {
              // Só depois de a mensagem sair é que o agendamento fica marcado como confirmado ao cliente.
              await supabase
                .from("calendar_events" as never)
                .update({ confirmation_sent_at: new Date().toISOString() } as never)
                .eq("id", appointment.id);
            }
            toast.success(`${row.reminder_type === CONFIRMATION_TYPE ? "Confirmação enviada" : "Lembrete enviado"}: ${label}`);
          } catch (err) {
            if (err instanceof WhatsAppStoppedError) {
              await finish(reserved, { status: "cancelled", last_error: `Não enviado: ${err.message}` }, "stopped");
              toast.warning(`Lembrete não enviado: ${label}`, { description: err.message });
              continue;
            }
            if (err instanceof SendControlRefusedError && err.state === "opted_out") {
              await finish(reserved, { status: "cancelled", last_error: `Não enviado: ${err.message}` }, "stopped");
              toast.warning(`Lembrete não enviado: ${label}`, { description: err.message });
              continue;
            }
            if (err instanceof SendControlRefusedError && err.state !== "invalid_target") {
              // Nada saiu: o lembrete fica agendado; se entretanto passar de prazo, é fechado pelas regras de tolerância.
              await holdForControl(row, err);
              toast.warning(`Lembrete à espera: ${label}`, { description: err.message });
              continue;
            }
            // Não repete sozinho: uma falha depois de o pedido sair podia enviar o lembrete duas vezes.
            const reason = err instanceof Error ? err.message : "Erro desconhecido";
            await finish(reserved, { status: "failed", last_error: reason.slice(0, 300) }, "failed");
            toast.error(`Lembrete não enviado: ${label}`, { description: reason });
          }
        }

        if (touched) {
          ["whatsapp-reminders", "whatsapp-appointments", "entity-activities", "entity-timeline", "conversations", "messages"]
            .forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
        }
      } catch {
        /* sem rede ou sessão: tenta de novo no próximo minuto */
      } finally {
        running.current = false;
      }
    };

    const first = window.setTimeout(tick, 8_000);
    const timer = window.setInterval(tick, CHECK_EVERY_MS);
    return () => {
      stopped = true;
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [userId, workspaceId, queryClient]);

  return null;
}
