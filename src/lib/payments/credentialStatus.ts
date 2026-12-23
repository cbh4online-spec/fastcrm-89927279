/**
 * Credenciais de pagamento: o browser nunca lê os valores (migração 0251).
 * Só recebe, via RPC payment_credentials_status, se cada segredo está configurado
 * e um hint com os últimos 4 caracteres.
 */

/** Colunas de ifthenpay_settings que o browser pode ler (sem chaves). */
export const IFTHENPAY_SETTINGS_PUBLIC_COLUMNS =
  "id, workspace_id, is_active, test_mode, mb_entidade, mb_subentidade, enabled_methods, expiry_days, created_at, updated_at";

/** Colunas de workspace_stripe_config que o browser pode ler (sem sk_/whsec_). */
export const STRIPE_CONFIG_PUBLIC_COLUMNS =
  "id, workspace_id, stripe_account_id, stripe_publishable_key, is_active, test_mode, created_at, updated_at";

export const IFTHENPAY_SECRET_FIELDS = ["mb_key", "mbway_key", "cc_key", "payshop_key", "pix_key"] as const;
export type IfthenpaySecretField = (typeof IFTHENPAY_SECRET_FIELDS)[number];

export interface SecretStatus {
  configured: boolean;
  hint: string | null;
}

export interface PaymentCredentialsStatus {
  ifthenpay: Record<IfthenpaySecretField | "anti_phishing_key", SecretStatus>;
  stripe: Record<"secret_key" | "webhook_secret" | "store_webhook_secret", SecretStatus>;
}

const EMPTY: SecretStatus = { configured: false, hint: null };

function toStatus(v: unknown): SecretStatus {
  if (!v || typeof v !== "object") return EMPTY;
  const o = v as Record<string, unknown>;
  const hint = typeof o["hint"] === "string" && o["hint"].length <= 8 ? o["hint"] : null;
  return { configured: o["configured"] === true, hint };
}

/** Normaliza a resposta da RPC; qualquer campo inesperado conta como «não configurado». */
export function parseCredentialsStatus(raw: unknown): PaymentCredentialsStatus {
  type Obj = Record<string, unknown>;
  const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
  const i = obj(obj(raw)["ifthenpay"]);
  const s = obj(obj(raw)["stripe"]);
  return {
    ifthenpay: {
      mb_key: toStatus(i["mb_key"]),
      mbway_key: toStatus(i["mbway_key"]),
      cc_key: toStatus(i["cc_key"]),
      payshop_key: toStatus(i["payshop_key"]),
      pix_key: toStatus(i["pix_key"]),
      anti_phishing_key: toStatus(i["anti_phishing_key"]),
    },
    stripe: {
      secret_key: toStatus(s["secret_key"]),
      webhook_secret: toStatus(s["webhook_secret"]),
      store_webhook_secret: toStatus(s["store_webhook_secret"]),
    },
  };
}

export function describeSecret(status: SecretStatus | undefined): string {
  if (!status?.configured) return "Não configurada";
  return status.hint ? `Configurada (${status.hint})` : "Configurada";
}

/**
 * Prepara a gravação do formulário Ifthenpay. Um campo de chave vazio significa
 * «manter a atual» (o browser não conhece o valor); apagar é uma ação explícita.
 */
export function buildIfthenpayPatch(
  draft: Record<string, string>,
  clear: ReadonlySet<IfthenpaySecretField> = new Set(),
): Record<string, string | number | null> {
  const patch: Record<string, string | number | null> = {};
  for (const [k, v] of Object.entries(draft)) {
    const trimmed = (v ?? "").trim();
    if (k === "expiry_days") {
      const n = parseInt(trimmed, 10);
      if (Number.isFinite(n)) patch[k] = Math.min(30, Math.max(1, n));
    } else if ((IFTHENPAY_SECRET_FIELDS as readonly string[]).includes(k)) {
      if (trimmed !== "") patch[k] = trimmed;
    } else if (k === "mb_entidade" || k === "mb_subentidade") {
      patch[k] = trimmed === "" ? null : trimmed;
    }
  }
  for (const f of clear) {
    if (!(f in patch)) patch[f] = null;
  }
  return patch;
}
