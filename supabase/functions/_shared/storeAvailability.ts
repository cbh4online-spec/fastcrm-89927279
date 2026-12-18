/**
 * Disponibilidade de cada produto na loja online — regra única partilhada pela
 * loja (src/lib/store/storeAvailability.ts reexporta) e pelo checkout no servidor.
 *
 * Estados (distintos; nenhum implica o prazo de outro):
 *   - Em stock (in_stock): só vende enquanto houver quantidade disponível (quantidade − reservado > 0);
 *   - Entrega rápida/imediata (quick_delivery): pronto a enviar; segue a regra de stock normal
 *     (com controlo de stock só vende com quantidade; sem controlo vende);
 *   - Por encomenda (made_to_order): vende mesmo com stock zero; a linha da encomenda fica marcada
 *     (fulfilment = "made_to_order") e não mexe no stock físico;
 *   - Indisponível (unavailable): não pode ser adicionado ao carrinho.
 *
 * Origem do estado (por workspace/loja, nada fixo por loja no código):
 *   1. products.metadata.store_availability { mode, lead_time? } — ficha do produto;
 *   2. store_settings.product_page_config.availability_default { mode } — predefinição da loja;
 *   3. nenhum → regra anterior (stock_status + track_stock + quantidade − reservado), tratada como «Em stock».
 *
 * Prazo (nunca inventado): prazo do produto → prazo da loja para esse estado
 * (product_page_config.lead_times[estado]; para «Em stock» também store_settings.delivery_business_days).
 * Sem prazo configurado → «prazo a confirmar» (leadTimeMissing = true), nunca uma data calculada.
 *
 * A quantidade física em stock nunca é alterada por esta regra.
 */

export type StoreAvailabilityMode = "in_stock" | "quick_delivery" | "made_to_order" | "unavailable";
/** Estados que vendem e por isso têm prazo de entrega. */
export type StoreLeadTimeMode = "in_stock" | "quick_delivery" | "made_to_order";

export const STORE_LEAD_TIME_MODES: readonly StoreLeadTimeMode[] = ["in_stock", "quick_delivery", "made_to_order"];

export const MAX_LEAD_TIME_LENGTH = 60;
/** Limite de quantidade por linha (igual a cartStock.ts). */
export const MAX_LINE_QUANTITY = 999;

export interface StoreAvailabilitySetting {
  mode: StoreAvailabilityMode;
  /** Prazo de entrega próprio (estados que vendem); null = sem prazo próprio. */
  leadTime: string | null;
}

/**
 * Predefinições da loja (store_settings): estado predefinido (opcional) e prazo por estado.
 * null = loja sem nenhuma predefinição.
 */
export interface StoreAvailabilityDefaults {
  /** Estado aplicado aos produtos sem estado próprio; null = regra de stock. */
  mode: StoreAvailabilityMode | null;
  /** Prazo do estado predefinido (atalho de leadTimes[mode]). */
  leadTime: string | null;
  /** Prazo por estado, usado pelos produtos sem prazo próprio. */
  leadTimes: Partial<Record<StoreLeadTimeMode, string>>;
}
export type StoreAvailabilityDefault = StoreAvailabilityDefaults | null;

export interface AvailabilityFacts {
  metadata?: unknown;
  /** Lista leve: metadata->store_availability. */
  store_availability?: unknown;
  stock_status?: string | null | undefined;
  track_stock?: boolean | null | undefined;
  stock_quantity?: number | null | undefined;
  stock_reserved?: number | null | undefined;
}

function isMode(v: unknown): v is StoreAvailabilityMode {
  return v === "in_stock" || v === "quick_delivery" || v === "made_to_order" || v === "unavailable";
}

export function isLeadTimeMode(v: unknown): v is StoreLeadTimeMode {
  return v === "in_stock" || v === "quick_delivery" || v === "made_to_order";
}

export function cleanLeadTime(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, MAX_LEAD_TIME_LENGTH) : null;
}

/** Lê metadata.store_availability (ou o valor já extraído). null = produto sem configuração. */
export function parseStoreAvailability(raw: unknown): StoreAvailabilitySetting | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!isMode(obj["mode"])) return null;
  return {
    mode: obj["mode"],
    leadTime: isLeadTimeMode(obj["mode"]) ? cleanLeadTime(obj["lead_time"]) : null,
  };
}

function businessDaysText(n: unknown): string | null {
  const d = typeof n === "number" ? n : typeof n === "string" && /^\d+$/.test(n) ? Number(n) : NaN;
  if (!Number.isInteger(d) || d < 1 || d > 60) return null;
  return `${d} ${d === 1 ? "dia útil" : "dias úteis"}`;
}

/**
 * Lê as predefinições da loja a partir de store_settings.product_page_config
 * (availability_default + lead_times) e, para «Em stock», do prazo de entrega do vendedor
 * (store_settings.delivery_business_days), quando configurado.
 */
export function parseStoreAvailabilityDefault(
  productPageConfig: unknown,
  sellerDeliveryBusinessDays?: unknown,
): StoreAvailabilityDefault {
  const cfg = productPageConfig && typeof productPageConfig === "object" ? (productPageConfig as Record<string, unknown>) : {};
  const def = parseStoreAvailability(cfg["availability_default"]);
  const leadTimes: Partial<Record<StoreLeadTimeMode, string>> = {};
  const rawTimes = cfg["lead_times"] && typeof cfg["lead_times"] === "object" ? (cfg["lead_times"] as Record<string, unknown>) : {};
  for (const m of STORE_LEAD_TIME_MODES) {
    const t = cleanLeadTime(rawTimes[m]);
    if (t) leadTimes[m] = t;
  }
  // Compatibilidade (PR 100): prazo guardado junto do estado predefinido
  if (def && isLeadTimeMode(def.mode) && def.leadTime && !leadTimes[def.mode]) leadTimes[def.mode] = def.leadTime;
  if (!leadTimes.in_stock) {
    const days = businessDaysText(sellerDeliveryBusinessDays);
    if (days) leadTimes.in_stock = days;
  }
  const mode = def?.mode ?? null;
  if (!mode && Object.keys(leadTimes).length === 0) return null;
  return { mode, leadTime: mode && isLeadTimeMode(mode) ? leadTimes[mode] ?? null : null, leadTimes };
}

/**
 * Estado efetivo: o do produto, senão o estado predefinido da loja (null = regra de stock).
 * O prazo devolvido é o efetivo: o do produto, senão o da loja para esse estado.
 */
export function effectiveStoreAvailability(
  p: AvailabilityFacts | null | undefined,
  storeDefault?: StoreAvailabilityDefault,
): StoreAvailabilitySetting | null {
  const own = storeAvailabilityOf(p);
  const mode = own?.mode ?? storeDefault?.mode ?? null;
  if (!mode) return null;
  return { mode, leadTime: resolveLeadTime(mode, own?.leadTime ?? null, storeDefault) };
}

/** Prazo do produto, senão o da loja para o estado; null = por configurar. */
export function resolveLeadTime(
  mode: StoreAvailabilityMode,
  ownLeadTime: string | null | undefined,
  storeDefault?: StoreAvailabilityDefault,
): string | null {
  if (!isLeadTimeMode(mode)) return null;
  return cleanLeadTime(ownLeadTime) ?? storeDefault?.leadTimes?.[mode] ?? null;
}

export function storeAvailabilityOf(p: AvailabilityFacts | null | undefined): StoreAvailabilitySetting | null {
  if (!p) return null;
  if (p.store_availability !== undefined && p.store_availability !== null) {
    return parseStoreAvailability(p.store_availability);
  }
  const meta = p.metadata && typeof p.metadata === "object" ? (p.metadata as Record<string, unknown>) : null;
  return parseStoreAvailability(meta?.["store_availability"]);
}

/** Devolve o metadata com a disponibilidade (null = remover e voltar à regra anterior). */
export function withStoreAvailability(
  metadata: unknown,
  setting: { mode: StoreAvailabilityMode; leadTime?: string | null | undefined } | null,
): Record<string, unknown> {
  const base = metadata && typeof metadata === "object" ? { ...(metadata as Record<string, unknown>) } : {};
  if (!setting || !isMode(setting.mode)) {
    delete base["store_availability"];
    return base;
  }
  const lead = isLeadTimeMode(setting.mode) ? cleanLeadTime(setting.leadTime) : null;
  base["store_availability"] = lead ? { mode: setting.mode, lead_time: lead } : { mode: setting.mode };
  return base;
}

/** Quantidade vendável a partir do stock físico (quantidade − reservado). null = sem quantidade registada. */
export function physicalAvailable(p: AvailabilityFacts): number | null {
  if (typeof p.stock_quantity !== "number") return null;
  const reserved = typeof p.stock_reserved === "number" && p.stock_reserved > 0 ? p.stock_reserved : 0;
  return Math.max(0, Math.floor(p.stock_quantity - reserved));
}

export type StorePurchaseCheck =
  | {
      ok: true;
      /** Estado efetivo usado na venda (sem configuração = «Em stock»). */
      mode: StoreLeadTimeMode;
      madeToOrder: boolean;
      /** Prazo efetivo; null = prazo a confirmar (por configurar). */
      leadTime: string | null;
    }
  | { ok: false; reason: "unavailable" | "out_of_stock" | "insufficient_stock"; available: number };

function stockRule(
  p: AvailabilityFacts,
  requested: number,
  strict: boolean,
): { ok: true } | { ok: false; reason: "out_of_stock" | "insufficient_stock"; available: number } {
  if (p.stock_status === "out_of_stock") return { ok: false, reason: "out_of_stock", available: 0 };
  if (strict) {
    // Explicitamente «Em stock»: só com quantidade física disponível
    const available = physicalAvailable(p) ?? 0;
    if (available <= 0) return { ok: false, reason: "out_of_stock", available: 0 };
    if (requested > available) return { ok: false, reason: "insufficient_stock", available };
    return { ok: true };
  }
  // Regra anterior (espelha src/lib/store/cartStock.ts)
  if (!p.track_stock) return { ok: true };
  const available = physicalAvailable(p);
  if (available === null) return { ok: true };
  if (available <= 0) return { ok: false, reason: "out_of_stock", available: 0 };
  if (requested > available) return { ok: false, reason: "insufficient_stock", available };
  return { ok: true };
}

/** Pode comprar `requested` unidades? Mesma regra no carrinho e no servidor. */
export function evaluateStorePurchase(
  p: AvailabilityFacts,
  requested: number,
  storeDefault?: StoreAvailabilityDefault,
): StorePurchaseCheck {
  const setting = effectiveStoreAvailability(p, storeDefault);
  const mode: StoreAvailabilityMode = setting?.mode ?? "in_stock";

  if (mode === "unavailable") return { ok: false, reason: "unavailable", available: 0 };
  if (mode === "made_to_order") return { ok: true, mode, madeToOrder: true, leadTime: setting?.leadTime ?? null };

  // «Em stock» explícito exige quantidade; «Entrega rápida» e sem configuração seguem a regra anterior
  const stock = stockRule(p, requested, setting?.mode === "in_stock");
  if (stock.ok === false) return stock;
  const leadTime = setting ? setting.leadTime : resolveLeadTime("in_stock", null, storeDefault);
  return { ok: true, mode, madeToOrder: false, leadTime };
}

export type AvailabilityLevel =
  | "in_stock"
  | "low_stock"
  | "quick_delivery"
  | "made_to_order"
  | "out_of_stock"
  | "unavailable";

export interface StoreAvailabilityDisplay {
  level: AvailabilityLevel;
  label: string;
  /** Pode ser adicionado ao carrinho (1 unidade). */
  purchasable: boolean;
  madeToOrder: boolean;
  /** Prazo efetivo (produto ou loja); null quando não há prazo configurado. */
  leadTime: string | null;
  /** Vende, mas nem o produto nem a loja definem o prazo: mostrar «prazo a confirmar». */
  leadTimeMissing: boolean;
  /** Linha de prazo para a ficha/carrinho; null quando não vende. Nunca uma data calculada. */
  detail: string | null;
  /** Avisos de unidades restantes só fazem sentido com stock físico à venda. */
  showStockUrgency: boolean;
}

export const LEAD_TIME_TO_CONFIRM = "prazo a confirmar";

export function madeToOrderDetail(leadTime: string | null | undefined): string {
  const lead = cleanLeadTime(leadTime);
  return lead ? `Por encomenda — produção e entrega: ${lead}` : `Por encomenda — ${LEAD_TIME_TO_CONFIRM}`;
}

export function quickDeliveryDetail(leadTime: string | null | undefined): string {
  const lead = cleanLeadTime(leadTime);
  return lead ? `Entrega rápida — entrega: ${lead}` : `Entrega rápida — ${LEAD_TIME_TO_CONFIRM}`;
}

export function inStockDetail(leadTime: string | null | undefined): string {
  const lead = cleanLeadTime(leadTime);
  return lead ? `Entrega: ${lead}` : "Prazo de entrega a confirmar";
}

/** Texto de prazo para um estado que vende. */
export function leadTimeDetail(mode: StoreLeadTimeMode, leadTime: string | null | undefined): string {
  if (mode === "made_to_order") return madeToOrderDetail(leadTime);
  if (mode === "quick_delivery") return quickDeliveryDetail(leadTime);
  return inStockDetail(leadTime);
}

const LOW_STOCK_THRESHOLD = 5;

/** O que a loja mostra (distintivo, prazo, botão de compra) para o produto. */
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
      leadTimeMissing: false,
      detail: null,
      showStockUrgency: false,
    };
  }
  const base = {
    purchasable: true,
    leadTime: check.leadTime,
    leadTimeMissing: check.leadTime === null,
    detail: leadTimeDetail(check.mode, check.leadTime),
  };
  if (check.madeToOrder) {
    return { ...base, level: "made_to_order", label: "Por encomenda", madeToOrder: true, showStockUrgency: false };
  }
  const available = physicalAvailable(p);
  const counted = setting?.mode === "in_stock" || (!!p.track_stock && available !== null);
  const low = counted && available !== null && available < LOW_STOCK_THRESHOLD;
  if (check.mode === "quick_delivery") {
    return {
      ...base,
      level: low ? "low_stock" : "quick_delivery",
      label: low ? "Últimas unidades" : "Entrega rápida",
      madeToOrder: false,
      showStockUrgency: true,
    };
  }
  return {
    ...base,
    level: low ? "low_stock" : "in_stock",
    label: low ? "Últimas unidades" : "Em stock",
    madeToOrder: false,
    showStockUrgency: true,
  };
}

/** Resumo numa linha (estado + prazo), sem repetir o estado quando o texto do prazo já o inclui. */
export function availabilitySummary(d: Pick<StoreAvailabilityDisplay, "level" | "label" | "detail" | "purchasable">): string {
  if (!d.purchasable || !d.detail) return d.label;
  return d.level === "in_stock" || d.level === "low_stock" ? `${d.label} · ${d.detail}` : d.detail;
}

/** Valor schema.org de availability para a ficha de produto. */
export function schemaAvailability(display: Pick<StoreAvailabilityDisplay, "level">): string {
  if (display.level === "made_to_order") return "https://schema.org/MadeToOrder";
  if (display.level === "unavailable") return "https://schema.org/Discontinued";
  if (display.level === "out_of_stock") return "https://schema.org/OutOfStock";
  return "https://schema.org/InStock";
}

/** Texto de prazo de uma linha de encomenda guardada (store_orders.items); "" em encomendas antigas sem dados. */
export function orderLineLeadTimeText(line: { fulfilment?: string | undefined; lead_time?: string | null | undefined; lead_time_missing?: boolean | undefined }): string {
  if (line.fulfilment === "made_to_order") return madeToOrderDetail(line.lead_time);
  if (line.fulfilment === "quick_delivery") return quickDeliveryDetail(line.lead_time);
  if (line.lead_time || line.lead_time_missing) return inStockDetail(line.lead_time);
  return "";
}
