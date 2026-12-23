/**
 * Regras puras dos agendamentos criados pelo conector (MCP). Sem dependências externas, porque
 * este módulo também corre na função `mcp`.
 */
export const APPOINTMENT_TYPES = [
  "demo", "online_meeting", "phone_call", "whatsapp_call", "whatsapp_video_call", "in_person_meeting",
  "consultation", "support", "sales_followup", "proposal_review", "other",
] as const;
export const APPOINTMENT_REMINDERS = ["reminder_24h", "reminder_2h", "reminder_1h", "reminder_15m"] as const;
export const APPOINTMENT_MAX_AHEAD_DAYS = 180;
/** Estados de um evento que já não ocupam a agenda. */
export const FREE_EVENT_STATUSES = ["cancelled", "rescheduled", "no_show"];

export interface CalendarSlot {
  id: string;
  title: string | null;
  start_time: string;
  end_time: string;
  status?: string | null | undefined;
}

/** Início válido: data ISO no futuro e até 180 dias à frente. Devolve o erro, ou `null`. */
export function validateAppointmentStart(startIso: string, now: Date = new Date()): string | null {
  const start = new Date(startIso).getTime();
  if (Number.isNaN(start)) return "Data de início inválida (use ISO 8601 com fuso horário).";
  if (start <= now.getTime()) return "A data de início tem de ser no futuro.";
  if (start - now.getTime() > APPOINTMENT_MAX_AHEAD_DAYS * 24 * 60 * 60_000) {
    return `Só é possível agendar até ${APPOINTMENT_MAX_AHEAD_DAYS} dias à frente.`;
  }
  return null;
}

/** Eventos ativos que se sobrepõem ao intervalo [start, end). Encostar não é sobrepor. */
export function overlappingEvents(events: CalendarSlot[], startIso: string, endIso: string): CalendarSlot[] {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  return events.filter((e) => {
    if (e.status && FREE_EVENT_STATUSES.includes(e.status)) return false;
    const s = new Date(e.start_time).getTime();
    const f = new Date(e.end_time).getTime();
    return !Number.isNaN(s) && !Number.isNaN(f) && s < end && f > start;
  });
}

export function appointmentEnd(startIso: string, durationMinutes: number): string {
  return new Date(new Date(startIso).getTime() + durationMinutes * 60_000).toISOString();
}
