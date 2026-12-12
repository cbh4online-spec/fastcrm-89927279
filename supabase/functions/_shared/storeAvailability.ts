/**
 * Disponibilidade de cada produto na loja online — regra única partilhada pela
 * loja (src/lib/store/storeAvailability.ts reexporta) e pelo checkout no servidor.
 *
 * Configuração por produto em products.metadata.store_availability:
 *   { mode: "in_stock" | "made_to_order" | "unavailable", lead_time?: "1 mês" }
 * Sem configuração (produtos existentes) mantém-se a regra anterior
 * (stock_status + track_stock + quantidade − reservado).
 *
 * - Em stock: só vende enquanto houver quantidade disponível (quantidade − reservado > 0).
 * - Por encomenda: vende mesmo com stock zero; a linha da encomenda fica marcada
 *   (fulfilment = "made_to_order") e não mexe no stock físico.
 * - Indisponível: não pode ser adicionado ao carrinho.
 *
 * A quantidade física em stock nunca é alterada por esta regra.
 */

export type StoreAvailabilityMode = "in_stock" | "made_to_order" | "unavailable";

export const DEFAULT_MADE_TO_ORDER_LEAD_TIME = "1 mês";
export const MAX_LEAD_TIME_LENGTH = 60;
/** Limite de quantidade por linha (igual a cartStock.ts). */
export const MAX_LINE_QUANTITY = 999;

export interface StoreAvailabilitySetting {
  mode: StoreAvailabilityMode;
  /** Só para «Por encomenda»: prazo de produção e entrega. */
  leadTime: string | null;
}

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
    leadTime: obj.mode === "made_to_order" ? cleanLeadTime(obj.lead_time) ?? DEFAULT_MADE_TO_ORDER_LEAD_TIME : null,
  };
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
  base.store_availability =
    setting.mode === "made_to_order"
      ? { mode: setting.mode, lead_time: cleanLeadTime(setting.leadTime) ?? DEFAULT_MADE_TO_ORDER_LEAD_TIME }
      : { mode: setting.mode };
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
export function evaluateStorePurchase(p: AvailabilityFacts, requested: number): StorePurchaseCheck {
  const setting = storeAvailabilityOf(p);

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
  /** «Por encomenda — produção e entrega: 1 mês» (só por encomenda). */
  detail: string | null;
  /** Avisos de unidades restantes só fazem sentido com stock físico à venda. */
  showStockUrgency: boolean;
}

export function madeToOrderDetail(leadTime: string | null | undefined): string {
  return `Por encomenda — produção e entrega: ${cleanLeadTime(leadTime) ?? DEFAULT_MADE_TO_ORDER_LEAD_TIME}`;
}

const LOW_STOCK_THRESHOLD = 5;

/** O que a loja mostra (distintivo, botão de compra) para o produto. */
export function storeAvailabilityDisplay(p: AvailabilityFacts): StoreAvailabilityDisplay {
  const check = evaluateStorePurchase(p, 1);
  const setting = storeAvailabilityOf(p);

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
