// Portes da loja online calculados com o peso da ficha do produto e com as
// regras de envio configuradas pelo workspace (Loja → Definições → Envios:
// tabelas shipping_methods e shipping_zones).
//
// Fonte única usada pela função store-shipping-quote (checkout) e pela
// create-store-checkout (recalcula no servidor; nunca confia no cliente).
//
// Princípio: o peso é só um dado de entrada. O preço vem sempre de uma tarifa
// configurada. Quando falta um dado (peso, destino, zona ou escalão de peso),
// a função devolve o que falta em vez de inventar um valor.

export interface ShippingWeightRule {
  min_weight: number;
  max_weight: number;
  price: number;
}

export interface ShippingZoneConfig {
  name: string;
  countries: string[] | null;
  weight_rules: ShippingWeightRule[] | null;
  flat_price: number | null;
  is_active: boolean;
}

export interface ShippingMethodConfig {
  id: string;
  name: string;
  is_active: boolean;
  base_price: number;
  free_shipping_threshold: number | null;
  estimated_delivery: string | null;
  sort_order?: number | null;
  shipping_zones?: ShippingZoneConfig[] | null;
}

export interface ShippingCartLine {
  productId: string;
  name: string;
  quantity: number;
  /** Peso bruto c/ embalagem (kg) — products.weight_gross. */
  weightGrossKg: number | null;
  /** Peso do produto (kg) — products.weight («Peso do Produto» na ficha). */
  weightKg: number | null;
  /** false para subscrições/serviços recorrentes, que não são enviados. */
  requiresShipping: boolean;
}

export interface ShippingOption {
  id: string;
  name: string;
  price: number;
  estimate: string | null;
  zoneName: string | null;
  /** true quando o limiar de portes grátis do método foi atingido. */
  freeShippingApplied: boolean;
}

export type ShippingIssue =
  | { code: "no_methods" }
  | { code: "missing_weight"; products: Array<{ productId: string; name: string }> }
  | { code: "missing_destination" }
  | { code: "destination_not_served"; country: string }
  | { code: "no_rate_for_weight"; country: string; totalWeightKg: number; methods: string[] };

export interface ShippingQuote {
  requiresShipping: boolean;
  /** Peso total do carrinho (kg, 3 casas); null quando falta o peso de algum produto. */
  totalWeightKg: number | null;
  country: string | null;
  options: ShippingOption[];
  issues: ShippingIssue[];
  /** Países servidos por pelo menos um método ativo (para o seletor de destino). */
  servedCountries: string[];
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Peso de envio de uma unidade: bruto c/ embalagem, senão o peso do produto. */
export function lineUnitWeightKg(line: Pick<ShippingCartLine, "weightGrossKg" | "weightKg">): number | null {
  for (const v of [line.weightGrossKg, line.weightKg]) {
    const n = v === null || v === undefined ? NaN : Number(v);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

/**
 * Peso total = Σ (peso unitário × quantidade) das linhas que são enviadas.
 * Devolve os produtos sem peso em vez de assumir um valor.
 */
export function cartShippingWeight(lines: ShippingCartLine[]): {
  totalWeightKg: number | null;
  missing: Array<{ productId: string; name: string }>;
  requiresShipping: boolean;
} {
  const shipped = lines.filter((l) => l.requiresShipping && l.quantity > 0);
  const missing: Array<{ productId: string; name: string }> = [];
  let total = 0;
  for (const l of shipped) {
    const w = lineUnitWeightKg(l);
    if (w === null) {
      if (!missing.some((m) => m.productId === l.productId)) missing.push({ productId: l.productId, name: l.name });
      continue;
    }
    total += w * l.quantity;
  }
  return {
    totalWeightKg: missing.length > 0 ? null : round3(total),
    missing,
    requiresShipping: shipped.length > 0,
  };
}

/**
 * Escalões de peso: ordenados por max_weight, cada escalão cobre
 * (máximo do escalão anterior, max_weight]; o primeiro começa no seu
 * min_weight. Assim, tabelas como 0–2 kg / 2,01–5 kg não deixam buracos
 * (ex.: 2,005 kg cai no segundo escalão). Acima do último máximo não há tarifa.
 */
export function priceForWeight(rules: ShippingWeightRule[], weightKg: number): number | null {
  const valid = rules
    .map((r) => ({ min: Number(r.min_weight), max: Number(r.max_weight), price: Number(r.price) }))
    .filter((r) => Number.isFinite(r.max) && Number.isFinite(r.price) && r.price >= 0)
    .sort((a, b) => a.max - b.max);
  if (valid.length === 0) return null;
  const first = valid[0];
  if (weightKg < (Number.isFinite(first.min) ? first.min : 0)) return null;
  for (const r of valid) {
    if (weightKg <= r.max) return r.price;
  }
  return null;
}

function activeZones(m: ShippingMethodConfig): ShippingZoneConfig[] {
  return (m.shipping_zones || []).filter((z) => z.is_active);
}

const normCountry = (c: string | null | undefined) => (c || "").trim().toUpperCase();

/**
 * Preço de um método para um destino e peso.
 * - Método sem zonas ativas: preço base para qualquer destino (como diz a
 *   página de definições: «Sem zonas — será usado o preço base»).
 * - Método com zonas: só serve os países dessas zonas. Na zona, os escalões de
 *   peso têm prioridade; sem escalões usa o preço fixo da zona; sem nenhum dos
 *   dois usa o preço base do método.
 */
export function priceMethod(
  method: ShippingMethodConfig,
  country: string,
  weightKg: number,
): { status: "ok"; price: number; zoneName: string | null } | { status: "not_served" } | { status: "no_rate" } {
  const zones = activeZones(method);
  if (zones.length === 0) return { status: "ok", price: Number(method.base_price) || 0, zoneName: null };
  const zone = zones.find((z) => (z.countries || []).map(normCountry).includes(country));
  if (!zone) return { status: "not_served" };
  const rules = zone.weight_rules || [];
  if (rules.length > 0) {
    const p = priceForWeight(rules, weightKg);
    return p === null ? { status: "no_rate" } : { status: "ok", price: p, zoneName: zone.name };
  }
  if (zone.flat_price !== null && zone.flat_price !== undefined) {
    return { status: "ok", price: Number(zone.flat_price), zoneName: zone.name };
  }
  return { status: "ok", price: Number(method.base_price) || 0, zoneName: zone.name };
}

export function servedCountries(methods: ShippingMethodConfig[]): string[] {
  const set = new Set<string>();
  for (const m of methods.filter((x) => x.is_active)) {
    for (const z of activeZones(m)) for (const c of z.countries || []) if (normCountry(c)) set.add(normCountry(c));
  }
  return [...set].sort();
}

/**
 * Calcula as opções de envio do carrinho.
 * @param subtotalForFreeShipping valor dos produtos depois de descontos de cupão
 *   (é o que se compara com o limiar de portes grátis de cada método).
 */
export function quoteStoreShipping(params: {
  methods: ShippingMethodConfig[];
  lines: ShippingCartLine[];
  country: string | null | undefined;
  subtotalForFreeShipping: number;
}): ShippingQuote {
  const methods = params.methods
    .filter((m) => m.is_active)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const country = normCountry(params.country) || null;
  const weight = cartShippingWeight(params.lines);
  const base: ShippingQuote = {
    requiresShipping: weight.requiresShipping,
    totalWeightKg: weight.totalWeightKg,
    country,
    options: [],
    issues: [],
    servedCountries: servedCountries(methods),
  };
  if (!weight.requiresShipping) return base;

  if (methods.length === 0) base.issues.push({ code: "no_methods" });
  if (weight.missing.length > 0) base.issues.push({ code: "missing_weight", products: weight.missing });
  if (!country) base.issues.push({ code: "missing_destination" });
  if (base.issues.length > 0 || weight.totalWeightKg === null || !country) return base;

  const totalWeightKg = weight.totalWeightKg;
  let served = false;
  const noRate: string[] = [];
  for (const m of methods) {
    const r = priceMethod(m, country, totalWeightKg);
    if (r.status === "not_served") continue;
    served = true;
    if (r.status === "no_rate") {
      noRate.push(m.name);
      continue;
    }
    const threshold = m.free_shipping_threshold === null ? null : Number(m.free_shipping_threshold);
    const free = threshold !== null && threshold > 0 && params.subtotalForFreeShipping >= threshold;
    base.options.push({
      id: m.id,
      name: m.name,
      price: free ? 0 : round2(r.price),
      estimate: m.estimated_delivery,
      zoneName: r.zoneName,
      freeShippingApplied: free && r.price > 0,
    });
  }
  if (!served) base.issues.push({ code: "destination_not_served", country });
  else if (base.options.length === 0) {
    base.issues.push({ code: "no_rate_for_weight", country, totalWeightKg, methods: noRate });
  }
  return base;
}

/** Texto para o cliente da loja, em português de Portugal. */
export function describeShippingIssue(issue: ShippingIssue): string {
  switch (issue.code) {
    case "no_methods":
      return "A loja ainda não tem métodos de envio configurados. Contacte-nos para combinar o envio.";
    case "missing_weight":
      return `Não é possível calcular os portes: falta o peso de ${issue.products.map((p) => `«${p.name}»`).join(", ")}. Contacte-nos para combinar o envio.`;
    case "missing_destination":
      return "Escolha o país de entrega para calcular os portes.";
    case "destination_not_served":
      return `A loja não tem envios configurados para ${issue.country}.`;
    case "no_rate_for_weight":
      return `Não há tarifa configurada para ${issue.totalWeightKg.toLocaleString("pt-PT")} kg com destino a ${issue.country}. Contacte-nos para orçamento de envio.`;
  }
}
