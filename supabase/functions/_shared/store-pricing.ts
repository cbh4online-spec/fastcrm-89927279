/**
 * Store Pricing Engine — Server-side truth for all store order calculations.
 *
 * Never trust client-supplied prices. Every monetary value is resolved from the DB.
 *
 * Logging prefix: [STORE-PRICING]
 */

// deno-lint-ignore-file no-explicit-any

import {
  describeOptionProblem,
  parseStoreOptions,
  roundMoney,
  validateStoreOptionSelection,
  withOptionAvailability,
  type SelectedStoreOption,
} from "./storeProductOptions.ts";
import {
  evaluateStorePurchase,
  parseStoreAvailabilityDefault,
  type StoreAvailabilityDefault,
} from "./storeAvailability.ts";
import { loadStoreVariants, selectedVariant, variantStockProblem, withVariantOptions } from "./storeVariants.ts";
import type { AssemblyChargeLine } from "./storeAssembly.ts";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface CartItem {
  productId: string;
  quantity: number;
  name?: string;   // ignored for pricing — only used as fallback label
  price?: number;  // ignored for pricing
  /** Escolhas do cliente (Material, Tecido, Tamanho): validadas contra products.metadata.store_options. */
  options?: Array<{ kind?: unknown; group?: unknown; value?: unknown }>;
}

export interface ResolvedProduct {
  id: string;
  name: string;
  base_price: number;
  currency: string;
  sku: string | null;
  short_description: string | null;
  images: string[] | null;
  primary_image_index: number | null;
  stock_quantity: number | null;
  stock_reserved?: number | null;
  weight?: number | null;
  weight_gross?: number | null;
  track_stock: boolean;
  stock_status: string | null;
  billing_type: string | null;
  billing_frequency: string | null;
  category_id: string | null;
  metadata?: unknown;
}

export interface ValidatedCoupon {
  id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_uses: number | null;
  used_count: number;
  max_discount_amount: number | null;
  single_use_per_customer: boolean;
  category_ids: string[] | null;
}

export interface NormalizedItem {
  product_id: string;
  name: string;
  quantity: number;
  /** Preço unitário final = base_unit_price + options_price_delta (sempre calculado no servidor). */
  unit_price: number;
  /** Preço do produto sem escolhas (só quando há acréscimos). */
  base_unit_price?: number;
  /** Soma dos acréscimos das escolhas, por unidade (só quando ≠ 0). */
  options_price_delta?: number;
  sku: string | null;
  /** Variante escolhida (product_variants): o sku é o dela e a baixa de stock também. */
  variant_id?: string;
  category_id: string | null;
  /** Taxa de IVA do produto (%), incluída no preço; usada no rascunho de fatura. */
  tax_rate?: number;
  /** Só presente quando o cliente escolheu opções; guardado em store_orders.items. */
  options?: SelectedStoreOption[];
  /**
   * «Por encomenda»: a linha não mexe no stock físico (store-webhook salta a baixa de stock).
   * «Entrega rápida»: marca informativa; o stock segue a regra normal.
   */
  fulfilment?: "made_to_order" | "quick_delivery";
  /** Prazo mostrado ao cliente no momento da compra (produto ou loja). */
  lead_time?: string;
  /** true quando a linha foi vendida sem prazo configurado («prazo a confirmar»): a equipa tem de o indicar. */
  lead_time_missing?: true;
}

export interface PricingBreakdown {
  subtotal: number;
  discount_amount: number;
  shipping_amount: number;
  gift_card_reserved: number;
  total_payable: number;
  currency: string;
  items_normalized: NormalizedItem[];
  coupon_id: string | null;
  coupon_code: string | null;
  /** Montagem escolhida pelo cliente (linha à parte; sem cupão nem portes grátis). Só quando > 0. */
  assembly_amount?: number;
  assembly_lines?: AssemblyChargeLine[];
}

const log = (msg: string, data?: unknown) =>
  console.log(`[STORE-PRICING] ${msg}${data ? ` - ${JSON.stringify(data)}` : ""}`);

/* ------------------------------------------------------------------ */
/*  resolveStoreProducts                                               */
/* ------------------------------------------------------------------ */

/** Preço final c/ IVA (espelha storeGrossPrice em useStoreTierPricing.ts). */
export function storeGrossPrice(p: { base_price: number; tax_included?: boolean | null; tax_rate_estimate_pct?: number | null }): number {
  const v = Number(p.base_price) || 0;
  if (p.tax_included !== false) return v;
  const rate = Number(p.tax_rate_estimate_pct ?? 23) || 0;
  return rate > 0 ? Math.round(v * (1 + rate / 100) * 100) / 100 : v;
}

export function availableToSell(p: {
  track_stock?: boolean | null;
  stock_quantity?: number | null;
  stock_reserved?: number | null;
}): number | null {
  if (!p.track_stock || typeof p.stock_quantity !== "number") return null;
  const reserved = typeof p.stock_reserved === "number" && p.stock_reserved > 0 ? p.stock_reserved : 0;
  return Math.max(0, Math.floor(p.stock_quantity - reserved));
}

/**
 * Predefinição de disponibilidade da loja deste workspace (store_settings é único por workspace).
 * Falha suave: sem leitura → sem predefinição (regra do produto ou regra anterior).
 */
function lineFulfilment(a: { mode: string; leadTime: string | null } | undefined): Partial<NormalizedItem> {
  if (!a) return {};
  const out: Partial<NormalizedItem> = {};
  if (a.mode === "made_to_order" || a.mode === "quick_delivery") out.fulfilment = a.mode;
  if (a.leadTime) out.lead_time = a.leadTime;
  else out.lead_time_missing = true;
  return out;
}

export async function loadStoreAvailabilityDefault(
  supabase: any,
  workspaceId: string,
): Promise<StoreAvailabilityDefault> {
  try {
    const { data, error } = await supabase
      .from("store_settings")
      .select("product_page_config, delivery_business_days")
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    if (error) return null;
    return parseStoreAvailabilityDefault(data?.product_page_config, data?.delivery_business_days);
  } catch {
    return null;
  }
}

export async function resolveStoreProducts(
  supabase: any,
  workspaceId: string,
  items: CartItem[],
): Promise<{ products: ResolvedProduct[]; normalized: NormalizedItem[] }> {
  const productIds = items.map((i) => i.productId);

  const { data: products, error } = await supabase
    .from("products")
    .select(
      "id, name, base_price, tax_included, tax_rate_estimate_pct, currency, sku, short_description, images, primary_image_index, stock_quantity, stock_reserved, track_stock, stock_status, weight, weight_gross, billing_type, billing_frequency, product_type, category_id:store_category_id, metadata",
    )
    .eq("workspace_id", workspaceId)
    .eq("store_published", true)
    .eq("status", "active")
    .in("id", productIds);

  if (error) throw new Error(`Erro ao carregar produtos: ${error.message}`);
  if (!products || products.length === 0) throw new Error("Nenhum produto válido encontrado");

  // Predefinição da loja do MESMO workspace dos produtos (nunca de outra loja)
  const storeDefault = await loadStoreAvailabilityDefault(supabase, workspaceId);
  // Variantes ativas da ficha: entram nas escolhas obrigatórias, com o preço e o stock de cada uma
  const variantsByProduct = await loadStoreVariants(supabase, workspaceId, productIds);

  // Quantidades inteiras e limitadas; linhas repetidas somadas (não contornar o stock).
  const totals = new Map<string, number>();
  for (const item of items) {
    const q = Number(item.quantity);
    if (!Number.isInteger(q) || q < 1 || q > 999) throw new Error("Quantidade inválida no carrinho");
    totals.set(item.productId, (totals.get(item.productId) ?? 0) + q);
  }

  // 1. Escolhas de cada linha validadas contra a ficha (mesma regra do carrinho): valores
  //    permitidos, obrigatórias, acréscimos e disponibilidade imposta pelos valores escolhidos.
  const lines = items.map((item) => {
    const p = products.find((pr: ResolvedProduct) => pr.id === item.productId);
    if (!p) throw new Error(`Produto ${item.productId} não encontrado ou indisponível`);
    const variants = variantsByProduct.get(p.id);
    const groups = parseStoreOptions(withVariantOptions(p as any, variants, storeDefault).metadata);
    const hasInput = Array.isArray(item.options) && item.options.length > 0;
    let options: SelectedStoreOption[] | undefined;
    let priceDelta = 0;
    let facts: any = p;
    if (groups.length > 0 || hasInput) {
      const validation = validateStoreOptionSelection(groups, hasInput ? item.options! : []);
      const problem = describeOptionProblem(p.name, validation);
      if (problem) throw new Error(problem);
      options = validation.options.length > 0 ? validation.options : undefined;
      priceDelta = validation.priceDelta;
      facts = withOptionAvailability(p, validation.availability);
    }
    return { item, p, options, priceDelta, facts, variant: selectedVariant(variants, options) };
  });

  // 2. Disponibilidade por linha (Em stock / Entrega rápida / Por encomenda / Indisponível) — mesma
  //    regra do carrinho. O stock é do produto: as linhas do mesmo produto que mexem no stock
  //    (tudo menos «Por encomenda») somam-se para não contornar a quantidade disponível.
  const checks = lines.map(({ item, facts }) => evaluateStorePurchase(facts, Number(item.quantity), storeDefault));
  const stockTotals = new Map<string, number>();
  lines.forEach(({ item }, i) => {
    const c = checks[i]!;
    if (c.ok === true && c.madeToOrder) return;
    stockTotals.set(item.productId, (stockTotals.get(item.productId) ?? 0) + Number(item.quantity));
  });
  const lineAvailability = lines.map(({ item, p, facts }, i) => {
    const single = checks[i]!;
    const check =
      single.ok === true && single.madeToOrder
        ? single
        : evaluateStorePurchase(facts, stockTotals.get(item.productId) ?? Number(item.quantity), storeDefault);
    if (check.ok === false) {
      if (check.reason === "unavailable") throw new Error(`"${p.name}" está indisponível`);
      if (check.reason === "out_of_stock") throw new Error(`"${p.name}" está esgotado`);
      throw new Error(`Stock insuficiente para "${p.name}". Disponível: ${check.available}`);
    }
    return { mode: check.mode, leadTime: check.leadTime };
  });

  // Stock da variante: soma das linhas que a escolhem (exceto «Por encomenda», que não mexe no stock)
  const variantTotals = new Map<string, number>();
  lines.forEach(({ item, p, variant }, i) => {
    if (!variant || lineAvailability[i]!.mode === "made_to_order") return;
    const total = (variantTotals.get(variant.id) ?? 0) + Number(item.quantity);
    variantTotals.set(variant.id, total);
    const problem = variantStockProblem(p.name, variant, total);
    if (problem) throw new Error(problem);
  });

  // 3. Preço da linha recalculado aqui: preço do produto + acréscimos da ficha (nunca o do browser).
  const normalized: NormalizedItem[] = lines.map(({ item, p, options, priceDelta, variant }, i) => {
    const base = storeGrossPrice(p as any);
    const unit = roundMoney(base + priceDelta);
    if (!(unit > 0)) throw new Error(`O preço de "${p.name}" com as escolhas feitas não é válido.`);
    return {
      product_id: p.id,
      name: p.name,
      quantity: item.quantity,
      unit_price: unit,
      ...(priceDelta !== 0 ? { base_unit_price: base, options_price_delta: priceDelta } : {}),
      sku: variant?.sku || p.sku,
      ...(variant ? { variant_id: variant.id } : {}),
      category_id: p.category_id ?? null,
      tax_rate: Number((p as any).tax_rate_estimate_pct ?? 23) || 0,
      ...(options ? { options } : {}),
      ...lineFulfilment(lineAvailability[i]),
    };
  });

  log("Products resolved", { count: products.length });
  return { products, normalized };
}

/* ------------------------------------------------------------------ */
/*  validateCoupon                                                     */
/* ------------------------------------------------------------------ */

export async function validateCoupon(
  supabase: any,
  workspaceId: string,
  couponCode: string,
  customerEmail: string,
  subtotal: number,
  itemCategoryIds: string[],
): Promise<ValidatedCoupon | null> {
  const code = couponCode.toUpperCase().trim();
  if (!code) return null;

  const { data: coupon, error } = await supabase
    .from("store_coupons")
    .select("id, code, discount_type, discount_value, min_order_amount, max_uses, used_count, max_discount_amount, single_use_per_customer, category_ids, valid_until, is_active")
    .eq("workspace_id", workspaceId)
    .eq("code", code)
    .maybeSingle();

  if (error || !coupon) throw new Error("Cupão não encontrado");
  if (!coupon.is_active) throw new Error("Cupão desativado");

  // Expiry
  if (coupon.valid_until && new Date(coupon.valid_until) < new Date())
    throw new Error("Cupão expirado");

  // Max uses
  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses)
    throw new Error("Cupão esgotado (limite de utilizações atingido)");

  // Single use per customer
  if (coupon.single_use_per_customer && customerEmail) {
    const { data: usageRows } = await supabase
      .from("store_coupon_usage")
      .select("id")
      .eq("coupon_id", coupon.id)
      .eq("customer_email", customerEmail)
      .limit(1);

    if (usageRows && usageRows.length > 0)
      throw new Error("Este cupão já foi utilizado com este email");
  }

  // Min order amount
  if (subtotal < coupon.min_order_amount)
    throw new Error(
      `Valor mínimo da encomenda para este cupão: €${coupon.min_order_amount.toFixed(2)}`,
    );

  // Category restrictions
  if (coupon.category_ids && coupon.category_ids.length > 0) {
    const eligibleCategories = coupon.category_ids as string[];
    const hasEligible = itemCategoryIds.some((cid) => eligibleCategories.includes(cid));
    if (!hasEligible)
      throw new Error("Cupão não aplicável aos produtos no carrinho (categoria incompatível)");
  }

  log("Coupon validated", { couponId: coupon.id, code });
  return coupon as ValidatedCoupon;
}

/* ------------------------------------------------------------------ */
/*  calculateDiscount                                                  */
/* ------------------------------------------------------------------ */

export function calculateDiscount(
  coupon: ValidatedCoupon,
  subtotal: number,
  eligibleSubtotal?: number,
): number {
  const base = eligibleSubtotal ?? subtotal;
  let discount = 0;

  if (coupon.discount_type === "percentage") {
    discount = (base * coupon.discount_value) / 100;
  } else {
    // fixed
    discount = coupon.discount_value;
  }

  // Cap by max_discount_amount
  if (coupon.max_discount_amount !== null && discount > coupon.max_discount_amount) {
    discount = coupon.max_discount_amount;
  }

  // Never exceed subtotal
  if (discount > subtotal) discount = subtotal;

  // Round to 2 decimals
  discount = Math.round(discount * 100) / 100;

  log("Discount calculated", { type: coupon.discount_type, value: coupon.discount_value, discount });
  return discount;
}

/* ------------------------------------------------------------------ */
/*  calculateOrderTotals                                               */
/* ------------------------------------------------------------------ */

export function calculateOrderTotals(
  normalized: NormalizedItem[],
  coupon: ValidatedCoupon | null,
  shippingCost: number,
  giftCardReserved: number,
  currency: string,
  assemblyLines: AssemblyChargeLine[] = [],
): PricingBreakdown {
  const subtotal = normalized.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const roundedSubtotal = Math.round(subtotal * 100) / 100;

  // Discount
  let discountAmount = 0;
  if (coupon) {
    // If coupon has category restrictions, calculate eligible subtotal
    let eligibleSubtotal = roundedSubtotal;
    if (coupon.category_ids && coupon.category_ids.length > 0) {
      eligibleSubtotal = normalized
        .filter((i) => i.category_id && coupon.category_ids!.includes(i.category_id))
        .reduce((s, i) => s + i.unit_price * i.quantity, 0);
      eligibleSubtotal = Math.round(eligibleSubtotal * 100) / 100;
    }
    discountAmount = calculateDiscount(coupon, roundedSubtotal, eligibleSubtotal);
  }

  const afterDiscount = Math.round((roundedSubtotal - discountAmount) * 100) / 100;
  // Montagem: valor à parte, calculado no servidor (storeAssembly.ts); o cupão não se aplica.
  const assemblyAmount = Math.round(assemblyLines.reduce((s, l) => s + (Number(l.total) || 0), 0) * 100) / 100;
  const withShipping = Math.round((afterDiscount + shippingCost + assemblyAmount) * 100) / 100;
  const totalPayable = Math.max(0, Math.round((withShipping - giftCardReserved) * 100) / 100);

  const breakdown: PricingBreakdown = {
    subtotal: roundedSubtotal,
    discount_amount: discountAmount,
    shipping_amount: shippingCost,
    gift_card_reserved: giftCardReserved,
    total_payable: totalPayable,
    currency: currency.toUpperCase(),
    items_normalized: normalized,
    coupon_id: coupon?.id ?? null,
    coupon_code: coupon?.code ?? null,
    ...(assemblyAmount > 0 ? { assembly_amount: assemblyAmount, assembly_lines: assemblyLines } : {}),
  };

  log("Order totals calculated", {
    subtotal: roundedSubtotal,
    discount: discountAmount,
    shipping: shippingCost,
    assembly: assemblyAmount,
    gcReserved: giftCardReserved,
    totalPayable,
  });

  return breakdown;
}

/* ------------------------------------------------------------------ */
/*  normalizeCurrency                                                  */
/* ------------------------------------------------------------------ */

export function normalizeCurrency(products: ResolvedProduct[]): string {
  return (products[0]?.currency || "EUR").toUpperCase();
}
