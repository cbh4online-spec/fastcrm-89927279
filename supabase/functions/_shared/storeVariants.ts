/**
 * Variantes da ficha (tabela product_variants) na loja online.
 *
 * Fonte única partilhada pela loja (src/lib/store/productVariants.ts reexporta) e pelo
 * checkout no servidor. As variantes ATIVAS entram como um grupo de escolha obrigatório
 * («Cor», «Cor / Tamanho» ou, sem atributos, «Variante») ao lado das opções de products.metadata.store_options, só em memória:
 * nada é copiado para o produto, por isso editar a variante muda logo a loja.
 *
 * Regras:
 *   - preço: price_override substitui o preço base (mesmo regime de IVA); vazio = preço base;
 *   - stock: com «Controlar stock», só vende a quantidade da variante (stock − reservado), exceto
 *     em produtos «Por encomenda», que não dependem de stock; o stock do produto continua a valer;
 *   - variantes já copiadas para as «Opções na loja online» não aparecem duas vezes.
 */

// deno-lint-ignore-file no-explicit-any

import {
  MAX_OPTION_VALUE_LENGTH,
  parseStoreOptions,
  roundMoney,
  withStoreOptions,
  type StoreOptionGroupInput,
} from "./storeProductOptions.ts";
import {
  effectiveStoreAvailability,
  type AvailabilityFacts,
  type StoreAvailabilityDefault,
} from "./storeAvailability.ts";

/** Identificador reservado do grupo de variantes nas escolhas da linha. */
export const VARIANT_GROUP_ID = "variant";
export const VARIANT_GROUP_LABEL = "Variante";

export const STORE_VARIANT_FIELDS =
  "id, product_id, name, sku, price_override, stock_quantity, stock_reserved, track_stock, attributes, sort_order";

export interface StoreVariantRow {
  id: string;
  product_id: string;
  name: string;
  sku: string | null;
  price_override: number | null;
  stock_quantity: number;
  stock_reserved: number;
  track_stock: boolean;
  attributes?: unknown;
  sort_order?: number | null;
}

interface VariantProductFacts extends AvailabilityFacts {
  base_price: number;
  tax_included?: boolean | null | undefined;
  tax_rate_estimate_pct?: number | null | undefined;
}

export interface VariantAxis {
  /** Nome do atributo: «Cor», «Tamanho». */
  name: string;
  values: string[];
}

/** Atributos preenchidos de uma variante. */
export function variantAttributes(v: Pick<StoreVariantRow, "attributes">): Array<[string, string]> {
  if (!v.attributes || typeof v.attributes !== "object" || Array.isArray(v.attributes)) return [];
  return Object.entries(v.attributes as Record<string, unknown>)
    .map(([k, value]): [string, string] => [k.trim(), typeof value === "string" ? value.replace(/\s+/g, " ").trim() : ""])
    .filter(([k, value]) => !!k && !!value);
}

/**
 * Escolhas separadas (Cor, Tamanho…) a partir dos atributos das variantes. null quando não dá
 * para as separar sem ambiguidade: atributos em falta, diferentes entre variantes ou combinações
 * repetidas. Nesse caso a loja mostra a lista de nomes.
 */
export function variantAxes(variants: ReadonlyArray<Pick<StoreVariantRow, "name" | "attributes">>): VariantAxis[] | null {
  if (variants.length === 0) return null;
  const rows = variants.map((v) => new Map(variantAttributes(v)));
  const names = [...rows[0]!.keys()];
  if (names.length === 0) return null;
  const combinations = new Set<string>();
  for (const row of rows) {
    if (row.size !== names.length || names.some((n) => !row.has(n))) return null;
    combinations.add(JSON.stringify(names.map((n) => norm(row.get(n)!))));
  }
  if (combinations.size !== rows.length) return null;
  // O jsonb não guarda a ordem dos atributos: vale a ordem dos valores no nome («Azul / 140»)
  const parts = String(variants[0]!.name ?? "").split(" / ").map(norm);
  const position = (n: string) => {
    const i = parts.indexOf(norm(rows[0]!.get(n)!));
    return i < 0 ? parts.length : i;
  };
  names.sort((a, b) => position(a) - position(b));
  return names.map((name) => {
    const values = new Map<string, string>();
    for (const row of rows) {
      const value = row.get(name)!;
      if (!values.has(norm(value))) values.set(norm(value), value);
    }
    return { name, values: [...values.values()] };
  });
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLocaleLowerCase("pt-PT");

/** Texto único de cada variante (nomes repetidos levam a referência, ou um número). */
export function variantChoices(variants: ReadonlyArray<StoreVariantRow>): Array<{ label: string; variant: StoreVariantRow }> {
  const used = new Set<string>();
  const out: Array<{ label: string; variant: StoreVariantRow }> = [];
  const fit = (text: string, suffix = "") =>
    `${text.slice(0, MAX_OPTION_VALUE_LENGTH - suffix.length).trim()}${suffix}`;
  for (const variant of variants) {
    const name = String(variant.name ?? "").replace(/\s+/g, " ").trim();
    if (!name) continue;
    let label = fit(name);
    if (used.has(norm(label)) && variant.sku) label = fit(name, ` (${variant.sku.trim().slice(0, 40)})`);
    for (let n = 2; used.has(norm(label)); n++) label = fit(name, ` (${n})`);
    used.add(norm(label));
    out.push({ label, variant });
  }
  return out;
}

/** Todas as variantes já estão representadas nos valores das opções configuradas? */
export function coveredByOptions(metadata: unknown, variants: ReadonlyArray<StoreVariantRow>): boolean {
  const values = new Set(parseStoreOptions(metadata).flatMap((g) => g.values.map((v) => norm(v.label))));
  if (values.size === 0) return false;
  return variants.every((v) => {
    const attrs = v.attributes && typeof v.attributes === "object" ? Object.values(v.attributes as object) : [];
    return [v.name, ...attrs].some((t) => typeof t === "string" && !!t.trim() && values.has(norm(t)));
  });
}

/** Unidades vendáveis da variante; null = sem controlo de stock. */
export function variantAvailable(v: Pick<StoreVariantRow, "track_stock" | "stock_quantity" | "stock_reserved">): number | null {
  if (!v.track_stock) return null;
  return Math.max(0, Math.floor((Number(v.stock_quantity) || 0) - Math.max(0, Number(v.stock_reserved) || 0)));
}

function gross(value: number, p: VariantProductFacts): number {
  if (p.tax_included !== false) return value;
  const rate = Number(p.tax_rate_estimate_pct ?? 23) || 0;
  return rate > 0 ? roundMoney(value * (1 + rate / 100)) : value;
}

/** O mesmo produto com as variantes ativas juntas às escolhas (metadata.store_options em memória). */
export function withVariantOptions<T extends VariantProductFacts>(
  product: T,
  variants: ReadonlyArray<StoreVariantRow> | null | undefined,
  storeDefault?: StoreAvailabilityDefault,
): T {
  if (!variants || variants.length === 0 || coveredByOptions(product.metadata, variants)) return product;
  const choices = variantChoices(variants);
  if (choices.length === 0) return product;

  const ignoresStock = effectiveStoreAvailability(product, storeDefault)?.mode === "made_to_order";
  const base = gross(Number(product.base_price) || 0, product);
  const group: StoreOptionGroupInput = {
    id: VARIANT_GROUP_ID,
    kind: "other",
    label: variantAxes(variants)?.map((a) => a.name).join(" / ") || VARIANT_GROUP_LABEL,
    required: true,
    values: choices.map(({ label, variant }) => ({
      label,
      price_delta: variant.price_override == null ? 0 : roundMoney(gross(Number(variant.price_override), product) - base),
      availability: !ignoresStock && variantAvailable(variant) === 0 ? { mode: "unavailable" as const } : null,
    })),
  };
  const configured: StoreOptionGroupInput[] = parseStoreOptions(product.metadata).map((g) => ({
    id: g.id,
    kind: g.kind,
    label: g.label,
    required: g.required,
    included_in_base_price: g.includedInBasePrice,
    values: g.values.map((v) => ({
      label: v.label,
      price_delta: v.priceDelta,
      availability: v.availability ? { mode: v.availability.mode, lead_time: v.availability.leadTime } : null,
    })),
  }));
  return { ...product, metadata: withStoreOptions(product.metadata, [group, ...configured]) };
}

/** Variante escolhida numa linha (carrinho ou encomenda); null = linha sem variante. */
export function selectedVariant(
  variants: ReadonlyArray<StoreVariantRow> | null | undefined,
  options: ReadonlyArray<{ group?: unknown; value?: unknown }> | null | undefined,
): StoreVariantRow | null {
  const value = options?.find((o) => o?.group === VARIANT_GROUP_ID)?.value;
  if (typeof value !== "string" || !variants) return null;
  return variantChoices(variants).find((c) => norm(c.label) === norm(value))?.variant ?? null;
}

/** Mensagem quando o carrinho pede mais unidades do que a variante tem; null = pode vender. */
export function variantStockProblem(productName: string, variant: StoreVariantRow, requested: number): string | null {
  const available = variantAvailable(variant);
  if (available === null || requested <= available) return null;
  if (available === 0) return `"${productName}" (${variant.name}) está esgotado`;
  return `Stock insuficiente para "${productName}" (${variant.name}). Disponível: ${available}`;
}

export function groupVariantsByProduct(rows: ReadonlyArray<StoreVariantRow> | null | undefined): Map<string, StoreVariantRow[]> {
  const map = new Map<string, StoreVariantRow[]>();
  for (const row of rows ?? []) {
    const list = map.get(row.product_id);
    if (list) list.push(row);
    else map.set(row.product_id, [row]);
  }
  return map;
}

/** Variantes ativas dos produtos indicados, por produto. Lança em erro: sem elas não há preço certo. */
export async function loadStoreVariants(
  supabase: any,
  workspaceId: string,
  productIds: string[],
): Promise<Map<string, StoreVariantRow[]>> {
  const { data, error } = await supabase
    .from("product_variants")
    .select(STORE_VARIANT_FIELDS)
    .eq("workspace_id", workspaceId)
    .eq("is_active", true)
    .in("product_id", [...new Set(productIds)])
    .order("sort_order")
    .order("id");
  if (error) throw new Error(`Erro ao carregar variantes: ${error.message}`);
  return groupVariantsByProduct(data as StoreVariantRow[]);
}

/**
 * Baixa do stock da variante numa encomenda paga. Só grava se a quantidade ainda for a lida,
 * para que dois pagamentos ao mesmo tempo não percam uma baixa.
 */
export async function decrementVariantStock(
  supabase: any,
  workspaceId: string,
  variantId: string,
  quantity: number,
): Promise<{ error: string | null }> {
  if (!(quantity > 0)) return { error: null };
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: row, error } = await supabase
      .from("product_variants")
      .select("stock_quantity, track_stock")
      .eq("id", variantId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    if (error) return { error: error.message };
    if (!row || !row.track_stock) return { error: null };
    const { data: updated, error: updateError } = await supabase
      .from("product_variants")
      .update({ stock_quantity: Math.max(0, row.stock_quantity - quantity) })
      .eq("id", variantId)
      .eq("workspace_id", workspaceId)
      .eq("stock_quantity", row.stock_quantity)
      .select("id");
    if (updateError) return { error: updateError.message };
    if (updated && updated.length > 0) return { error: null };
  }
  return { error: "stock da variante alterado em simultâneo" };
}
