/**
 * Linhas do checkout de um plano FastCRM.
 *
 * Modelo de preços (dez 2026): pack por empresa (preço fixo) + base por utilizador.
 * O pack vai sempre em primeiro lugar, porque os webhooks leem `items.data[0]`
 * para identificar o plano; a linha por utilizador só entra quando o plano tem
 * preço por utilizador sincronizado no Stripe para o intervalo escolhido.
 */

export type CheckoutInterval = "month" | "year";

export interface PlanStripePrices {
  stripe_price_id_monthly: string | null;
  stripe_price_id_annual: string | null;
  stripe_seat_price_id_monthly?: string | null;
  stripe_seat_price_id_annual?: string | null;
}

export interface CheckoutLineItem {
  price: string;
  quantity: number;
}

/** Número de utilizadores a cobrar: o pedido, senão os membros do workspace, mínimo 1, máximo 500. */
export function resolveSeatCount(requested: unknown, memberCount: number | null | undefined): number {
  const fromRequest = typeof requested === "number" && Number.isFinite(requested) ? Math.floor(requested) : NaN;
  const base = Number.isFinite(fromRequest) && fromRequest > 0 ? fromRequest : Math.floor(memberCount ?? 0);
  return Math.min(500, Math.max(1, base));
}

export function buildPlanLineItems(
  plan: PlanStripePrices,
  interval: CheckoutInterval,
  seats: number,
): { items: CheckoutLineItem[]; packPriceId: string | null; seatPriceId: string | null } {
  const packPriceId = interval === "year" ? plan.stripe_price_id_annual : plan.stripe_price_id_monthly;
  const seatPriceId =
    (interval === "year" ? plan.stripe_seat_price_id_annual : plan.stripe_seat_price_id_monthly) ?? null;
  const items: CheckoutLineItem[] = [];
  if (packPriceId) items.push({ price: packPriceId, quantity: 1 });
  if (packPriceId && seatPriceId) items.push({ price: seatPriceId, quantity: Math.max(1, Math.floor(seats)) });
  return { items, packPriceId: packPriceId ?? null, seatPriceId };
}
