/**
 * Pagamento Ifthenpay (Multibanco / MB WAY) nas encomendas da loja online.
 * Regras puras + chamadas à API com fetch injetável (testáveis em Vitest).
 */

export type StorePaymentMethod = "stripe_card" | "mbway" | "multibanco" | "klarna" | "revolut_pay" | "bank_transfer";
export type StorePaymentProvider = "stripe" | "ifthenpay" | "manual";
export type IfthenpayStoreMethod = "mbway" | "multibanco";

export const IFTHENPAY_STORE_METHODS: readonly IfthenpayStoreMethod[] = ["mbway", "multibanco"];

/** MB WAY: 4 minutos para aprovar na app + margem para o callback chegar. */
export const MBWAY_WINDOW_MINUTES = 10;

export type ProviderDecision =
  | { ok: true; provider: StorePaymentProvider }
  | { ok: false; error: string };

/**
 * Decide o fornecedor a partir das definições da loja (store_settings.payment_methods),
 * nunca do browser. Aceita o formato antigo (booleano = Stripe) e o novo
 * `{ enabled, provider }` para MB WAY e Multibanco.
 */
export function resolveStorePaymentProvider(paymentMethods: unknown, method: string): ProviderDecision {
  const pm = (paymentMethods && typeof paymentMethods === "object" ? paymentMethods : {}) as Record<string, unknown>;
  if (method === "stripe_card" || !method) return { ok: true, provider: "stripe" };
  if (method === "bank_transfer") {
    return pm["bank_transfer"] === true ? { ok: true, provider: "manual" } : { ok: false, error: "Transferência bancária indisponível nesta loja" };
  }
  if (method === "klarna") {
    return pm["klarna"] === true ? { ok: true, provider: "stripe" } : { ok: false, error: "Klarna indisponível nesta loja" };
  }
  if (method === "revolut_pay") {
    return pm["revolut_pay"] === true
      ? { ok: true, provider: "stripe" }
      : { ok: false, error: "Revolut Pay indisponível nesta loja" };
  }
  if (method !== "mbway" && method !== "multibanco") return { ok: false, error: "Método de pagamento inválido" };
  const label = method === "mbway" ? "MB WAY" : "Multibanco";
  const v = pm[method];
  if (v === true) return { ok: true, provider: "stripe" };
  if (v && typeof v === "object") {
    const o = v as { enabled?: unknown; provider?: unknown };
    if (o.enabled !== true) return { ok: false, error: `${label} indisponível nesta loja` };
    return { ok: true, provider: o.provider === "ifthenpay" ? "ifthenpay" : "stripe" };
  }
  return { ok: false, error: `${label} indisponível nesta loja` };
}

/** MB WAY só aceita telemóveis portugueses (9 dígitos a começar por 9), sem indicativo. */
export function normalizeMbwayPhone(raw: string | null | undefined): string | null {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.startsWith("00351")) d = d.slice(5);
  else if (d.length === 12 && d.startsWith("351")) d = d.slice(3);
  return /^9\d{8}$/.test(d) ? d : null;
}

/** "30-10-2021" (formato da Ifthenpay) → Date no fim desse dia (UTC+1, cobre a hora de verão de Lisboa). */
export function parseIfthenpayExpiryDate(v: unknown): Date | null {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(v ?? "").trim());
  if (!m) return null;
  const d = new Date(`${m[3]}-${m[2]}-${m[1]}T23:59:59+01:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function paymentExpiry(
  method: IfthenpayStoreMethod,
  now: Date,
  opts: { expiryDays?: number | null | undefined; providerExpiry?: unknown } = {},
): Date {
  if (method === "mbway") return new Date(now.getTime() + MBWAY_WINDOW_MINUTES * 60_000);
  const parsed = parseIfthenpayExpiryDate(opts.providerExpiry);
  if (parsed) return parsed;
  const days = Math.min(30, Math.max(1, Math.floor(Number(opts.expiryDays) || 3)));
  return new Date(now.getTime() + days * 86_400_000);
}

/** Valor do callback: aceita "10.50" e "10,50"; tudo o resto é inválido. */
export function parseCallbackAmount(v: unknown): number | null {
  const s = String(v ?? "").trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Number(s);
}

/** Identificador curto da Ifthenpay (máx. 15 caracteres no MB WAY), alfanumérico. */
export function makeIfthenpayOrderId(random: () => number = Math.random, now = Date.now()): string {
  const ts = now.toString(36).toUpperCase();
  const rnd = Math.floor(random() * 36 ** 4).toString(36).toUpperCase().padStart(4, "0");
  return `LJ${ts}${rnd}`.slice(0, 15);
}

export interface IfthenpayKeys {
  mb_key?: string | null | undefined;
  mbway_key?: string | null | undefined;
  enabled_methods?: string[] | null | undefined;
  is_active?: boolean | null | undefined;
  expiry_days?: number | null | undefined;
}

/** A loja só pode usar a Ifthenpay para um método se a conta estiver ativa, com o método ligado e a chave. */
export function ifthenpayReadyFor(settings: IfthenpayKeys | null | undefined, method: IfthenpayStoreMethod): boolean {
  if (!settings?.is_active) return false;
  const enabled = settings.enabled_methods ?? [];
  if (enabled.length > 0 && !enabled.includes(method)) return false;
  const key = method === "mbway" ? settings.mbway_key : settings.mb_key;
  return typeof key === "string" && key.trim() !== "";
}

export interface IfthenpayRequestResult {
  ok: boolean;
  error?: string | undefined;
  /** Colunas para ifthenpay_payments (sem segredos). */
  row?: Record<string, unknown> | undefined;
  providerExpiry?: unknown;
}

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<any>;
}>;

export const IFTHENPAY_MB_URL = "https://ifthenpay.com/api/multibanco/reference/init";
export const IFTHENPAY_MBWAY_URL = "https://ifthenpay.com/api/spg/payment/mbway";

/** Cria a referência Multibanco ou o pedido MB WAY. O valor vem sempre do servidor. */
export async function requestIfthenpayPayment(
  fetchFn: FetchLike,
  method: IfthenpayStoreMethod,
  settings: IfthenpayKeys,
  input: { orderId: string; amount: number; description: string; phone?: string | null | undefined; email?: string | null | undefined },
): Promise<IfthenpayRequestResult> {
  const amount = input.amount.toFixed(2);
  const description = input.description.slice(0, 100);
  try {
    if (method === "multibanco") {
      const r = await fetchFn(IFTHENPAY_MB_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mbKey: settings.mb_key,
          orderId: input.orderId,
          amount,
          description,
          expiryDays: Math.min(30, Math.max(1, Math.floor(Number(settings.expiry_days) || 3))),
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data?.Reference || !data?.Entity) {
        return { ok: false, error: String(data?.Message || `Multibanco: erro ${r.status}`) };
      }
      return {
        ok: true,
        providerExpiry: data.ExpiryDate,
        row: {
          mb_entidade: String(data.Entity),
          mb_referencia: String(data.Reference),
          metadata: { provider_request_id: data.RequestId ?? null },
        },
      };
    }
    const phone = normalizeMbwayPhone(input.phone);
    if (!phone) return { ok: false, error: "Indique um telemóvel português válido para MB WAY" };
    const r = await fetchFn(IFTHENPAY_MBWAY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mbWayKey: settings.mbway_key,
        orderId: input.orderId,
        amount,
        mobileNumber: phone,
        description,
        ...(input.email ? { email: input.email.slice(0, 100) } : {}),
      }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data?.Status !== "000") {
      return { ok: false, error: String(data?.Message || `MB WAY: erro ${r.status}`) };
    }
    return {
      ok: true,
      row: { mbway_request_id: data.RequestId ?? null, mbway_phone: phone, metadata: {} },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Resposta pública (cliente): só o necessário para pagar, nunca chaves nem dados de outras encomendas. */
export function publicPaymentView(p: {
  method: string;
  status: string;
  amount: number;
  currency?: string | null | undefined;
  mb_entidade?: string | null | undefined;
  mb_referencia?: string | null | undefined;
  mbway_phone?: string | null | undefined;
  expires_at?: string | null | undefined;
}) {
  return {
    method: p.method,
    status: p.status,
    amount: Number(p.amount),
    currency: p.currency || "EUR",
    ...(p.method === "multibanco" ? { entity: p.mb_entidade ?? null, reference: p.mb_referencia ?? null } : {}),
    ...(p.method === "mbway" && p.mbway_phone ? { phone_hint: `••• ••• ${String(p.mbway_phone).slice(-3)}` } : {}),
    expires_at: p.expires_at ?? null,
  };
}

/** Métodos visíveis no checkout (browser): aceita o formato antigo (booleano) e o novo `{ enabled, provider }`. */
export function enabledStorePaymentMethods(paymentMethods: unknown): Record<StorePaymentMethod, boolean> {
  const m = (method: StorePaymentMethod) => resolveStorePaymentProvider(paymentMethods, method).ok;
  return {
    stripe_card: true,
    mbway: m("mbway"),
    multibanco: m("multibanco"),
    klarna: m("klarna"),
    revolut_pay: m("revolut_pay"),
    bank_transfer: m("bank_transfer"),
  };
}

/** Fornecedor configurado para MB WAY / Multibanco (para o ecrã de definições). */
export function storeMethodProvider(paymentMethods: unknown, method: IfthenpayStoreMethod): "stripe" | "ifthenpay" {
  const pm = (paymentMethods && typeof paymentMethods === "object" ? paymentMethods : {}) as Record<string, unknown>;
  const v = pm[method];
  return v && typeof v === "object" && (v as { provider?: unknown }).provider === "ifthenpay" ? "ifthenpay" : "stripe";
}
