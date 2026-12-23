/**
 * Opções de produto da loja online (medida, cor, tecido, material, estrado, colchão,
 * sistema elevatório, outra).
 *
 * Fonte única partilhada pela loja (src/lib/store/productOptions.ts reexporta)
 * e pelo checkout no servidor (create-store-checkout). Sem dependências externas,
 * para correr em Deno e no browser.
 *
 * Configuração por produto em products.metadata.store_options:
 *   - versão 1 (PR 94, continua a ser lida): { version: 1, groups: [{ kind, required, values: [texto] }] }
 *     com kind ∈ material | fabric | size; sem preço nem disponibilidade.
 *   - versão 2: { version: 2, groups: [{ id, kind, label?, required, included_in_base_price,
 *       values: [{ label, price_delta?, availability?: { mode, lead_time? } }] }] }
 *
 * Regras:
 *   - Nada é inventado: só existem os grupos e valores configurados na ficha do produto.
 *   - price_delta é o acréscimo (ou desconto) ao preço do produto, no mesmo regime do preço da
 *     loja (o preço final que o cliente vê). Sem price_delta = 0.
 *   - included_in_base_price indica que o componente do grupo (ex.: estrado) já está no preço base.
 *   - availability num valor substitui a disponibilidade do produto para a linha que o escolhe
 *     (ex.: uma cor em entrega rápida, outra por encomenda).
 *   - O preço da linha é sempre recalculado no servidor (store-pricing.ts) a partir desta
 *     configuração; o preço enviado pelo browser nunca é usado.
 *   - A escolha fica em store_orders.items[].options (com o acréscimo de cada escolha).
 *   - As opções não mexem no stock.
 */

import {
  cleanLeadTime,
  parseStoreAvailability,
  type StoreAvailabilityMode,
  type StoreAvailabilitySetting,
} from "./storeAvailability.ts";

export type StoreOptionKind =
  | "size"
  | "color"
  | "fabric"
  | "material"
  | "bed_base"
  | "mattress"
  | "lift_system"
  | "other";

export const STORE_OPTION_KINDS: ReadonlyArray<{ kind: StoreOptionKind; label: string }> = [
  { kind: "material", label: "Material" },
  { kind: "fabric", label: "Tecido" },
  { kind: "size", label: "Tamanho" },
  { kind: "color", label: "Cor" },
  { kind: "bed_base", label: "Estrado" },
  { kind: "mattress", label: "Colchão" },
  { kind: "lift_system", label: "Sistema elevatório" },
  { kind: "other", label: "Opção" },
];

/** Tipos da versão 1 (ordem fixa nessa versão). */
const V1_KINDS: readonly StoreOptionKind[] = ["material", "fabric", "size"];

export const MAX_OPTION_GROUPS = 12;
export const MAX_OPTION_VALUES = 60;
export const MAX_OPTION_VALUE_LENGTH = 80;
export const MAX_OPTION_LABEL_LENGTH = 40;
/** Limite de segurança do acréscimo por escolha (valor absoluto, na moeda do produto). */
export const MAX_OPTION_PRICE_DELTA = 100_000;

export interface StoreOptionValue {
  label: string;
  /** Acréscimo ao preço do produto (pode ser 0 ou negativo); 2 casas decimais. */
  priceDelta: number;
  /** Disponibilidade própria deste valor; null = a do produto. */
  availability: StoreAvailabilitySetting | null;
}

export interface StoreOptionGroup {
  /** Identificador estável do grupo no produto (v1: o próprio kind). */
  id: string;
  kind: StoreOptionKind;
  label: string;
  required: boolean;
  /** O componente deste grupo já está incluído no preço base do produto. */
  includedInBasePrice: boolean;
  values: StoreOptionValue[];
}

/** Escolha do cliente guardada no carrinho e na linha da encomenda. */
export interface SelectedStoreOption {
  kind: StoreOptionKind;
  label: string;
  value: string;
  /** Grupo (v2). Linhas antigas não o têm: usa-se o kind. */
  group?: string | undefined;
  /** Acréscimo desta escolha por unidade, calculado no servidor a partir da ficha. */
  price_delta?: number | undefined;
}

export function optionKindLabel(kind: StoreOptionKind): string {
  return STORE_OPTION_KINDS.find((k) => k.kind === kind)?.label ?? kind;
}

function isKind(v: unknown): v is StoreOptionKind {
  return STORE_OPTION_KINDS.some((k) => k.kind === v);
}

function cleanText(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim();
  if (!t) return null;
  return t.slice(0, max);
}

function cleanValue(v: unknown): string | null {
  return cleanText(v, MAX_OPTION_VALUE_LENGTH);
}

export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function cleanDelta(v: unknown): number {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v.replace(",", ".")) : 0;
  if (!Number.isFinite(n)) return 0;
  return roundMoney(Math.max(-MAX_OPTION_PRICE_DELTA, Math.min(MAX_OPTION_PRICE_DELTA, n)));
}

function cleanGroupId(v: unknown, fallback: string): string {
  if (typeof v === "string") {
    const id = v.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
    if (id) return id;
  }
  return fallback;
}

const norm = (s: string) => s.toLocaleLowerCase("pt-PT");

function parseValues(raw: unknown, withExtras: boolean): StoreOptionValue[] {
  const list = Array.isArray(raw) ? raw : [];
  const seen = new Set<string>();
  const values: StoreOptionValue[] = [];
  for (const v of list) {
    const obj = v && typeof v === "object" ? (v as Record<string, unknown>) : null;
    const label = cleanValue(obj ? obj["label"] : v);
    if (!label) continue;
    const key = norm(label);
    if (seen.has(key)) continue;
    seen.add(key);
    values.push({
      label,
      priceDelta: withExtras && obj ? cleanDelta(obj["price_delta"]) : 0,
      availability: withExtras && obj ? parseStoreAvailability(obj["availability"]) : null,
    });
    if (values.length >= MAX_OPTION_VALUES) break;
  }
  return values;
}

/** Lê e normaliza a configuração guardada no produto (v1 ou v2). Grupos sem valores são ignorados. */
export function parseStoreOptions(metadata: unknown): StoreOptionGroup[] {
  const meta = metadata && typeof metadata === "object" ? (metadata as Record<string, unknown>) : null;
  const raw = meta?.["store_options"];
  const cfg = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
  const groupsRaw = cfg && Array.isArray(cfg["groups"]) ? (cfg["groups"] as unknown[]) : [];
  const v2 = cfg?.["version"] === 2;

  const groups: StoreOptionGroup[] = [];
  const ids = new Set<string>();
  for (const g of groupsRaw) {
    if (!g || typeof g !== "object") continue;
    const o = g as Record<string, unknown>;
    if (!isKind(o["kind"])) continue;
    if (!v2 && !V1_KINDS.includes(o["kind"])) continue;
    const id = v2 ? cleanGroupId(o["id"], o["kind"]) : o["kind"];
    if (ids.has(id)) continue;
    const values = parseValues(o["values"], v2);
    if (values.length === 0) continue;
    const label = (v2 && cleanText(o["label"], MAX_OPTION_LABEL_LENGTH)) || optionKindLabel(o["kind"]);
    ids.add(id);
    groups.push({
      id,
      kind: o["kind"],
      label,
      required: o["required"] !== false,
      includedInBasePrice: v2 && o["included_in_base_price"] === true,
      values,
    });
    if (groups.length >= MAX_OPTION_GROUPS) break;
  }
  // v1: ordem fixa Material, Tecido, Tamanho; v2: a ordem configurada
  if (!v2) groups.sort((a, b) => V1_KINDS.indexOf(a.kind) - V1_KINDS.indexOf(b.kind));
  return groups;
}

export function hasStoreOptions(metadata: unknown): boolean {
  return parseStoreOptions(metadata).length > 0;
}

/**
 * Um produto da loja precisa de escolhas antes do carrinho? Aceita a ficha completa
 * (metadata) ou as listas leves (store_options = metadata->store_options).
 */
export function productHasStoreOptions(p: { metadata?: unknown; store_options?: unknown } | null | undefined): boolean {
  if (!p) return false;
  if (p.store_options !== undefined && p.store_options !== null) {
    return hasStoreOptions({ store_options: p.store_options });
  }
  return hasStoreOptions(p.metadata);
}

/** Entrada do editor (formato guardado na versão 2). */
export interface StoreOptionGroupInput {
  id?: string | undefined;
  kind: StoreOptionKind;
  label?: string | undefined;
  required: boolean;
  included_in_base_price?: boolean | undefined;
  values: Array<
    | string
    | {
        label: string;
        price_delta?: number | string | null | undefined;
        availability?: { mode: StoreAvailabilityMode; lead_time?: string | null | undefined } | null | undefined;
      }
  >;
}

/** Devolve o metadata do produto com a nova configuração (versão 2; mantém as outras chaves). */
export function withStoreOptions(metadata: unknown, groups: StoreOptionGroupInput[]): Record<string, unknown> {
  const base = metadata && typeof metadata === "object" ? { ...(metadata as Record<string, unknown>) } : {};
  const usedIds = new Set<string>();
  const withIds = groups.map((g, i) => {
    let id = cleanGroupId(g.id, g.kind);
    if (usedIds.has(id)) id = `${id}-${i + 1}`;
    usedIds.add(id);
    return { ...g, id };
  });
  const normalized = parseStoreOptions({ store_options: { version: 2, groups: withIds } });
  if (normalized.length === 0) {
    delete base["store_options"];
    return base;
  }
  base["store_options"] = {
    version: 2,
    groups: normalized.map((g) => ({
      id: g.id,
      kind: g.kind,
      ...(g.label !== optionKindLabel(g.kind) ? { label: g.label } : {}),
      required: g.required,
      included_in_base_price: g.includedInBasePrice,
      values: g.values.map((v) => ({
        label: v.label,
        ...(v.priceDelta !== 0 ? { price_delta: v.priceDelta } : {}),
        ...(v.availability
          ? { availability: v.availability.leadTime ? { mode: v.availability.mode, lead_time: v.availability.leadTime } : { mode: v.availability.mode } }
          : {}),
      })),
    })),
  };
  return base;
}

/** Escolha no browser: grupo → texto do valor. */
export type OptionSelectionInput =
  | Partial<Record<string, string | null | undefined>>
  | ReadonlyArray<{ kind?: unknown; group?: unknown; value?: unknown }>
  | null
  | undefined;

function selectionToMap(input: OptionSelectionInput): Map<string, string> {
  const map = new Map<string, string>();
  if (!input) return map;
  if (Array.isArray(input)) {
    for (const o of input) {
      if (!o) continue;
      // Linhas antigas (v1) só têm kind; v2 têm group
      const key = typeof o.group === "string" && o.group ? o.group : isKind(o.kind) ? o.kind : null;
      const v = cleanValue(o.value);
      if (key && v) map.set(key, v);
    }
    return map;
  }
  for (const [k, raw] of Object.entries(input as Record<string, unknown>)) {
    const v = cleanValue(raw);
    if (v) map.set(k, v);
  }
  return map;
}

export interface OptionValidation {
  ok: boolean;
  /** Etiquetas das opções obrigatórias por escolher. */
  missing: string[];
  /** Etiquetas das opções com valor que o produto não oferece (ou que o produto não tem). */
  invalid: string[];
  /** Etiquetas das opções cujo valor escolhido está «Indisponível». */
  unavailable: string[];
  /** Escolha normalizada, pela ordem da configuração, com o texto exato e o acréscimo configurados. */
  options: SelectedStoreOption[];
  /** Soma dos acréscimos por unidade. */
  priceDelta: number;
  /** Disponibilidade imposta pelas escolhas (a mais restritiva); null = a do produto. */
  availability: StoreAvailabilitySetting | null;
}

/** Mais restritivo primeiro: uma linha com uma escolha por encomenda é por encomenda. */
const AVAILABILITY_RANK: Record<StoreAvailabilityMode, number> = {
  unavailable: 4,
  made_to_order: 3,
  in_stock: 2,
  quick_delivery: 1,
};

/** Combina as disponibilidades dos valores escolhidos (a mais restritiva; prazo do primeiro valor com prazo). */
export function combineOptionAvailability(list: Array<StoreAvailabilitySetting | null | undefined>): StoreAvailabilitySetting | null {
  const present = list.filter(Boolean) as StoreAvailabilitySetting[];
  if (present.length === 0) return null;
  const mode = present.reduce((m, a) => (AVAILABILITY_RANK[a.mode] > AVAILABILITY_RANK[m] ? a.mode : m), present[0]!.mode);
  const leadTime = present.find((a) => a.mode === mode && a.leadTime)?.leadTime ?? null;
  return { mode, leadTime: cleanLeadTime(leadTime) };
}

/** Valida a escolha do cliente contra a configuração do produto e calcula acréscimo e disponibilidade. */
export function validateStoreOptionSelection(
  groups: StoreOptionGroup[],
  input: OptionSelectionInput,
): OptionValidation {
  const chosen = selectionToMap(input);
  const missing: string[] = [];
  const invalid: string[] = [];
  const unavailable: string[] = [];
  const options: SelectedStoreOption[] = [];
  const availabilities: Array<StoreAvailabilitySetting | null> = [];
  let priceDelta = 0;

  for (const g of groups) {
    const v = chosen.get(g.id) ?? (g.id !== g.kind ? undefined : chosen.get(g.kind));
    if (!v) {
      if (g.required) missing.push(g.label);
      continue;
    }
    const match = g.values.find((x) => norm(x.label) === norm(v));
    if (!match) {
      invalid.push(g.label);
      continue;
    }
    if (match.availability?.mode === "unavailable") unavailable.push(g.label);
    availabilities.push(match.availability);
    priceDelta += match.priceDelta;
    options.push({
      kind: g.kind,
      label: g.label,
      value: match.label,
      group: g.id,
      ...(match.priceDelta !== 0 ? { price_delta: match.priceDelta } : {}),
    });
  }
  for (const k of chosen.keys()) {
    if (!groups.some((g) => g.id === k || g.kind === k)) invalid.push(isKind(k) ? optionKindLabel(k) : k);
  }
  return {
    ok: missing.length === 0 && invalid.length === 0 && unavailable.length === 0,
    missing,
    invalid,
    unavailable,
    options,
    priceDelta: roundMoney(priceDelta),
    availability: combineOptionAvailability(availabilities),
  };
}

/** Soma dos acréscimos guardados numa escolha (carrinho/encomenda). */
export function optionsPriceDelta(options?: ReadonlyArray<{ price_delta?: number | undefined }> | null): number {
  if (!options) return 0;
  return roundMoney(options.reduce((s, o) => s + (typeof o.price_delta === "number" && Number.isFinite(o.price_delta) ? o.price_delta : 0), 0));
}

/**
 * Factos de disponibilidade da linha: a disponibilidade imposta pelas escolhas substitui a do
 * produto (o prazo vazio no valor usa o prazo da loja para esse estado).
 */
export function withOptionAvailability<T extends { metadata?: unknown; store_availability?: unknown }>(
  product: T,
  availability: StoreAvailabilitySetting | null,
): T {
  if (!availability) return product;
  const sa = availability.leadTime ? { mode: availability.mode, lead_time: availability.leadTime } : { mode: availability.mode };
  return { ...product, store_availability: sa };
}

/** Identificador da linha do carrinho: o mesmo produto com escolhas diferentes fica em linhas separadas. */
export function cartLineId(productId: string, options?: ReadonlyArray<SelectedStoreOption> | null): string {
  if (!options || options.length === 0) return productId;
  const sig = options
    .map((o) => `${o.group ?? o.kind}=${norm(o.value)}`)
    .sort()
    .join("|");
  return sig ? `${productId}::${sig}` : productId;
}

/** «Material: Carvalho · Colchão: Com colchão (+150,00 €)» (vazio sem opções). */
export function formatStoreOptions(
  options?: ReadonlyArray<{ label?: string | undefined; value?: string | undefined; price_delta?: number | undefined }> | null,
): string {
  if (!options || options.length === 0) return "";
  return options
    .filter((o) => o && o.label && o.value)
    .map((o) => {
      const delta = typeof o.price_delta === "number" ? formatOptionDelta(o.price_delta) : "";
      return `${o.label}: ${o.value}${delta ? ` (${delta})` : ""}`;
    })
    .join(" · ");
}

/** «+50,00 €» / «−20,00 €» / "" para 0. */
export function formatOptionDelta(delta: number, currency = "EUR"): string {
  if (!delta) return "";
  const abs = Math.abs(delta).toLocaleString("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const symbol = currency === "EUR" ? "€" : currency;
  return `${delta > 0 ? "+" : "−"}${abs} ${symbol}`;
}

/** Mensagem para o cliente quando faltam escolhas (ou são inválidas). */
export function describeOptionProblem(productName: string, v: OptionValidation): string | null {
  if (v.ok) return null;
  if (v.missing.length > 0) return `Escolha ${v.missing.join(", ")} para "${productName}".`;
  if (v.unavailable.length > 0) return `A escolha de ${v.unavailable.join(", ")} de "${productName}" está indisponível.`;
  return `A opção ${v.invalid.join(", ")} de "${productName}" já não está disponível. Escolha de novo na ficha do produto.`;
}
