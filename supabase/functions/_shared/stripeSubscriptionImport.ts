// Importação de subscrições que existem no Stripe mas ainda não têm contrato de renovação no FastCRM.
// Só funções puras (sem Deno nem rede), para poderem ser testadas com o vitest.
import { mapStripeSubscription } from "./stripeRenewalStatus.ts";

export type RenewalInterval = "monthly" | "quarterly" | "semi_annual" | "yearly" | "custom";

/** Estados de subscrição Stripe que dão origem a um contrato novo (as canceladas não são importadas). */
export const IMPORTABLE_SUBSCRIPTION_STATUSES = ["active", "trialing", "past_due", "paused"];

export function mapStripeInterval(interval?: string | null, count?: number | null): RenewalInterval {
  const n = count && count > 0 ? count : 1;
  if (interval === "month") {
    if (n === 1) return "monthly";
    if (n === 3) return "quarterly";
    if (n === 6) return "semi_annual";
    if (n === 12) return "yearly";
    return "custom";
  }
  if (interval === "year" && n === 1) return "yearly";
  return "custom";
}

/**
 * Um NIF de pessoa coletiva justifica criar uma ficha de empresa; um NIF de particular fica no contacto.
 * NIF português (9 dígitos, com ou sem "PT"): começados por 5, 6, 7 ou 9 são entidades; 1, 2, 3 e 8 são pessoas.
 * Número de IVA estrangeiro com prefixo do país (ex.: "ESB12345678") é tratado como empresa.
 * Qualquer outro formato não chega para criar uma empresa.
 */
export function taxIdIsCompany(taxId?: string | null): boolean {
  const raw = (taxId || "").replace(/[\s.-]/g, "").toUpperCase();
  if (!raw) return false;
  const pt = /^(?:PT)?(\d{9})$/.exec(raw);
  if (pt) return /^[5679]/.test(pt[1]!);
  return /^[A-Z]{2}[A-Z0-9]{6,}$/.test(raw);
}

const toDate = (s?: number | null) => (s ? new Date(s * 1000).toISOString().split("T")[0] : null);

export interface StripeSubscriptionLike {
  id: string;
  status: string;
  customer: string | { id: string };
  currency?: string | null;
  start_date?: number | null;
  current_period_end?: number | null;
  cancel_at_period_end?: boolean | null;
  cancel_at?: number | null;
  canceled_at?: number | null;
  ended_at?: number | null;
  items?: {
    data?: {
      quantity?: number | null;
      current_period_end?: number | null;
      price?: {
        nickname?: string | null;
        unit_amount?: number | null;
        currency?: string | null;
        product?: string | { id: string; name?: string | null } | null;
        recurring?: { interval?: string | null; interval_count?: number | null } | null;
      } | null;
    }[];
  } | null;
}

/** Linhas a inserir em renewal_contracts e renewal_items para uma subscrição Stripe ainda sem contrato. */
export function buildContractFromSubscription(sub: StripeSubscriptionLike, productNames: Record<string, string> = {}) {
  const lines = sub.items?.data ?? [];
  const mapped = mapStripeSubscription(sub);
  const periodEnd = lines[0]?.current_period_end ?? sub.current_period_end ?? null;
  const nextRenewal = mapped.keepNextRenewal ? toDate(periodEnd) : null;
  const currency = (sub.currency || lines[0]?.price?.currency || "eur").toUpperCase();

  const items = lines.map((line) => {
    const price = line.price ?? {};
    const productId = typeof price.product === "string" ? price.product : price.product?.id ?? "";
    const embeddedName = typeof price.product === "object" ? price.product?.name : null;
    return {
      name: (productNames[productId] || embeddedName || price.nickname || "Subscrição Stripe").trim(),
      item_type: "subscription" as const,
      pricing_model: "fixed" as const,
      qty: line.quantity && line.quantity > 0 ? line.quantity : 1,
      unit_price: (price.unit_amount ?? 0) / 100,
      renewal_interval: mapStripeInterval(price.recurring?.interval, price.recurring?.interval_count),
      next_renewal_date: nextRenewal,
      status: "active" as const,
      meta_json: { source: "stripe_import", stripe_subscription_id: sub.id, stripe_product_id: productId || null },
    };
  });

  const contract = {
    billing_type: "stripe" as const,
    stripe_subscription_id: sub.id,
    stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    status: mapped.status ?? ("active" as const),
    risk_level: mapped.riskHigh ? ("high" as const) : undefined,
    renewal_interval: items[0]?.renewal_interval ?? ("monthly" as RenewalInterval),
    currency,
    start_date: toDate(sub.start_date) ?? undefined,
    next_renewal_date: nextRenewal,
    auto_renew: !mapped.cancelScheduledAt,
    source_type: "manual" as const,
    notes: "Importado automaticamente do Stripe.",
    alert_settings: mapped.cancelScheduledAt ? { stripe_cancel_at: mapped.cancelScheduledAt } : undefined,
  };
  return { contract, items };
}
