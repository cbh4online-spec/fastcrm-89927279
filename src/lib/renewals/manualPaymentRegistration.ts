import type { RenewalIntervalType } from "@/types/renewal";
import { RENEWAL_INTERVAL_MONTHS } from "@/types/renewal";

/** Meios aceites no registo de um pagamento manual (iguais aos validados no servidor). */
export const MANUAL_PAYMENT_METHODS = [
  { value: "bank_transfer", label: "Transferência bancária" },
  { value: "mbway", label: "MB WAY" },
  { value: "revolut", label: "Revolut" },
  { value: "cash", label: "Numerário" },
  { value: "other", label: "Outro" },
] as const;

export type ManualPaymentMethod = (typeof MANUAL_PAYMENT_METHODS)[number]["value"];

export function manualPaymentMethodLabel(method: string | null | undefined): string {
  return MANUAL_PAYMENT_METHODS.find((m) => m.value === method)?.label ?? "Manual";
}

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseYmd(value: string | null | undefined): { y: number; m: number; d: number } | null {
  const match = value ? YMD.exec(value.slice(0, 10)) : null;
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

function toYmd(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Soma meses de calendário sem depender do fuso; 31 de janeiro + 1 mês = último dia de fevereiro. */
export function addMonthsYmd(ymd: string, months: number): string | null {
  const date = parseYmd(ymd);
  if (!date) return null;
  const index = date.y * 12 + (date.m - 1) + months;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return toYmd(y, m, Math.min(date.d, daysInMonth(y, m)));
}

function diffDays(a: string, b: string): number | null {
  const start = parseYmd(a);
  const end = parseYmd(b);
  if (!start || !end) return null;
  return Math.round((Date.UTC(end.y, end.m - 1, end.d) - Date.UTC(start.y, start.m - 1, start.d)) / 86_400_000);
}

function addDaysYmd(ymd: string, days: number): string | null {
  const date = parseYmd(ymd);
  if (!date) return null;
  const next = new Date(Date.UTC(date.y, date.m - 1, date.d + days));
  return toYmd(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
}

/**
 * Próxima data de renovação sugerida ao registar um pagamento: um período a seguir à data atual.
 * Se a renovação estiver em atraso há mais de um período, avança até ficar depois do dia do pagamento,
 * para um pagamento em atraso não deixar a renovação de novo vencida.
 */
export function suggestNextRenewalDate(input: {
  interval: RenewalIntervalType;
  startDate: string | null;
  currentRenewalDate: string | null;
  paidOn: string;
}): string | null {
  const base = input.currentRenewalDate?.slice(0, 10) || input.paidOn;
  if (!parseYmd(base) || !parseYmd(input.paidOn)) return null;

  let step: (ymd: string) => string | null;
  if (input.interval === "custom") {
    const span = input.startDate && input.currentRenewalDate ? diffDays(input.startDate, input.currentRenewalDate) : null;
    const days = span && span > 0 ? span : 30;
    step = (ymd) => addDaysYmd(ymd, days);
  } else {
    const months = RENEWAL_INTERVAL_MONTHS[input.interval] ?? 1;
    step = (ymd) => addMonthsYmd(ymd, months);
  }

  let next = step(base);
  for (let guard = 0; next && next <= input.paidOn && guard < 600; guard += 1) next = step(next);
  return next;
}

export interface ManualPaymentDraft {
  amount: number;
  paidOn: string;
  method: ManualPaymentMethod;
  advance: boolean;
  nextRenewalDate: string;
  reference: string;
  notes: string;
}

/** Validação no browser, espelho das regras da função `renewal_register_manual_payment`. */
export function validateManualPayment(draft: ManualPaymentDraft, today: string): string | null {
  if (!Number.isFinite(draft.amount) || draft.amount <= 0) return "Indique um valor maior do que zero.";
  if (draft.amount > 1_000_000) return "O valor é demasiado alto.";
  if (!parseYmd(draft.paidOn)) return "Indique a data do pagamento.";
  if (draft.paidOn > today) return "A data do pagamento não pode ser no futuro.";
  if (draft.method === "other" && !draft.notes.trim()) return "Indique o meio de pagamento na nota.";
  if (draft.reference.trim().length > 120) return "A referência é demasiado longa.";
  if (draft.notes.trim().length > 500) return "A nota é demasiado longa.";
  if (draft.advance) {
    if (!parseYmd(draft.nextRenewalDate)) return "Indique a próxima data de renovação.";
    if (draft.nextRenewalDate <= draft.paidOn) return "A próxima renovação tem de ser depois da data do pagamento.";
  }
  return null;
}
