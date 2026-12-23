/**
 * Preço de um plano FastCRM a mostrar antes do checkout:
 * pack por empresa + preço por utilizador × membros do workspace.
 * Os valores anuais em billing_plans são totais do ano (12 meses).
 */
export interface PlanPriceInput {
  monthly_price: number | null;
  annual_price: number | null;
  seat_price_monthly?: number | null | undefined;
  seat_price_annual?: number | null | undefined;
}

export interface PlanPriceDisplay {
  pack: number | null;
  seat: number | null;
  seats: number;
  total: number | null;
}

export function computePlanPrice(plan: PlanPriceInput, interval: "month" | "year", seats: number): PlanPriceDisplay {
  const pack = interval === "year" ? plan.annual_price : plan.monthly_price;
  const seatRaw = interval === "year" ? plan.seat_price_annual : plan.seat_price_monthly;
  const seat = seatRaw ?? null;
  const n = Math.max(1, Math.floor(seats || 1));
  const total = pack == null ? null : Number(pack) + (seat != null ? Number(seat) * n : 0);
  return { pack: pack == null ? null : Number(pack), seat: seat == null ? null : Number(seat), seats: n, total };
}

export function formatEur(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(2).replace(".", ",")}€`;
}
