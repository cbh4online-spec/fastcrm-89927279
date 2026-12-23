import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import {
  supabaseForUser,
  unauthenticated,
  errorResult,
  jsonResult,
} from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { createSupabaseWhatsAppGateway } from "../whatsapp/gateway";
import {
  createSupabaseQueueStore,
  queueWhatsAppMessage,
} from "../whatsapp/queueService";
import {
  APPOINTMENT_REMINDERS,
  APPOINTMENT_TYPES,
  appointmentEnd,
  overlappingEvents,
  validateAppointmentStart,
  type CalendarSlot,
} from "../appointments";

export default defineTool({
  name: "create_appointment",
  title: "Marcar reunião ou demonstração",
  description:
    "Marca um agendamento (por exemplo uma demonstração) no calendário do workspace para uma lead ou contacto, atribuído ao utilizador, com lembretes WhatsApp opcionais. " +
    "Recusa quando o utilizador já tem outro evento a essa hora, salvo allow_overlap. Use só depois de a pessoa aceitar a hora e de o utilizador aprovar. " +
    "Com confirmation_message, a confirmação fica em fila e sai pelo FastCRM aberto na sessão do utilizador; o conector não envia mensagens.",
  inputSchema: {
    workspace_id: z
      .string()
      .uuid()
      .describe("ID do workspace (ver list_workspaces)."),
    lead_id: z.string().uuid().optional().describe("ID da lead."),
    contact_id: z
      .string()
      .uuid()
      .optional()
      .describe("ID do contacto (alternativa a lead_id)."),
    title: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .describe("Título, por exemplo «Demonstração myMIA»."),
    start: z.string().trim().max(40).describe("Início em ISO 8601 com fuso."),
    duration_minutes: z
      .number()
      .int()
      .min(10)
      .max(240)
      .default(30)
      .describe("Duração em minutos."),
    appointment_type: z
      .enum(APPOINTMENT_TYPES)
      .default("demo")
      .describe("Tipo de agendamento."),
    meeting_link: z
      .string()
      .trim()
      .url()
      .max(500)
      .optional()
      .describe("Link da videochamada, se existir."),
    reminders: z
      .array(z.enum(APPOINTMENT_REMINDERS))
      .max(4)
      .default(["reminder_24h", "reminder_1h"])
      .describe("Lembretes WhatsApp à pessoa."),
    confirmation_message: z
      .string()
      .trim()
      .min(1)
      .max(1000)
      .optional()
      .describe("Texto final da confirmação WhatsApp, a pôr em fila."),
    allow_overlap: z
      .boolean()
      .default(false)
      .describe("true = marcar mesmo com outro evento a essa hora."),
  },
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false,
  },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    const userId = ctx.getUserId()!;
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, input.workspace_id, userId)))
        return errorResult("Sem acesso a este workspace.");
      auditWorkspace = input.workspace_id;
      if (!!input.lead_id === !!input.contact_id)
        return errorResult("Indique lead_id ou contact_id (só um).");
      const invalid = validateAppointmentStart(input.start);
      if (invalid) return errorResult(invalid);

      const gateway = createSupabaseWhatsAppGateway(supabase, userId);
      const entity = input.lead_id
        ? await gateway.getLead(input.workspace_id, input.lead_id)
        : await gateway.getContact(input.workspace_id, input.contact_id!);
      if (!entity)
        return errorResult("Lead ou contacto não encontrado neste workspace.");

      const startIso = new Date(input.start).toISOString();
      const endIso = appointmentEnd(startIso, input.duration_minutes);
      const busy = await supabase
        .from("calendar_events")
        .select("id, title, start_time, end_time, status")
        .eq("workspace_id", input.workspace_id)
        // Eventos do utilizador e eventos sem responsável (cópias do Google Calendar, bloqueios).
        .or(`assigned_to.eq.${userId},assigned_to.is.null`)
        .lt("start_time", endIso)
        .gt("end_time", startIso)
        .limit(20);
      if (busy.error)
        return errorResult(
          "Não foi possível confirmar se a hora está livre. Nada foi marcado.",
        );
      const conflicts = overlappingEvents(
        (busy.data ?? []) as CalendarSlot[],
        startIso,
        endIso,
      );
      const sameRecord =
        conflicts.length > 0 &&
        (
          await supabase
            .from("calendar_events")
            .select("id")
            .in(
              "id",
              conflicts.map((c) => c.id),
            )
            .eq(input.lead_id ? "lead_id" : "contact_id", entity.id)
            .limit(1)
        ).data?.length;
      if (sameRecord)
        return errorResult(
          "Já existe um agendamento para este registo a essa hora. Nada foi marcado.",
        );
      if (conflicts.length > 0 && !input.allow_overlap) {
        return jsonResult({
          created: false,
          reason: "A hora não está livre na agenda do utilizador.",
          conflicts: conflicts.map((c) => ({
            title: c.title,
            start_time: c.start_time,
            end_time: c.end_time,
          })),
        });
      }

      const { data, error } = await supabase.functions.invoke(
        "communication-create-appointment",
        {
          body: {
            workspace_id: input.workspace_id,
            lead_id: input.lead_id ?? null,
            contact_id: input.contact_id ?? null,
            appointment_type: input.appointment_type,
            title: input.title,
            scheduled_start: startIso,
            duration_minutes: input.duration_minutes,
            timezone: "Europe/Lisbon",
            location: input.meeting_link ?? null,
            meeting_link: input.meeting_link ?? null,
            internal_notes: "Marcado através do conector.",
            reminders: entity.phone ? input.reminders : [],
            send_confirmation: !!input.confirmation_message,
            confirmation_message: input.confirmation_message ?? null,
            to_phone: entity.phone ?? null,
          },
        },
      );
      if (error || data?.error || !data?.appointment?.id)
        return errorResult("Não foi possível criar o agendamento.");

      // A confirmação segue pela fila do conector (enviada pelo FastCRM aberto). Se a fila recusar,
      // o agendamento fica marcado e o resultado diz porquê a confirmação não foi posta em fila.
      let confirmation: Record<string, unknown> = {
        queued: false,
        reason: "Sem mensagem de confirmação.",
      };
      if (input.confirmation_message) {
        try {
          const queued = await queueWhatsAppMessage(
            gateway,
            createSupabaseQueueStore(supabase, userId),
            {
              workspace_id: input.workspace_id,
              ...(input.lead_id
                ? { lead_id: input.lead_id }
                : { contact_id: input.contact_id }),
              message: input.confirmation_message,
            },
          );
          confirmation = {
            queued: queued.status === "queued",
            status: queued.status,
            scheduled_at: queued.scheduled_at,
            queued_message_id: queued.queued_message_id,
          };
        } catch (e) {
          confirmation = {
            queued: false,
            reason:
              e instanceof Error
                ? e.message
                : "Não foi possível pôr a confirmação em fila.",
          };
        }
      }

      ok = true;
      return jsonResult({
        created: true,
        appointment_id: data.appointment.id,
        title: input.title,
        start_time: startIso,
        end_time: endIso,
        reminders_scheduled: data.reminders_scheduled ?? 0,
        overlapped: conflicts.length > 0,
        confirmation,
      });
    } catch {
      return errorResult("Não foi possível criar o agendamento.");
    } finally {
      await auditCall(
        supabase,
        ctx,
        "create_appointment",
        auditWorkspace,
        startedAt,
        ok,
      );
    }
  },
});
