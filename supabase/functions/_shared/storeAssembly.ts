// Montagem como serviço opcional da loja online.
//
// Regra (decisão do utilizador, 14 dez 2026):
//  - o cliente escolhe a montagem no checkout, produto a produto;
//  - o preço é definido por produto (products.metadata.store_assembly.price) ou por
//    categoria no método de montagem da loja (shipping_methods.assembly_pricing, migração 0252);
//  - sem preço definido a loja mostra «Montagem sob orçamento» e não cobra nada (nunca 0 €);
//  - o valor é sempre recalculado no servidor e fica numa linha à parte da encomenda.
//
// Usado pela store-shipping-quote (ofertas) e pela create-store-checkout (preço final).
import { methodAppliesToLine, methodServiceType, type ShippingMethodConfig } from "./storeShipping.ts";

export const ASSEMBLY_ON_REQUEST_LABEL = "Montagem sob orçamento";
export const MAX_ASSEMBLY_PRICE = 100000;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Preço válido: número finito, > 0 e dentro do limite. 0, vazio ou negativo = sem preço. */
export function parseAssemblyPrice(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = typeof raw === "number" ? raw : Number(String(raw).replace(",", "."));
  if (!Number.isFinite(n) || n <= 0 || n > MAX_ASSEMBLY_PRICE) return null;
  return round2(n);
}

const asObject = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

/** Preço de montagem da ficha do produto (products.metadata.store_assembly.price, c/ IVA). */
export function productAssemblyPrice(metadata: unknown): number | null {
  const sa = asObject(asObject(metadata)?.["store_assembly"]);
  return sa ? parseAssemblyPrice(sa["price"]) : null;
}

/** Grava (ou limpa, com null) o preço de montagem no metadata sem tocar nas outras chaves. */
export function withStoreAssemblyPrice(metadata: unknown, price: number | null): Record<string, unknown> {
  const base = { ...(asObject(metadata) ?? {}) };
  const valid = parseAssemblyPrice(price);
  if (valid === null) delete base["store_assembly"];
  else base["store_assembly"] = { price: valid };
  return base;
}

/** Preços por categoria do método de montagem: { by_category: { <categoria>: preço } }. */
export function parseAssemblyPricing(raw: unknown): { byCategory: Record<string, number> } {
  const by = asObject(asObject(raw)?.["by_category"]) ?? {};
  const byCategory: Record<string, number> = {};
  for (const [id, v] of Object.entries(by)) {
    const p = parseAssemblyPrice(v);
    if (id.trim() && p !== null) byCategory[id.trim()] = p;
  }
  return { byCategory };
}

export function assemblyPricingPayload(byCategory: Record<string, number | null | undefined>): { by_category: Record<string, number> } {
  const out: Record<string, number> = {};
  for (const [id, v] of Object.entries(byCategory)) {
    const p = parseAssemblyPrice(v);
    if (id.trim() && p !== null) out[id.trim()] = p;
  }
  return { by_category: out };
}

export interface AssemblyLine {
  productId: string;
  name: string;
  quantity: number;
  metadata?: unknown;
  availabilityMode?: string | null | undefined;
  productType?: string | null | undefined;
  categoryId?: string | null | undefined;
}

export interface AssemblyOffer {
  productId: string;
  name: string;
  quantity: number;
  methodId: string;
  methodName: string;
  /** Condições/indicações do método (description). */
  details: string | null;
  /** Preço por unidade (c/ IVA); null = «Montagem sob orçamento». */
  unitPrice: number | null;
  priceSource: "product" | "category" | null;
  onRequest: boolean;
}

export interface AssemblyChargeLine {
  product_id: string;
  name: string;
  quantity: number;
  unit_price: number;
  total: number;
  method_id: string;
  method_name: string;
  price_source: "product" | "category";
}

/**
 * Categoria do produto e as categorias-mãe, da mais próxima para a mais geral
 * (para o preço por categoria valer também nas subcategorias). Protege contra ciclos.
 */
export function categoryChain(categoryId: string | null | undefined, parents: Map<string, string | null>): string[] {
  const out: string[] = [];
  let cur = categoryId ?? null;
  while (cur && !out.includes(cur) && out.length < 20) {
    out.push(cur);
    cur = parents.get(cur) ?? null;
  }
  return out;
}

/** Preço da montagem de um produto: o da ficha, senão o da categoria mais próxima, senão nenhum. */
export function resolveAssemblyPrice(
  line: Pick<AssemblyLine, "metadata" | "categoryId">,
  method: Pick<ShippingMethodConfig, "assembly_pricing">,
  parents: Map<string, string | null>,
): { price: number; source: "product" | "category" } | null {
  const own = productAssemblyPrice(line.metadata);
  if (own !== null) return { price: own, source: "product" };
  const { byCategory } = parseAssemblyPricing(method.assembly_pricing);
  for (const id of categoryChain(line.categoryId, parents)) {
    if (byCategory[id] !== undefined) return { price: byCategory[id], source: "category" };
  }
  return null;
}

/**
 * Ofertas de montagem do carrinho: uma por produto a que se aplica um método de montagem
 * ativo da loja (primeiro por sort_order). Linhas do mesmo produto somam quantidade.
 */
export function quoteStoreAssembly(params: {
  methods: ShippingMethodConfig[];
  lines: AssemblyLine[];
  categoryParents?: Map<string, string | null> | undefined;
}): AssemblyOffer[] {
  const parents = params.categoryParents ?? new Map();
  const assembly = params.methods
    .filter((m) => m.is_active && methodServiceType(m) === "assembly")
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  if (assembly.length === 0) return [];
  const offers = new Map<string, AssemblyOffer>();
  for (const line of params.lines) {
    if (!(line.quantity > 0)) continue;
    const existing = offers.get(line.productId);
    if (existing) {
      existing.quantity += line.quantity;
      continue;
    }
    const method = assembly.find((m) => methodAppliesToLine(m, line));
    if (!method) continue;
    const resolved = resolveAssemblyPrice(line, method, parents);
    offers.set(line.productId, {
      productId: line.productId,
      name: line.name,
      quantity: line.quantity,
      methodId: method.id,
      methodName: method.name,
      details: method.description?.trim() || null,
      unitPrice: resolved?.price ?? null,
      priceSource: resolved?.source ?? null,
      onRequest: resolved === null,
    });
  }
  return [...offers.values()];
}

/**
 * Montagem escolhida pelo cliente → linhas a cobrar. Recusa (com mensagem) um produto
 * sem oferta ou «sob orçamento»: nunca cobra um valor que a loja não definiu.
 */
export function priceSelectedAssembly(
  offers: AssemblyOffer[],
  selectedProductIds: unknown,
): { ok: true; lines: AssemblyChargeLine[]; amount: number } | { ok: false; error: string } {
  const ids = Array.isArray(selectedProductIds)
    ? [...new Set(selectedProductIds.filter((x): x is string => typeof x === "string" && x.trim() !== ""))]
    : [];
  const lines: AssemblyChargeLine[] = [];
  for (const id of ids.slice(0, 200)) {
    const offer = offers.find((o) => o.productId === id);
    if (!offer) return { ok: false, error: "A montagem não está disponível para um dos produtos escolhidos." };
    if (offer.unitPrice === null || offer.priceSource === null) {
      return { ok: false, error: `«${offer.name}»: ${ASSEMBLY_ON_REQUEST_LABEL.toLowerCase()}. Contacte a loja para a combinar.` };
    }
    lines.push({
      product_id: offer.productId,
      name: offer.name,
      quantity: offer.quantity,
      unit_price: offer.unitPrice,
      total: round2(offer.unitPrice * offer.quantity),
      method_id: offer.methodId,
      method_name: offer.methodName,
      price_source: offer.priceSource,
    });
  }
  return { ok: true, lines, amount: round2(lines.reduce((s, l) => s + l.total, 0)) };
}
