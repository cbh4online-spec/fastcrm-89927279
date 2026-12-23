import { fromZonedTime, formatInTimeZone } from "date-fns-tz";

/**
 * Regras do envio agendado a partir do diálogo «Enviar WhatsApp».
 *
 * A mensagem fica guardada em `whatsapp_scheduled_messages` com `metadata.dispatch = "browser"` e é
 * enviada pela sessão do próprio utilizador quando o FastCRM está aberto (mesmo caminho e mesmas
 * guardas de um envio feito à mão). Por isso há uma tolerância: uma mensagem cuja hora passou sai
 * quando o utilizador volta a abrir o FastCRM, mas nunca fora do horário permitido nem com mais de
 * um dia de atraso.
 */
export const SCHEDULE_TZ = "Europe/Lisbon";
export const SCHEDULE_FIRST_HOUR = 8;
export const SCHEDULE_LAST_HOUR = 22;
export const SCHEDULE_MIN_LEAD_MS = 2 * 60_000;
export const SCHEDULE_MAX_AHEAD_DAYS = 60;
export const SCHEDULE_LATE_LIMIT_MS = 24 * 60 * 60_000;
export const BROWSER_DISPATCH = "browser";

const YMD = /^\d{4}-\d{2}-\d{2}$/;
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Data e hora de Lisboa → instante ISO (UTC). `null` quando os valores não são válidos. */
export function lisbonDateTimeToIso(ymd: string, hm: string): string | null {
  if (!YMD.test(ymd) || !HM.test(hm)) return null;
  const instant = fromZonedTime(`${ymd}T${hm}:00`, SCHEDULE_TZ);
  return Number.isNaN(instant.getTime()) ? null : instant.toISOString();
}

/** Minutos desde a meia-noite, em Lisboa. */
export function lisbonMinutesOfDay(at: Date): number {
  const [h, m] = formatInTimeZone(at, SCHEDULE_TZ, "HH:mm").split(":").map(Number);
  return h! * 60 + m!;
}

/** Dentro do horário em que se pode enviar (8h00 às 22h00 de Lisboa, inclusive). */
export function isWithinSendingHours(at: Date): boolean {
  const minutes = lisbonMinutesOfDay(at);
  return minutes >= SCHEDULE_FIRST_HOUR * 60 && minutes <= SCHEDULE_LAST_HOUR * 60;
}

/** Dia de calendário de Lisboa (aaaa-mm-dd) deste instante. */
export function lisbonYmd(at: Date): string {
  return formatInTimeZone(at, SCHEDULE_TZ, "yyyy-MM-dd");
}

/** Dia seguinte no calendário, sem somar 24 horas (que falha nas mudanças de hora). */
function nextYmd(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + 1)).toISOString().slice(0, 10);
}

/** Sugestão ao abrir «Agendar»: amanhã às 9h00 de Lisboa. */
export function defaultScheduleSlot(now: Date = new Date()): { date: string; time: string } {
  return { date: nextYmd(lisbonYmd(now)), time: "09:00" };
}

/** Valida a data e hora escolhidas. Devolve a mensagem de erro, ou `null` se estiver tudo certo. */
export function validateScheduleSlot(ymd: string, hm: string, now: Date = new Date()): string | null {
  const iso = lisbonDateTimeToIso(ymd, hm);
  if (!iso) return "Indique a data e a hora do envio.";
  const at = new Date(iso);
  if (at.getTime() - now.getTime() < SCHEDULE_MIN_LEAD_MS) return "Escolha uma hora no futuro.";
  if (at.getTime() - now.getTime() > SCHEDULE_MAX_AHEAD_DAYS * 24 * 60 * 60_000)
    return `Só é possível agendar até ${SCHEDULE_MAX_AHEAD_DAYS} dias à frente.`;
  if (!isWithinSendingHours(at)) return "Os envios agendados saem entre as 8h00 e as 22h00 (hora de Lisboa).";
  return null;
}

export type DueDecision = "wait" | "send" | "outside_hours" | "too_late";

/**
 * O que fazer agora com uma mensagem agendada:
 * - `wait`: ainda não chegou a hora;
 * - `send`: chegou a hora e estamos no horário permitido;
 * - `outside_hours`: a hora já passou mas agora é noite; espera pela manhã;
 * - `too_late`: passou mais de um dia; não é enviada sozinha.
 */
export function decideDue(scheduledAtIso: string, now: Date = new Date()): DueDecision {
  const scheduled = new Date(scheduledAtIso).getTime();
  if (Number.isNaN(scheduled) || scheduled > now.getTime()) return "wait";
  if (now.getTime() - scheduled > SCHEDULE_LATE_LIMIT_MS) return "too_late";
  return isWithinSendingHours(now) ? "send" : "outside_hours";
}

/** «amanhã às 09:00», «hoje às 18:30» ou «12/12 às 10:00», sempre em hora de Lisboa. */
export function describeScheduleSlot(scheduledAtIso: string, now: Date = new Date()): string {
  const at = new Date(scheduledAtIso);
  if (Number.isNaN(at.getTime())) return "";
  const day = lisbonYmd(at);
  const today = lisbonYmd(now);
  const tomorrow = nextYmd(today);
  const hour = formatInTimeZone(at, SCHEDULE_TZ, "HH:mm");
  if (day === today) return `hoje às ${hour}`;
  if (day === tomorrow) return `amanhã às ${hour}`;
  return `${formatInTimeZone(at, SCHEDULE_TZ, "dd/MM")} às ${hour}`;
}

/** `metadata.source` das mensagens agendadas na caixa de escrita da conversa (Inbox). */
export const INBOX_SCHEDULE_SOURCE = "inbox";

export type ScheduledRowRoute = "group" | "inbox" | "entity" | "invalid";

/**
 * Por onde sai uma mensagem agendada:
 * - `group`: linha da fila com `target_type = "group"` → envio direto ao grupo (`group_id`), sem verificação de oposição;
 * - `inbox`: agendada na conversa (também grupos e conversas sem ficha) → mesmo envio da caixa de escrita;
 * - `entity`: agendada a partir de uma ficha (lead/contacto/empresa) → envio do diálogo «Enviar WhatsApp»;
 * - `invalid`: sem conversa nem ficha → não é enviada.
 */
export function scheduledRowRoute(
  metadata: Record<string, unknown> | null | undefined,
  conversationId: string | null | undefined,
  target?: { target_type?: string | null | undefined; group_id?: string | null | undefined } | null,
): ScheduledRowRoute {
  const meta = metadata ?? {};
  if (target?.target_type === "group") return target.group_id && /.-group$/.test(target.group_id) ? "group" : "invalid";
  if (meta["source"] === INBOX_SCHEDULE_SOURCE) return conversationId ? "inbox" : "invalid";
  const type = meta["entity_type"];
  const hasEntity = (type === "lead" || type === "contact" || type === "company") && typeof meta["entity_id"] === "string" && !!meta["entity_id"];
  return hasEntity ? "entity" : "invalid";
}

export type QueuePaceDecision = "send" | "daily_limit" | "gap";

/**
 * Ritmo da fila automática no momento do envio: o máximo diário (dia de Lisboa) e o intervalo
 * mínimo entre mensagens. As mensagens de grupo contam para o mesmo máximo.
 */
export function queuePaceDecision(input: {
  sentToday: number;
  lastSentAtIso: string | null;
  dailyLimit: number;
  gapSeconds: number;
  now?: Date | undefined;
}): QueuePaceDecision {
  if (input.sentToday >= Math.max(1, input.dailyLimit)) return "daily_limit";
  const last = input.lastSentAtIso ? new Date(input.lastSentAtIso).getTime() : NaN;
  const now = (input.now ?? new Date()).getTime();
  if (!Number.isNaN(last) && now - last < Math.max(60, input.gapSeconds) * 1000) return "gap";
  return "send";
}

/** Início do dia de hoje em Lisboa, como instante ISO. */
export function lisbonDayStartIso(now: Date = new Date()): string {
  return lisbonDateTimeToIso(lisbonYmd(now), "00:00") ?? new Date(now.getTime() - 24 * 60 * 60_000).toISOString();
}
