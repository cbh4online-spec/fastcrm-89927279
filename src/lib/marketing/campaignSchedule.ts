/**
 * Agendamento de campanhas de email.
 *
 * O utilizador escolhe data e hora no seu fuso (campo datetime-local); a base de dados
 * guarda o instante em UTC. O envio é feito pelo servidor (pg_cron de minuto a minuto),
 * por isso basta gravar status = 'scheduled' e scheduled_at.
 */

/** Antecedência mínima: dá tempo ao utilizador para corrigir ou cancelar. */
export const MIN_SCHEDULE_LEAD_MINUTES = 5;

const pad = (n: number) => String(n).padStart(2, '0');

/** Converte um instante para o valor de um <input type="datetime-local"> (hora local). */
export function toLocalInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Converte o valor de um datetime-local (hora local) para ISO em UTC; null se inválido. */
export function localInputToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export type ScheduleCheck = { ok: true; iso: string } | { ok: false; reason: 'empty' | 'invalid' | 'too_soon' };

/** Valida a data escolhida: tem de existir e ficar pelo menos 5 minutos no futuro. */
export function checkSchedule(value: string, now: Date = new Date()): ScheduleCheck {
  if (!value) return { ok: false, reason: 'empty' };
  const iso = localInputToIso(value);
  if (!iso) return { ok: false, reason: 'invalid' };
  const minTime = now.getTime() + MIN_SCHEDULE_LEAD_MINUTES * 60_000;
  if (new Date(iso).getTime() < minTime) return { ok: false, reason: 'too_soon' };
  return { ok: true, iso };
}

export const SCHEDULE_ERROR_MESSAGES: Record<'empty' | 'invalid' | 'too_soon', string> = {
  empty: 'Escolha a data e a hora do envio.',
  invalid: 'A data escolhida não é válida.',
  too_soon: `Escolha uma hora pelo menos ${MIN_SCHEDULE_LEAD_MINUTES} minutos à frente.`,
};

/** Sugestão inicial: o próximo dia às 09:00 (hora local). */
export function suggestedSchedule(now: Date = new Date()): string {
  const next = new Date(now);
  next.setDate(next.getDate() + 1);
  next.setHours(9, 0, 0, 0);
  return toLocalInputValue(next);
}
