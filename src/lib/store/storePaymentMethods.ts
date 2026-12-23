/**
 * Métodos de pagamento da loja (store_settings.payment_methods), lidos e gravados no browser.
 *
 * Formato antigo: `{ stripe_card: true, mbway: true, multibanco: false, bank_transfer: false }` (tudo via Stripe).
 * `klarna: true` = Klarna pela Stripe (desligada por omissão; limites em `_shared/storeKlarna.ts`).
 * `revolut_pay: true` = Revolut Pay pela Stripe (desligado por omissão).
 * Formato novo para MB WAY / Multibanco: `{ enabled: true, provider: "ifthenpay" }`.
 * As regras de decisão são as do servidor (`_shared/storeIfthenpay.ts`), para browser e checkout nunca divergirem.
 */
import {
  enabledStorePaymentMethods,
  storeMethodProvider,
  type IfthenpayStoreMethod,
  type StorePaymentMethod,
} from "../../../supabase/functions/_shared/storeIfthenpay";
import type { PaymentCredentialsStatus } from "@/lib/payments/credentialStatus";

export type StoreMethodProviders = Record<
  IfthenpayStoreMethod,
  "stripe" | "ifthenpay"
>;

export { enabledStorePaymentMethods };

export function readStorePaymentMethods(raw: unknown): {
  enabled: Record<StorePaymentMethod, boolean>;
  providers: StoreMethodProviders;
} {
  return {
    enabled: enabledStorePaymentMethods(raw),
    providers: {
      mbway: storeMethodProvider(raw, "mbway"),
      multibanco: storeMethodProvider(raw, "multibanco"),
    },
  };
}

/**
 * Grava booleanos quando o fornecedor é a Stripe (compatível com leitores antigos)
 * e `{ enabled, provider: "ifthenpay" }` só quando a Ifthenpay foi escolhida.
 */
export function buildStorePaymentMethods(
  enabled: Record<StorePaymentMethod, boolean>,
  providers: StoreMethodProviders,
): Record<string, boolean | { enabled: boolean; provider: "ifthenpay" }> {
  const out: Record<
    string,
    boolean | { enabled: boolean; provider: "ifthenpay" }
  > = {
    stripe_card: true,
    klarna: enabled.klarna === true,
    revolut_pay: enabled.revolut_pay === true,
    bank_transfer: enabled.bank_transfer === true,
  };
  for (const m of ["mbway", "multibanco"] as const) {
    out[m] =
      providers[m] === "ifthenpay"
        ? { enabled: enabled[m] === true, provider: "ifthenpay" }
        : enabled[m] === true;
  }
  return out;
}

const PUBLIC_LABELS: ReadonlyArray<
  readonly [StorePaymentMethod, readonly string[]]
> = [
  ["stripe_card", ["Visa", "Mastercard"]],
  ["mbway", ["MB WAY"]],
  ["multibanco", ["Multibanco"]],
  ["klarna", ["Klarna"]],
  ["revolut_pay", ["Revolut Pay"]],
  ["bank_transfer", ["Transferência"]],
];

/** Nomes a mostrar ao cliente: só os métodos que esta loja aceita mesmo no checkout. */
export function publicPaymentLabels(raw: unknown): string[] {
  const enabled = enabledStorePaymentMethods(raw);
  return PUBLIC_LABELS.flatMap(([method, labels]) =>
    enabled[method] ? labels : [],
  );
}

/** Espelha `ifthenpayReadyFor` do servidor, mas a partir do estado das chaves (o browser nunca as lê). */
export function ifthenpayStoreReadiness(
  settings:
    | {
        is_active?: boolean | null | undefined;
        enabled_methods?: string[] | null | undefined;
      }
    | null
    | undefined,
  credentials: PaymentCredentialsStatus | null | undefined,
): Record<IfthenpayStoreMethod, boolean> {
  const ready = (method: IfthenpayStoreMethod) => {
    if (!settings?.is_active || !credentials) return false;
    const enabled = settings.enabled_methods ?? [];
    if (enabled.length > 0 && !enabled.includes(method)) return false;
    return (
      credentials.ifthenpay[method === "mbway" ? "mbway_key" : "mb_key"]
        ?.configured === true
    );
  };
  return { mbway: ready("mbway"), multibanco: ready("multibanco") };
}
