/**
 * Opções de produto da loja online (Material, Tecido, Tamanho).
 *
 * Fonte única partilhada pela loja (src/lib/store/productOptions.ts reexporta)
 * e pelo checkout no servidor (create-store-checkout). Sem dependências, para
 * correr em Deno e no browser.
 *
 * - Configuração por produto em products.metadata.store_options (JSON):
 *   { version: 1, groups: [{ kind, required, values: [texto, ...] }] }
 * - As opções só descrevem a escolha do cliente: não mudam preço nem stock.
 * - A escolha viaja no carrinho e fica em store_orders.items[].options
 *   (lista de { kind, label, value }), sem migração de dados.
 */

export type StoreOptionKind = "material" | "fabric" | "size";

export const STORE_OPTION_KINDS: ReadonlyArray<{ kind: StoreOptionKind; label: string }> = [
  { kind: "material", label: "Material" },
  { kind: "fabric", label: "Tecido" },
  { kind: "size", label: "Tamanho" },
];

export const MAX_OPTION_VALUES = 60;
export const MAX_OPTION_VALUE_LENGTH = 80;

export interface StoreOptionGroup {
  kind: StoreOptionKind;
  label: string;
  required: boolean;
  values: string[];
}

export interface SelectedStoreOption {
  kind: StoreOptionKind;
  label: string;
  value: string;
}

export function optionKindLabel(kind: StoreOptionKind): string {
  return STORE_OPTION_KINDS.find((k) => k.kind === kind)?.label ?? kind;
}

function isKind(v: unknown): v is StoreOptionKind {
  return v === "material" || v === "fabric" || v === "size";
}

function cleanValue(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim();
  if (!t) return null;
  return t.slice(0, MAX_OPTION_VALUE_LENGTH);
}

/** Lê e normaliza a configuração guardada no produto. Grupos sem valores são ignorados. */
export function parseStoreOptions(metadata: unknown): StoreOptionGroup[] {
  const meta = metadata && typeof metadata === "object" ? (metadata as Record<string, unknown>) : null;
  const raw = meta?.store_options;
  const groupsRaw =
    raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).groups)
      ? ((raw as Record<string, unknown>).groups as unknown[])
      : [];

  const byKind = new Map<StoreOptionKind, StoreOptionGroup>();
  for (const g of groupsRaw) {
    if (!g || typeof g !== "object") continue;
    const kind = (g as Record<string, unknown>).kind;
    if (!isKind(kind) || byKind.has(kind)) continue;
    const valuesRaw = Array.isArray((g as Record<string, unknown>).values)
      ? ((g as Record<string, unknown>).values as unknown[])
      : [];
    const seen = new Set<string>();
    const values: string[] = [];
    for (const v of valuesRaw) {
      const c = cleanValue(v);
      if (!c) continue;
      const key = c.toLocaleLowerCase("pt-PT");
      if (seen.has(key)) continue;
      seen.add(key);
      values.push(c);
      if (values.length >= MAX_OPTION_VALUES) break;
    }
    if (values.length === 0) continue;
    byKind.set(kind, {
      kind,
      label: optionKindLabel(kind),
      required: (g as Record<string, unknown>).required !== false,
      values,
    });
  }
  // Ordem fixa: Material, Tecido, Tamanho
  return STORE_OPTION_KINDS.map((k) => byKind.get(k.kind)).filter(Boolean) as StoreOptionGroup[];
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

/** Devolve o metadata do produto com a nova configuração (mantém as outras chaves). */
export function withStoreOptions(
  metadata: unknown,
  groups: Array<{ kind: StoreOptionKind; required: boolean; values: string[] }>,
): Record<string, unknown> {
  const base = metadata && typeof metadata === "object" ? { ...(metadata as Record<string, unknown>) } : {};
  const normalized = parseStoreOptions({ store_options: { groups } });
  if (normalized.length === 0) {
    delete base.store_options;
    return base;
  }
  base.store_options = {
    version: 1,
    groups: normalized.map((g) => ({ kind: g.kind, required: g.required, values: g.values })),
  };
  return base;
}

export type OptionSelectionInput =
  | Partial<Record<StoreOptionKind, string | null | undefined>>
  | ReadonlyArray<{ kind?: unknown; value?: unknown }>
  | null
  | undefined;

function selectionToMap(input: OptionSelectionInput): Map<StoreOptionKind, string> {
  const map = new Map<StoreOptionKind, string>();
  if (!input) return map;
  if (Array.isArray(input)) {
    for (const o of input) {
      if (!o || !isKind(o.kind)) continue;
      const v = cleanValue(o.value);
      if (v) map.set(o.kind, v);
    }
    return map;
  }
  for (const k of STORE_OPTION_KINDS) {
    const v = cleanValue((input as Record<string, unknown>)[k.kind]);
    if (v) map.set(k.kind, v);
  }
  return map;
}

export interface OptionValidation {
  ok: boolean;
  /** Etiquetas das opções obrigatórias por escolher. */
  missing: string[];
  /** Etiquetas das opções com valor que o produto não oferece (ou que o produto não tem). */
  invalid: string[];
  /** Escolha normalizada, pela ordem da configuração, com o texto exato configurado. */
  options: SelectedStoreOption[];
}

/** Valida a escolha do cliente contra a configuração do produto. */
export function validateStoreOptionSelection(
  groups: StoreOptionGroup[],
  input: OptionSelectionInput,
): OptionValidation {
  const chosen = selectionToMap(input);
  const missing: string[] = [];
  const invalid: string[] = [];
  const options: SelectedStoreOption[] = [];

  for (const g of groups) {
    const v = chosen.get(g.kind);
    if (!v) {
      if (g.required) missing.push(g.label);
      continue;
    }
    const match = g.values.find((x) => x.toLocaleLowerCase("pt-PT") === v.toLocaleLowerCase("pt-PT"));
    if (!match) {
      invalid.push(g.label);
      continue;
    }
    options.push({ kind: g.kind, label: g.label, value: match });
  }
  for (const k of chosen.keys()) {
    if (!groups.some((g) => g.kind === k)) invalid.push(optionKindLabel(k));
  }
  return { ok: missing.length === 0 && invalid.length === 0, missing, invalid, options };
}

/** Identificador da linha do carrinho: o mesmo produto com escolhas diferentes fica em linhas separadas. */
export function cartLineId(productId: string, options?: ReadonlyArray<SelectedStoreOption> | null): string {
  if (!options || options.length === 0) return productId;
  const sig = STORE_OPTION_KINDS.map((k) => options.find((o) => o.kind === k.kind))
    .filter(Boolean)
    .map((o) => `${o!.kind}=${o!.value.toLocaleLowerCase("pt-PT")}`)
    .join("|");
  return sig ? `${productId}::${sig}` : productId;
}

/** «Material: Carvalho · Tecido: Linho cinza» (vazio sem opções). */
export function formatStoreOptions(options?: ReadonlyArray<{ label?: string; value?: string }> | null): string {
  if (!options || options.length === 0) return "";
  return options
    .filter((o) => o && o.label && o.value)
    .map((o) => `${o.label}: ${o.value}`)
    .join(" · ");
}

/** Mensagem para o cliente quando faltam escolhas (ou são inválidas). */
export function describeOptionProblem(productName: string, v: OptionValidation): string | null {
  if (v.ok) return null;
  if (v.missing.length > 0) return `Escolha ${v.missing.join(", ")} para "${productName}".`;
  return `A opção ${v.invalid.join(", ")} de "${productName}" já não está disponível. Escolha de novo na ficha do produto.`;
}
