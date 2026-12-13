/**
 * Disponibilidade de cada produto na loja online — regra única partilhada pela
 * loja (src/lib/store/storeAvailability.ts reexporta) e pelo checkout no servidor.
 *
 * Ordem (por workspace/loja, nada fixo por loja no código):
 *   1. products.metadata.store_availability  { mode, lead_time? }  — definido na ficha do produto;
 *   2. store_settings.product_page_config.availability_default { mode, lead_time? } — predefinição da loja;
 *   3. nenhum dos dois → regra anterior (stock_status + track_stock + quantidade − reservado).
 * Um produto «Por encomenda» sem prazo próprio usa o prazo da predefinição da loja, se existir.
 *
 * - Em stock: só vende enquanto houver quantidade disponível (quantidade − reservado > 0).
 * - Por encomenda: vende mesmo com stock zero; a linha da encomenda fica marcada
 *   (fulfilment = "made_to_order") e não mexe no stock físico.
 * - Indisponível: não pode ser adicionado ao carrinho.
 *
 * A quantidade física em stock nunca é alterada por esta regra.
 */

export type StoreAvailabilityMode = "in_stock" | "made_to_order" | "unavailable";

export const MAX_LEAD_TIME_LENGTH = 60;
/** Limite de quantidade por linha (igual a cartStock.ts). */
export const MAX_LINE_QUANTITY = 999;

export interface StoreAvailabilitySetting {
  mode: StoreAvailabilityMode;
  /** Só para «Por encomenda»: prazo de produção e entrega (null = sem prazo indicado). */
  leadTime: string | null;
}

/** Predefinição da loja (store_settings.product_page_config.availability_default); null = sem predefinição. */
export type StoreAvailabilityDefault = StoreAvailabilitySetting | null;

export interface AvailabilityFacts {
  metadata?: unknown;
  /** Lista leve: metadata->store_availability. */
  store_availability?: unknown;
  stock_status?: string | null;
  track_stock?: boolean | null;
  stock_quantity?: number | null;
  stock_reserved?: number | null;
}

function isMode(v: unknown): v is StoreAvailabilityMode {
  return v === "in_stock" || v === "made_to_order" || v === "unavailable";
}

function cleanLeadTime(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, MAX_LEAD_TIME_LENGTH) : null;
}

/** Lê metadata.store_availability (ou o valor já extraído). null = produto sem configuração. */
export function parseStoreAvailability(raw: unknown): StoreAvailabilitySetting | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!isMode(obj.mode)) return null;
  return {
    mode: obj.mode,
    leadTime: obj.mode === "made_to_order" ? cleanLeadTime(obj.lead_time) : null,
  };
}

/** Lê a predefinição da loja a partir de store_settings.product_page_config. */
export function parseStoreAvailabilityDefault(productPageConfig: unknown): StoreAvailabilityDefault {
  if (!productPageConfig || typeof productPageConfig !== "object") return null;
  return parseStoreAvailability((productPageConfig as Record<string, unknown>).availability_default);
}

/**
 * Disponibilidade efetiva: a do produto, senão a predefinição da loja (null = regra anterior).
 * «Por encomenda» sem prazo próprio herda o prazo da predefinição da loja.
 */
export function effectiveStoreAvailability(
  p: AvailabilityFacts | null | undefined,
  storeDefault?: StoreAvailabilityDefault,
): StoreAvailabilitySetting | null {
  const own = storeAvailabilityOf(p);
  const base = own ?? storeDefault ?? null;
  if (!base) return null;
  if (base.mode === "made_to_order" && !base.leadTime && storeDefault?.mode === "made_to_order" && storeDefault.leadTime) {
    return { mode: base.mode, leadTime: storeDefault.leadTime };
  }
  return base;
}

export function storeAvailabilityOf(p: AvailabilityFacts | null | undefined): StoreAvailabilitySetting | null {
  if (!p) return null;
  if (p.store_availability !== undefined && p.store_availability !== null) {
    return parseStoreAvailability(p.store_availability);
  }
  const meta = p.metadata && typeof p.metadata === "object" ? (p.metadata as Record<string, unknown>) : null;
  return parseStoreAvailability(meta?.store_availability);
}

/** Devolve o metadata com a disponibilidade (null = remover e voltar à regra anterior). */
export function withStoreAvailability(
  metadata: unknown,
  setting: { mode: StoreAvailabilityMode; leadTime?: string | null } | null,
): Record<string, unknown> {
  const base = metadata && typeof metadata === "object" ? { ...(metadata as Record<string, unknown>) } : {};
  if (!setting || !isMode(setting.mode)) {
    delete base.store_availability;
    return base;
  }
  const lead = setting.mode === "made_to_order" ? cleanLeadTime(setting.leadTime) : null;
  base.store_availability = lead ? { mode: setting.mode, lead_time: lead } : { mode: setting.mode };
  return base;
}

/** Quantidade vendável a partir do stock físico (quantidade − reservado). null = sem quantidade registada. */
export function physicalAvailable(p: AvailabilityFacts): number | null {
  if (typeof p.stock_quantity !== "number") return null;
  const reserved = typeof p.stock_reserved === "number" && p.stock_reserved > 0 ? p.stock_reserved : 0;
  return Math.max(0, Math.floor(p.stock_quantity - reserved));
}

export type StorePurchaseCheck =
  | { ok: true; madeToOrder: boolean; leadTime: string | null }
  | { ok: false; reason: "unavailable" | "out_of_stock" | "insufficient_stock"; available: number };

/** Pode comprar `requested` unidades? Mesma regra no carrinho e no servidor. */
export function evaluateStorePurchase(
  p: AvailabilityFacts,
  requested: number,
  storeDefault?: StoreAvailabilityDefault,
): StorePurchaseCheck {
  const setting = effectiveStoreAvailability(p, storeDefault);

  if (setting?.mode === "unavailable") return { ok: false, reason: "unavailable", available: 0 };
  if (setting?.mode === "made_to_order") return { ok: true, madeToOrder: true, leadTime: setting.leadTime };

  if (setting?.mode === "in_stock") {
    // Explicitamente «Em stock»: só com quantidade física disponível
    if (p.stock_status === "out_of_stock") return { ok: false, reason: "out_of_stock", available: 0 };
    const available = physicalAvailable(p) ?? 0;
    if (available <= 0) return { ok: false, reason: "out_of_stock", available: 0 };
    if (requested > available) return { ok: false, reason: "insufficient_stock", available };
    return { ok: true, madeToOrder: false, leadTime: null };
  }

  // Sem configuração: regra anterior (espelha src/lib/store/cartStock.ts)
  if (p.stock_status === "out_of_stock") return { ok: false, reason: "out_of_stock", available: 0 };
  if (!p.track_stock) return { ok: true, madeToOrder: false, leadTime: null };
  const available = physicalAvailable(p);
  if (available === null) return { ok: true, madeToOrder: false, leadTime: null };
  if (available <= 0) return { ok: false, reason: "out_of_stock", available: 0 };
  if (requested > available) return { ok: false, reason: "insufficient_stock", available };
  return { ok: true, madeToOrder: false, leadTime: null };
}

export type AvailabilityLevel = "in_stock" | "low_stock" | "made_to_order" | "out_of_stock" | "unavailable";

export interface StoreAvailabilityDisplay {
  level: AvailabilityLevel;
  label: string;
  /** Pode ser adicionado ao carrinho (1 unidade). */
  purchasable: boolean;
  madeToOrder: boolean;
  leadTime: string | null;
  /** «Por encomenda — produção e entrega: <prazo>» ou só «Por encomenda» sem prazo (só por encomenda). */
  detail: string | null;
  /** Avisos de unidades restantes só fazem sentido com stock físico à venda. */
  showStockUrgency: boolean;
}

export function madeToOrderDetail(leadTime: string | null | undefined): string {
  const lead = cleanLeadTime(leadTime);
  return lead ? `Por encomenda — produção e entrega: ${lead}` : "Por encomenda";
}

const LOW_STOCK_THRESHOLD = 5;

/** O que a loja mostra (distintivo, botão de compra) para o produto. */
export function storeAvailabilityDisplay(
  p: AvailabilityFacts,
  storeDefault?: StoreAvailabilityDefault,
): StoreAvailabilityDisplay {
  const check = evaluateStorePurchase(p, 1, storeDefault);
  const setting = effectiveStoreAvailability(p, storeDefault);

  if (check.ok === false) {
    const unavailable = check.reason === "unavailable";
    return {
      level: unavailable ? "unavailable" : "out_of_stock",
      label: unavailable ? "Indisponível" : "Esgotado",
      purchasable: false,
      madeToOrder: false,
      leadTime: null,
      detail: null,
      showStockUrgency: false,
    };
  }
  if (check.madeToOrder) {
    return {
      level: "made_to_order",
      label: "Por encomenda",
      purchasable: true,
      madeToOrder: true,
      leadTime: check.leadTime,
      detail: madeToOrderDetail(check.leadTime),
      showStockUrgency: false,
    };
  }
  const available = physicalAvailable(p);
  const counted = setting?.mode === "in_stock" || (!!p.track_stock && available !== null);
  const low = counted && available !== null && available < LOW_STOCK_THRESHOLD;
  return {
    level: low ? "low_stock" : "in_stock",
    label: low ? "Últimas unidades" : "Em stock",
    purchasable: true,
    madeToOrder: false,
    leadTime: null,
    detail: null,
    showStockUrgency: true,
  };
}

/** Valor schema.org de availability para a ficha de produto. */
export function schemaAvailability(display: Pick<StoreAvailabilityDisplay, "level">): string {
  if (display.level === "made_to_order") return "https://schema.org/MadeToOrder";
  if (display.level === "unavailable") return "https://schema.org/Discontinued";
  if (display.level === "out_of_stock") return "https://schema.org/OutOfStock";
  return "https://schema.org/InStock";
}
