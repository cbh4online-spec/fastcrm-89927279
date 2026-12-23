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

/** Código postal do Continente usado quando ainda não se conhece a morada (feeds, ficha de produto). */
export const REFERENCE_POSTAL_CODE_PT = "1000-001";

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
  /**
   * Códigos postais da zona dentro do(s) país(es) (shipping_zones.postal_codes, migração 0271).
   * Cada entrada é um intervalo «9000-9999» ou um prefixo «9». Vazio/ausente = o país todo.
   * Uma zona com códigos postais tem prioridade sobre a zona sem códigos do mesmo país
   * (ex.: «Madeira e Açores» 9000-9999 e «Portugal Continental» sem códigos).
   */
  postal_codes?: string[] | null | undefined;
}

/**
 * Tipo de serviço do método (shipping_methods.service_type, migração 0252):
 *  - transport: transporte até à morada (zonas + escalões de peso, como até aqui);
 *  - pickup: recolha pelo cliente (sem destino nem peso; preço = preço base do método);
 *  - assembly: montagem — serviço opcional à parte (storeAssembly.ts), nunca uma forma de entrega.
 * Sem coluna (migração por aplicar) = transport, o comportamento anterior.
 */
export type ShippingServiceType = "transport" | "pickup" | "assembly";
export const SHIPPING_SERVICE_TYPES: ReadonlyArray<{ value: ShippingServiceType; label: string }> = [
  { value: "transport", label: "Transporte" },
  { value: "pickup", label: "Recolha pelo cliente" },
  { value: "assembly", label: "Montagem" },
];

/** Disponibilidades a que um método se aplica (as mesmas de storeAvailability.ts). */
export type ShippingAvailabilityMode = "in_stock" | "quick_delivery" | "made_to_order";
export const SHIPPING_AVAILABILITY_MODES: readonly ShippingAvailabilityMode[] = ["in_stock", "quick_delivery", "made_to_order"];

/**
 * A que produtos o método se aplica (shipping_methods.applies_to). Lista vazia ou ausente = todos.
 * O método só é oferecido quando TODAS as linhas enviadas do carrinho cumprem as regras.
 */
export interface ShippingAppliesTo {
  availability_modes?: ShippingAvailabilityMode[] | null | undefined;
  /** products.product_type (ex.: physical). */
  product_types?: string[] | null | undefined;
  /** products.store_category_id. */
  category_ids?: string[] | null | undefined;
}

export interface ShippingMethodConfig {
  id: string;
  name: string;
  is_active: boolean;
  base_price: number;
  free_shipping_threshold: number | null;
  estimated_delivery: string | null;
  sort_order?: number | null | undefined;
  description?: string | null | undefined;
  service_type?: ShippingServiceType | string | null | undefined;
  applies_to?: ShippingAppliesTo | null | undefined;
  /** Só montagem: preços por categoria { by_category: { id: preço } } (migração 0252). */
  assembly_pricing?: unknown;
  shipping_zones?: ShippingZoneConfig[] | null | undefined;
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
  /** Disponibilidade da linha (produto + escolhas); ausente = em stock / regra antiga. */
  availabilityMode?: string | null | undefined;
  productType?: string | null | undefined;
  categoryId?: string | null | undefined;
}

export interface ShippingOption {
  id: string;
  name: string;
  price: number;
  estimate: string | null;
  zoneName: string | null;
  /** true quando o limiar de portes grátis do método foi atingido. */
  freeShippingApplied: boolean;
  /** transport ou pickup (a montagem nunca é uma opção de entrega). */
  serviceType: "transport" | "pickup";
  /** Recolha: local/indicações configurados no método (description). */
  details?: string | null | undefined;
}

export type ShippingIssue =
  | { code: "no_methods" }
  | { code: "missing_weight"; products: Array<{ productId: string; name: string }> }
  | { code: "missing_destination" }
  | { code: "missing_postal_code"; country: string }
  | { code: "destination_not_served"; country: string }
  | { code: "no_rate_for_weight"; country: string; totalWeightKg: number; methods: string[] }
  | { code: "no_method_for_cart"; products: Array<{ productId: string; name: string }> };

export interface ShippingQuote {
  requiresShipping: boolean;
  /** Peso total do carrinho (kg, 3 casas); null quando falta o peso de algum produto. */
  totalWeightKg: number | null;
  country: string | null;
  options: ShippingOption[];
  issues: ShippingIssue[];
  /** Países servidos por pelo menos um método ativo (para o seletor de destino). */
  servedCountries: string[];
  /** Países onde os portes dependem do código postal (o checkout pede-o). */
  postalCodeCountries?: string[] | undefined;
  /** Código postal usado no cálculo (null se não foi preciso ou não foi dado). */
  postalCode?: string | null | undefined;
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
  if (weightKg < (Number.isFinite(first!.min) ? first!.min : 0)) return null;
  for (const r of valid) {
    if (weightKg <= r.max) return r.price;
  }
  return null;
}

function activeZones(m: ShippingMethodConfig): ShippingZoneConfig[] {
  return (m.shipping_zones || []).filter((z) => z.is_active);
}

const normCountry = (c: string | null | undefined) => (c || "").trim().toUpperCase();

/** Só os algarismos do código postal («2785-064» → «2785064»). */
export function normPostalCode(p: string | null | undefined): string {
  return String(p || "").replace(/\D/g, "");
}

/** Código postal português completo (NNNN-NNN)? */
export function isValidPtPostalCode(p: string | null | undefined): boolean {
  return /^\d{4}-?\d{3}$/.test(String(p || "").trim());
}

/** O código postal cabe numa entrada «9000-9999» (intervalo) ou «9» (prefixo)? */
export function postalCodeMatches(postal: string, entry: string): boolean {
  const digits = normPostalCode(postal);
  if (!digits) return false;
  const range = String(entry || "").trim().match(/^(\d+)\s*-\s*(\d+)$/);
  if (range && range[1]!.length === range[2]!.length) {
    const head = digits.slice(0, range[1]!.length);
    if (head.length < range[1]!.length) return false;
    const n = Number(head);
    return n >= Number(range[1]) && n <= Number(range[2]);
  }
  const prefix = normPostalCode(entry);
  return prefix.length > 0 && digits.startsWith(prefix);
}

const zonePostalCodes = (z: ShippingZoneConfig) =>
  (z.postal_codes || []).filter((e) => typeof e === "string" && e.trim() !== "");

/**
 * Zona do método para o destino.
 * - not_served: nenhuma zona do país (ou o código postal não cabe em nenhuma);
 * - needs_postal: o país tem zonas por código postal e ainda não há código postal.
 */
function findZone(
  zones: ShippingZoneConfig[],
  country: string,
  postalCode: string | null | undefined,
): { status: "ok"; zone: ShippingZoneConfig } | { status: "not_served" } | { status: "needs_postal" } {
  const forCountry = zones.filter((z) => (z.countries || []).map(normCountry).includes(country));
  if (forCountry.length === 0) return { status: "not_served" };
  const byPostal = forCountry.filter((z) => zonePostalCodes(z).length > 0);
  if (byPostal.length === 0) return { status: "ok", zone: forCountry[0]! };
  if (!normPostalCode(postalCode)) return { status: "needs_postal" };
  const hit = byPostal.find((z) => zonePostalCodes(z).some((e) => postalCodeMatches(String(postalCode), e)));
  if (hit) return { status: "ok", zone: hit };
  const rest = forCountry.find((z) => zonePostalCodes(z).length === 0);
  return rest ? { status: "ok", zone: rest } : { status: "not_served" };
}

/** O preço deste método para o país depende do código postal (há zonas por código postal)? */
export function methodNeedsPostalCode(method: ShippingMethodConfig, country: string): boolean {
  return activeZones(method).some(
    (z) => (z.countries || []).map(normCountry).includes(country) && zonePostalCodes(z).length > 0,
  );
}

/**
 * Preço de um método para um destino e peso.
 * - Método sem zonas ativas: preço base para qualquer destino (como diz a
 *   página de definições: «Sem zonas — será usado o preço base»).
 * - Método com zonas: só serve os países dessas zonas. Na zona, os escalões de
 *   peso têm prioridade; sem escalões, ou com um peso fora deles, usa o preço
 *   fixo da zona; sem escalões nem preço fixo usa o preço base do método.
 */
export function priceMethod(
  method: ShippingMethodConfig,
  country: string,
  weightKg: number,
  postalCode?: string | null,
): { status: "ok"; price: number; zoneName: string | null } | { status: "not_served" } | { status: "no_rate" } {
  const zones = activeZones(method);
  if (zones.length === 0) return { status: "ok", price: Number(method.base_price) || 0, zoneName: null };
  const found = findZone(zones, country, postalCode);
  if (found.status !== "ok") return { status: "not_served" };
  const zone = found.zone;
  const rules = zone.weight_rules || [];
  const hasFlatPrice = zone.flat_price !== null && zone.flat_price !== undefined;
  if (rules.length > 0) {
    const p = priceForWeight(rules, weightKg);
    if (p !== null) return { status: "ok", price: p, zoneName: zone.name };
    if (!hasFlatPrice) return { status: "no_rate" };
  }
  if (hasFlatPrice) {
    return { status: "ok", price: Number(zone.flat_price), zoneName: zone.name };
  }
  return { status: "ok", price: Number(method.base_price) || 0, zoneName: zone.name };
}

/**
 * O preço deste método para o país depende do peso? null = o método não serve o país.
 * Sem zonas (preço base) ou zona com preço fixo: não precisa do peso.
 */
export function methodNeedsWeight(
  method: ShippingMethodConfig,
  country: string,
  postalCode?: string | null,
): boolean | null {
  const zones = activeZones(method);
  if (zones.length === 0) return false;
  const found = findZone(zones, country, postalCode);
  if (found.status === "not_served") return null;
  // Sem código postal ainda: precisa do peso se alguma zona do país tiver escalões.
  if (found.status === "needs_postal") {
    return zones.some((z) => (z.countries || []).map(normCountry).includes(country) && (z.weight_rules || []).length > 0);
  }
  return (found.zone.weight_rules || []).length > 0;
}

/** Alguma zona ativa do método tem escalões de peso? */
export function methodMayNeedWeight(method: ShippingMethodConfig): boolean {
  return activeZones(method).some((z) => (z.weight_rules || []).length > 0);
}

export function servedCountries(methods: ShippingMethodConfig[]): string[] {
  const set = new Set<string>();
  for (const m of methods.filter((x) => x.is_active)) {
    for (const z of activeZones(m)) for (const c of z.countries || []) if (normCountry(c)) set.add(normCountry(c));
  }
  return [...set].sort();
}

export function methodServiceType(m: Pick<ShippingMethodConfig, "service_type">): ShippingServiceType {
  return m.service_type === "pickup" || m.service_type === "assembly" ? m.service_type : "transport";
}

const cleanList = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim()))] : [];

/** Regras de aplicação normalizadas (listas vazias = sem restrição). */
export function parseAppliesTo(raw: unknown): { availabilityModes: string[]; productTypes: string[]; categoryIds: string[] } {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    availabilityModes: cleanList(o["availability_modes"]).filter((m) => (SHIPPING_AVAILABILITY_MODES as readonly string[]).includes(m)),
    productTypes: cleanList(o["product_types"]),
    categoryIds: cleanList(o["category_ids"]),
  };
}

/** A linha cumpre as regras do método? Sem regras = sim. */
export function methodAppliesToLine(
  m: Pick<ShippingMethodConfig, "applies_to">,
  line: Pick<ShippingCartLine, "availabilityMode" | "productType" | "categoryId">,
): boolean {
  const r = parseAppliesTo(m.applies_to);
  const mode = line.availabilityMode || "in_stock";
  if (r.availabilityModes.length > 0 && !r.availabilityModes.includes(mode)) return false;
  if (r.productTypes.length > 0 && !r.productTypes.includes(String(line.productType || ""))) return false;
  if (r.categoryIds.length > 0 && !(line.categoryId && r.categoryIds.includes(line.categoryId))) return false;
  return true;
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
  /** Código postal de entrega (só é preciso quando o país tem zonas por código postal). */
  postalCode?: string | null | undefined;
  subtotalForFreeShipping: number;
}): ShippingQuote {
  const active = params.methods
    .filter((m) => m.is_active)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  // A montagem é um serviço à parte: nunca entra como forma de entrega.
  const delivery = active.filter((m) => methodServiceType(m) !== "assembly");
  const shippedLines = params.lines.filter((l) => l.requiresShipping && l.quantity > 0);
  // Só os métodos cujas regras servem todas as linhas enviadas do carrinho.
  const applicable = delivery.filter((m) => shippedLines.every((l) => methodAppliesToLine(m, l)));
  const transport = applicable.filter((m) => methodServiceType(m) === "transport");
  const pickup = applicable.filter((m) => methodServiceType(m) === "pickup");

  const country = normCountry(params.country) || null;
  const weight = cartShippingWeight(params.lines);
  const base: ShippingQuote = {
    requiresShipping: weight.requiresShipping,
    totalWeightKg: weight.totalWeightKg,
    country,
    options: [],
    issues: [],
    servedCountries: servedCountries(transport),
    postalCodeCountries: servedCountries(transport).filter((c) => transport.some((m) => methodNeedsPostalCode(m, c))),
    postalCode: null,
  };
  if (!weight.requiresShipping) return base;

  const freeFor = (m: ShippingMethodConfig, price: number) => {
    const threshold = m.free_shipping_threshold === null || m.free_shipping_threshold === undefined ? null : Number(m.free_shipping_threshold);
    const free = threshold !== null && threshold > 0 && round2(params.subtotalForFreeShipping) >= threshold;
    return { price: free ? 0 : round2(price), freeShippingApplied: free && price > 0 };
  };

  // Recolha: não depende do destino nem do peso; preço = preço base configurado no método.
  for (const m of pickup) {
    base.options.push({
      id: m.id,
      name: m.name,
      ...freeFor(m, Number(m.base_price) || 0),
      estimate: m.estimated_delivery,
      zoneName: null,
      serviceType: "pickup",
      details: m.description?.trim() || null,
    });
  }

  if (delivery.length === 0) {
    base.issues.push({ code: "no_methods" });
    return base;
  }
  if (applicable.length === 0) {
    const products = shippedLines
      .filter((l) => !delivery.some((m) => methodAppliesToLine(m, l)))
      .map((l) => ({ productId: l.productId, name: l.name }));
    base.issues.push({
      code: "no_method_for_cart",
      products: (products.length > 0 ? products : shippedLines.map((l) => ({ productId: l.productId, name: l.name }))).filter(
        (p, i, arr) => arr.findIndex((x) => x.productId === p.productId) === i,
      ),
    });
    return base;
  }
  if (transport.length === 0) return base;

  // Transporte: precisa do destino; o peso só é preciso nas zonas com escalões de peso
  // (um preço fixo por zona não depende do peso).
  if (!country) {
    if (weight.missing.length > 0 && transport.some((m) => methodMayNeedWeight(m))) {
      base.issues.push({ code: "missing_weight", products: weight.missing });
    }
    base.issues.push({ code: "missing_destination" });
    return base;
  }

  const totalWeightKg = weight.totalWeightKg;
  const postalCode = normPostalCode(params.postalCode) ? String(params.postalCode).trim() : null;
  let served = false;
  let blockedByWeight = false;
  let blockedByPostal = false;
  base.postalCode = postalCode;
  const noRate: string[] = [];
  const before = base.options.length;
  for (const m of transport) {
    const needsWeight = methodNeedsWeight(m, country, postalCode);
    if (needsWeight === null) continue; // destino não servido por este método
    served = true;
    if (!postalCode && methodNeedsPostalCode(m, country)) {
      blockedByPostal = true;
      continue;
    }
    if (needsWeight && totalWeightKg === null) {
      blockedByWeight = true;
      continue;
    }
    const r = priceMethod(m, country, totalWeightKg ?? 0, postalCode);
    if (r.status === "not_served") continue;
    if (r.status === "no_rate") {
      noRate.push(m.name);
      continue;
    }
    base.options.push({
      id: m.id,
      name: m.name,
      ...freeFor(m, r.price),
      estimate: m.estimated_delivery,
      zoneName: r.zoneName,
      serviceType: "transport",
    });
  }
  if (served && base.options.length === before && blockedByPostal) {
    base.issues.push({ code: "missing_postal_code", country });
    if (weight.missing.length > 0 && transport.some((m) => methodMayNeedWeight(m))) {
      base.issues.push({ code: "missing_weight", products: weight.missing });
    }
    return base;
  }
  if (served && base.options.length === before && blockedByWeight) {
    base.issues.push({ code: "missing_weight", products: weight.missing });
    return base;
  }
  if (!served) base.issues.push({ code: "destination_not_served", country });
  else if (base.options.length === before) {
    base.issues.push({ code: "no_rate_for_weight", country, totalWeightKg: totalWeightKg ?? 0, methods: noRate });
  }
  return base;
}

/** Opção de transporte mais barata (a recolha não conta). */
export function cheapestTransport<T extends { price: number; serviceType?: string | undefined }>(options: T[]): T | null {
  const transport = options.filter((o) => o.serviceType !== "pickup");
  return transport.length === 0 ? null : transport.reduce((a, b) => (b.price < a.price ? b : a));
}

/**
 * Portes grátis a anunciar na loja: o limiar mais baixo dos métodos de transporte ativos que
 * servem todos os produtos. Devolve o método porque o limiar só vale para ele (ex.: Continente).
 */
export function advertisedFreeShipping(
  methods: Array<Pick<ShippingMethodConfig, "name" | "free_shipping_threshold" | "service_type" | "applies_to">>,
): { threshold: number; methodName: string } | null {
  let best: { threshold: number; methodName: string } | null = null;
  for (const m of methods) {
    const threshold = Number(m.free_shipping_threshold);
    if (methodServiceType(m) !== "transport" || !(threshold > 0)) continue;
    const r = parseAppliesTo(m.applies_to);
    if (r.availabilityModes.length + r.productTypes.length + r.categoryIds.length > 0) continue;
    if (!best || threshold < best.threshold) best = { threshold, methodName: m.name.trim() };
  }
  return best;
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
    case "missing_postal_code":
      return "Indique o código postal de entrega para calcular os portes.";
    case "destination_not_served":
      return `A loja não tem envios configurados para ${issue.country}.`;
    case "no_rate_for_weight":
      return `Não há tarifa configurada para ${issue.totalWeightKg.toLocaleString("pt-PT")} kg com destino a ${issue.country}. Contacte-nos para orçamento de envio.`;
    case "no_method_for_cart":
      return `A loja não tem um método de entrega configurado para ${issue.products.map((p) => `«${p.name}»`).join(", ")}. Contacte-nos para combinar a entrega.`;
  }
}

/* ------------------------------------------------------------------ */
/*  Avisos ao administrador (Loja → Definições → Envios)                */
/* ------------------------------------------------------------------ */

export interface ShippingSetupProduct {
  id: string;
  name: string;
  weight?: number | null | undefined;
  weight_gross?: number | null | undefined;
  billing_type?: string | null | undefined;
  availabilityMode?: string | null | undefined;
  productType?: string | null | undefined;
  categoryId?: string | null | undefined;
}

export type ShippingSetupSeverity = "error" | "warning" | "info";

export interface ShippingSetupWarning {
  code:
    | "no_delivery_methods"
    | "missing_estimate"
    | "zero_price_unconfirmed"
    | "no_zones_any_country"
    | "zone_without_countries"
    | "zone_without_cost_rule"
    | "weight_rules_start_above_zero"
    | "pickup_without_location"
    | "assembly_without_prices"
    | "products_missing_weight"
    | "products_without_method";
  severity: ShippingSetupSeverity;
  message: string;
  methodId?: string | undefined;
  products?: Array<{ id: string; name: string }> | undefined;
}

const listNames = (items: Array<{ name: string }>, max = 5) =>
  items.slice(0, max).map((p) => `«${p.name}»`).join(", ") + (items.length > max ? ` e mais ${items.length - max}` : "");

/**
 * O que falta ou deve ser confirmado na configuração de envios de UMA loja.
 * Não corrige nada: só descreve. Os produtos são os publicados dessa loja.
 */
export function shippingSetupWarnings(methods: ShippingMethodConfig[], products: ShippingSetupProduct[]): ShippingSetupWarning[] {
  const out: ShippingSetupWarning[] = [];
  const active = methods.filter((m) => m.is_active);
  const delivery = active.filter((m) => methodServiceType(m) !== "assembly");
  const shipped = products.filter((p) => !["recurring", "subscription"].includes(String(p.billing_type || "").toLowerCase()));

  if (delivery.length === 0) {
    out.push({
      code: "no_delivery_methods",
      severity: "error",
      message: "Não há nenhum método de entrega ativo: o checkout não consegue calcular portes.",
    });
  }

  for (const m of active) {
    const type = methodServiceType(m);
    const zones = (m.shipping_zones || []).filter((z) => z.is_active);
    const price = Number(m.base_price) || 0;
    if (type !== "assembly" && !m.estimated_delivery?.trim()) {
      out.push({ code: "missing_estimate", severity: "warning", methodId: m.id, message: `«${m.name}»: sem prazo indicado. No checkout não aparece nenhum prazo para este método.` });
    }
    if (type === "assembly") {
      const by = m.assembly_pricing && typeof m.assembly_pricing === "object" ? (m.assembly_pricing as any).by_category : null;
      const hasCategoryPrices = !!by && typeof by === "object" && Object.values(by).some((v) => Number(v) > 0);
      if (!hasCategoryPrices) {
        out.push({
          code: "assembly_without_prices",
          severity: "warning",
          methodId: m.id,
          message: `«${m.name}»: sem preços por categoria. Os produtos sem preço de montagem na ficha aparecem como «Montagem sob orçamento» e não são cobrados.`,
        });
      }
      continue;
    }
    if (type === "pickup") {
      if (!m.description?.trim()) {
        out.push({ code: "pickup_without_location", severity: "warning", methodId: m.id, message: `«${m.name}»: recolha sem local indicado (use a descrição do método).` });
      }
      continue;
    }
    if (zones.length === 0) {
      out.push({
        code: "no_zones_any_country",
        severity: "warning",
        methodId: m.id,
        message: `«${m.name}»: sem zonas, é oferecido para qualquer país ao preço base (${price.toFixed(2)} €) e o checkout não sabe que países servir.`,
      });
      if (price === 0) {
        out.push({ code: "zero_price_unconfirmed", severity: "warning", methodId: m.id, message: `«${m.name}»: preço 0 € sem tarifas por zona. Confirme se a entrega é mesmo gratuita.` });
      }
    }
    for (const z of zones) {
      if (!z.countries || z.countries.length === 0) {
        out.push({ code: "zone_without_countries", severity: "warning", methodId: m.id, message: `«${m.name}» › «${z.name}»: zona sem países, nunca é usada.` });
      }
      const rules = z.weight_rules || [];
      if (rules.length === 0 && (z.flat_price === null || z.flat_price === undefined)) {
        out.push({
          code: "zone_without_cost_rule",
          severity: "warning",
          methodId: m.id,
          message: `«${m.name}» › «${z.name}»: sem escalões de peso nem preço fixo; usa o preço base do método (${price.toFixed(2)} €).`,
        });
      }
      if (rules.length > 0) {
        const firstMin = Math.min(...rules.map((r) => Number(r.min_weight)).filter(Number.isFinite));
        if (Number.isFinite(firstMin) && firstMin > 0) {
          out.push({
            code: "weight_rules_start_above_zero",
            severity: "warning",
            methodId: m.id,
            message: `«${m.name}» › «${z.name}»: o primeiro escalão começa em ${firstMin.toLocaleString("pt-PT")} kg; carrinhos mais leves ficam sem tarifa.`,
          });
        }
      }
    }
  }

  // Só os escalões de peso precisam do peso dos produtos (preço fixo por zona não).
  const transportByWeight = delivery.some((m) => methodServiceType(m) === "transport" && methodMayNeedWeight(m));
  if (transportByWeight) {
    const noWeight = shipped.filter((p) => lineUnitWeightKg({ weightGrossKg: p.weight_gross ?? null, weightKg: p.weight ?? null }) === null);
    if (noWeight.length > 0) {
      out.push({
        code: "products_missing_weight",
        severity: "error",
        products: noWeight.map((p) => ({ id: p.id, name: p.name })),
        message: `${noWeight.length} produto(s) publicado(s) sem peso: os portes por escalões de peso não podem ser calculados (${listNames(noWeight)}).`,
      });
    }
  }
  if (delivery.length > 0) {
    const uncovered = shipped.filter((p) => !delivery.some((m) => methodAppliesToLine(m, p)));
    if (uncovered.length > 0) {
      out.push({
        code: "products_without_method",
        severity: "error",
        products: uncovered.map((p) => ({ id: p.id, name: p.name })),
        message: `${uncovered.length} produto(s) publicado(s) sem nenhum método de entrega aplicável (${listNames(uncovered)}).`,
      });
    }
  }
  return out;
}

/**
 * Compara o código postal usado nos portes com o da morada dada no pagamento (Stripe).
 * Devolve campos a juntar a store_orders.shipping_address: o código usado nos portes e,
 * se os 4 primeiros algarismos forem diferentes, postal_code_mismatch = true (a loja
 * confirma os portes antes de enviar; ex.: portes do Continente e morada nas ilhas).
 */
export function shippingPostalCheck(
  quoted: unknown,
  actual: unknown,
): { quoted_postal_code?: string | undefined; postal_code_mismatch?: boolean | undefined } {
  const q = typeof quoted === "string" ? quoted.trim() : "";
  if (!normPostalCode(q)) return {};
  const a = typeof actual === "string" ? actual : "";
  const mismatch = normPostalCode(q).slice(0, 4) !== normPostalCode(a).slice(0, 4);
  return mismatch ? { quoted_postal_code: q, postal_code_mismatch: true } : { quoted_postal_code: q };
}
