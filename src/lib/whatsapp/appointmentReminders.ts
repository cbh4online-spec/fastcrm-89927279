import { isWithinSendingHours } from "@/lib/whatsapp/scheduledSend";

/**
 * Regras dos lembretes WhatsApp de um agendamento («Agendar interação»).
 *
 * Os lembretes ficam em `whatsapp_scheduled_reminders` e saem pela sessão de quem criou o
 * agendamento, enquanto tem o FastCRM aberto (mesmo caminho e mesmas guardas de um envio feito à
 * mão). Um lembrete só faz sentido perto da hora para que foi pensado: se o FastCRM esteve fechado
 * e a tolerância passou, o lembrete não é enviado.
 */
export type AppointmentReminderType = "reminder_24h" | "reminder_2h" | "reminder_1h" | "reminder_15m";

export const REMINDER_BROWSER_STATE = "browser_state";

/** Antecedência de cada lembrete em relação ao início do agendamento. */
export const REMINDER_OFFSET_MS: Record<AppointmentReminderType, number> = {
  reminder_24h: 24 * 60 * 60_000,
  reminder_2h: 2 * 60 * 60_000,
  reminder_1h: 60 * 60_000,
  reminder_15m: 15 * 60_000,
};

/** Atraso máximo com que o lembrete ainda sai (o texto fala em «amanhã», «2 horas», «15 minutos»). */
export const REMINDER_LATE_LIMIT_MS: Record<AppointmentReminderType, number> = {
  reminder_24h: 4 * 60 * 60_000,
  reminder_2h: 45 * 60_000,
  reminder_1h: 25 * 60_000,
  reminder_15m: 8 * 60_000,
};

/** Estados do agendamento em que já não se lembra o cliente. */
const CLOSED_APPOINTMENT_STATUSES = new Set(["cancelled", "completed", "no_show", "rescheduled"]);

/** Diferença tolerada entre a hora gravada no lembrete e a hora atual do agendamento. */
const MOVED_TOLERANCE_MS = 60_000;

export function isAppointmentReminderType(value: unknown): value is AppointmentReminderType {
  return typeof value === "string" && value in REMINDER_OFFSET_MS;
}

/**
 * Confirmação de uma marcação feita pelo cliente na página pública: fica em fila com a hora da
 * marcação e sai assim que o anfitrião tiver o FastCRM aberto, desde que o agendamento ainda não
 * tenha começado.
 */
export const CONFIRMATION_TYPE = "confirmation";

/** Tipos que este envio trata; os restantes (seguimentos) pertencem a outros fluxos e não são tocados. */
export const DISPATCHED_REMINDER_TYPES: string[] = [...Object.keys(REMINDER_OFFSET_MS), CONFIRMATION_TYPE];

export type ReminderDecision =
  | "wait" // ainda não chegou a hora
  | "send"
  | "outside_hours" // chegou a hora, mas é de noite: espera (e expira se a tolerância passar)
  | "expired" // passou a tolerância ou o agendamento já começou
  | "appointment_closed" // agendamento cancelado, concluído ou remarcado
  | "appointment_moved" // a hora do agendamento mudou: o texto do lembrete já não está certo
  | "unsupported"; // tipo de lembrete que este envio não trata

export interface ReminderFacts {
  reminderType: string;
  dueAt: string;
  appointmentStart: string | null;
  appointmentStatus: string | null;
}

export function decideReminder(facts: ReminderFacts, now: Date = new Date()): ReminderDecision {
  const isConfirmation = facts.reminderType === CONFIRMATION_TYPE;
  if (!isConfirmation && !isAppointmentReminderType(facts.reminderType)) return "unsupported";
  const due = new Date(facts.dueAt).getTime();
  const start = facts.appointmentStart ? new Date(facts.appointmentStart).getTime() : Number.NaN;
  if (Number.isNaN(due)) return "unsupported";
  // Sem agendamento (apagado) não há o que lembrar.
  if (Number.isNaN(start)) return "appointment_closed";
  if (facts.appointmentStatus && CLOSED_APPOINTMENT_STATUSES.has(facts.appointmentStatus)) return "appointment_closed";
  if (isConfirmation) {
    if (due > now.getTime()) return "wait";
    if (now.getTime() >= start) return "expired";
    return isWithinSendingHours(now) ? "send" : "outside_hours";
  }
  const type = facts.reminderType as AppointmentReminderType;
  if (Math.abs(start - REMINDER_OFFSET_MS[type] - due) > MOVED_TOLERANCE_MS) return "appointment_moved";
  if (due > now.getTime()) return "wait";
  if (now.getTime() >= start) return "expired";
  if (now.getTime() - due > REMINDER_LATE_LIMIT_MS[type]) return "expired";
  return isWithinSendingHours(now) ? "send" : "outside_hours";
}

/** Motivo gravado no lembrete quando não é enviado. */
export const REMINDER_SKIP_REASON: Record<Exclude<ReminderDecision, "wait" | "send" | "outside_hours">, string> = {
  expired: "Não enviado: a hora do lembrete passou sem o FastCRM aberto.",
  appointment_closed: "Não enviado: o agendamento foi cancelado, concluído ou remarcado.",
  appointment_moved: "Não enviado: a hora do agendamento foi alterada depois de o lembrete ser criado.",
  unsupported: "Não enviado: tipo de lembrete sem envio automático.",
};

export interface CalendarOption {
  id: string;
  created_by?: string | null | undefined;
}

/**
 * Calendário proposto ao abrir «Agendar interação»: o último que o utilizador usou neste
 * workspace, depois um calendário criado por ele, depois o mais antigo (o mesmo que o servidor
 * usa quando nenhum é indicado). `null` quando o workspace ainda não tem calendários.
 */
export function pickDefaultCalendarId(
  calendars: CalendarOption[],
  userId: string | null,
  lastUsedId: string | null,
): string | null {
  if (calendars.length === 0) return null;
  if (lastUsedId && calendars.some((c) => c.id === lastUsedId)) return lastUsedId;
  const own = userId ? calendars.find((c) => c.created_by === userId) : undefined;
  return (own ?? calendars[0])!.id;
}
