/**
 * Validação determinística dos preços de mercado (Análise de mercado).
 *
 * Um preço só é aceite quando o servidor confirma, na própria página da loja,
 * que pertence ao artigo certo (SKU/MPN ou código de barras exatos), que é uma
 * oferta única em euros de um artigo novo, e que é um PVP com IVA incluído.
 * Nada aqui depende do que um modelo de IA devolve.
 *
 * Partilhado com o browser (src/lib/products/marketPriceValidation.ts) para os testes.
 */

export type SourceStatus = "accepted" | "unverified" | "rejected";

export interface SourceVerdict {
  url: string;
  host: string;
  status: SourceStatus;
  /** Motivo legível (pt-PT) da aceitação ou rejeição, para revisão humana. */
  reason: string;
  /** PVP lido nos dados estruturados da página (só quando foi possível lê-lo). */
  price?: number | undefined;
  vat_included?: boolean | null | undefined;
  /** Nome do artigo declarado pela loja. */
  product_name?: string | undefined;
  matched_by?: "sku" | "barcode" | "name" | undefined;
  /** Preço lido num comparador (ex. KuantoKusta) e não no site da própria loja. */
  via?: "kuantokusta" | undefined;
  /** Identificador da loja quando o preço vem de um comparador (nome curto normalizado, ex. «kontrolsat»). */
  store_label?: string | undefined;
}

export interface ReferenceTarget {
  sku: string | null;
  barcode: string | null;
  productName: string;
  /** Domínios da nossa própria loja configurados no workspace (store_settings.custom_domain). */
  ownHosts?: string[] | undefined;
}

// ── Domínios que nunca são lojas a considerar ────────────────────────────────

const EXCLUDED_HOSTS: Array<[RegExp, string]> = [
  [/(^|\.)(metodopare\.ai|vigiatotal\.com|lovable\.app|lovableproject\.com)$/i, "é a nossa própria loja"],
  [/(^|\.)(google|bing|duckduckgo|yahoo)\.[a-z.]+$/i, "motor de pesquisa, não é uma loja"],
  [/(^|\.)(facebook|instagram|youtube|linkedin|pinterest|twitter|x|tiktok|reddit)\.com$/i, "rede social, não é uma loja"],
  [/(^|\.)(idealo|kelkoo|kuantokusta|pricerunner|trovaprezzi|ledenicheur|preciolandia|kimovil|shopmania|pricespy|geizhals|billiger)\.[a-z.]+$/i, "comparador de preços, não é uma loja"],
  [/(^|\.)ajax\.systems$/i, "site do fabricante, sem preço de venda"],
];

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

/** Devolve o motivo de exclusão do domínio, ou null se pode ser uma loja. */
export function excludedHostReason(url: string, ownHosts: string[] = []): string | null {
  const host = hostOf(url);
  if (!host) return "URL inválido";
  for (const own of ownHosts) {
    const o = own.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
    if (o && (host === o || host.endsWith(`.${o}`))) return "é a nossa própria loja";
  }
  if (/\.pdf($|\?)/i.test(url)) return "documento PDF (tabela de preços), não é uma página de loja";
  for (const [re, reason] of EXCLUDED_HOSTS) if (re.test(host)) return reason;
  return null;
}

// ── Referência exata ─────────────────────────────────────────────────────────

const SEP = "[\\s\\-_./]?";

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function normalizeRef(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function normalizeGtin(value: string): string {
  return value.replace(/\D/g, "").replace(/^0+/, "");
}

/**
 * Padrão da referência exata: os blocos alfanuméricos do SKU pela mesma ordem
 * (separadores opcionais entre blocos) e sem continuação de código antes ou
 * depois — «DS-2CD2143G2-I» não aceita «DS-2CD2143G2-IS» nem «XDS-2CD2143G2-I».
 */
export function referencePattern(ref: string | null): RegExp | null {
  if (!ref) return null;
  const parts = ref.match(/[A-Za-z0-9]+/g);
  if (!parts || parts.join("").length < 4) return null;
  const body = parts.map(escapeRe).join(SEP);
  return new RegExp(
    `(?<![A-Za-z0-9])(?<![A-Za-z0-9][\\-_./])${body}(?![A-Za-z0-9])(?![\\-_./][A-Za-z0-9])`,
    "i",
  );
}

/** GTIN válido: 8 a 14 dígitos contados antes de retirar zeros à esquerda. */
function validGtinDigits(barcode: string | null): string | null {
  if (!barcode) return null;
  const raw = barcode.replace(/\D/g, "");
  if (raw.length < 8 || raw.length > 14) return null;
  const digits = normalizeGtin(raw);
  return digits ? digits : null;
}

function barcodePattern(barcode: string | null): RegExp | null {
  const digits = validGtinDigits(barcode);
  if (!digits) return null;
  return new RegExp(`(?<!\\d)0*${digits}(?!\\d)`);
}

/** Verdadeiro se o texto contém a referência exata (SKU) ou o código de barras. */
export function textMentionsReference(text: string, target: ReferenceTarget): "sku" | "barcode" | null {
  const skuRe = referencePattern(target.sku);
  if (skuRe && skuRe.test(text)) return "sku";
  const ean = barcodePattern(target.barcode);
  if (ean && ean.test(text)) return "barcode";
  return null;
}

/** A referência é específica o suficiente para pesquisar sem falsos positivos. */
export function hasUsableReference(target: ReferenceTarget): boolean {
  return !!(referencePattern(target.sku) || barcodePattern(target.barcode));
}

// ── Página: texto visível e dados estruturados ──────────────────────────────

export function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&euro;|&#8364;/gi, "€")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ");
}

type Node = Record<string, unknown>;

function asArray(v: unknown): unknown[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

function typesOf(node: Node): string[] {
  return asArray(node["@type"]).map((t) => String(t).replace(/^https?:\/\/schema\.org\//i, ""));
}

function jsonLdNodes(html: string): Node[] {
  const out: Node[] = [];
  const blocks = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  const visit = (n: unknown) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(visit);
    const obj = n as Node;
    out.push(obj);
    for (const v of Object.values(obj)) if (v && typeof v === "object") visit(v);
  };
  for (const b of blocks) {
    try {
      visit(JSON.parse(b[1]!.trim()));
    } catch {
      // bloco inválido: ignorar
    }
  }
  return out;
}

const PRODUCT_TYPES = new Set(["Product", "IndividualProduct", "ProductGroup", "ProductModel"]);

function isProduct(node: Node) {
  return typesOf(node).some((t) => PRODUCT_TYPES.has(t));
}

function identifiersOf(node: Node): { refs: string[]; gtins: string[] } {
  const refs: string[] = [];
  const gtins: string[] = [];
  for (const key of ["sku", "mpn", "productID"]) {
    for (const v of asArray(node[key])) if (typeof v === "string" || typeof v === "number") refs.push(String(v));
  }
  for (const key of ["gtin", "gtin8", "gtin12", "gtin13", "gtin14", "ean"]) {
    for (const v of asArray(node[key])) if (typeof v === "string" || typeof v === "number") gtins.push(String(v));
  }
  return { refs, gtins };
}

function identifierMatch(node: Node, target: ReferenceTarget): "sku" | "barcode" | null {
  const { refs, gtins } = identifiersOf(node);
  const sku = target.sku && referencePattern(target.sku) ? normalizeRef(target.sku) : null;
  if (sku && refs.some((r) => normalizeRef(r) === sku)) return "sku";
  const ean = validGtinDigits(target.barcode);
  if (ean && [...gtins, ...refs].some((g) => normalizeGtin(g) === ean && /^\d+$/.test(g.trim())))
    return "barcode";
  return null;
}

/** Converte «1.234,56», «1234.56» ou 1234.56 em número. */
export function parsePrice(raw: unknown): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) && raw > 0 ? raw : null;
  if (typeof raw !== "string") return null;
  let s = raw.replace(/[^\d.,]/g, "");
  if (!s) return null;
  if (s.includes(",") && s.includes(".")) {
    s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (s.includes(",")) {
    s = s.replace(",", ".");
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 && n < 1_000_000 ? Math.round(n * 100) / 100 : null;
}

const LIST_PRICE_TYPES = /(ListPrice|SRP|MSRP|StrikethroughPrice|InvoicePrice)/i;

type OfferRead =
  | { ok: true; price: number; vatFromData: boolean | null }
  | { ok: false; reason: string };

/** Quantidade mínima declarada num QuantitativeValue (value ou minValue); 1 quando não declarada. */
function minQuantity(q: unknown): number {
  for (const item of asArray(q)) {
    if (!item || typeof item !== "object") continue;
    const n = Number((item as Node)["minValue"] ?? (item as Node)["value"]);
    if (Number.isFinite(n) && n > 1) return n;
  }
  return 1;
}

/** Falso quando a oferta declara uma validade já terminada ou ainda por começar. */
function isCurrentlyValid(node: Node, now = Date.now()): boolean {
  const until = Date.parse(String(node["priceValidUntil"] ?? node["validThrough"] ?? ""));
  if (Number.isFinite(until) && until + 86_400_000 < now) return false;
  const from = Date.parse(String(node["validFrom"] ?? ""));
  if (Number.isFinite(from) && from > now) return false;
  return true;
}

const USED_CONDITION = /(Used|Refurbished|Damaged)Condition/i;

/**
 * Lê a oferta única de um produto: rejeita intervalos, variantes, usados, moeda não-EUR, preços de tabela
 * e preços ou indicações de IVA contraditórios. A indicação de IVA só conta quando acompanha o mesmo valor.
 */
export function readOffer(product: Node): OfferRead {
  if (USED_CONDITION.test(String(product["itemCondition"] ?? ""))) {
    return { ok: false, reason: "artigo usado ou recondicionado" };
  }
  const offers = asArray(product["offers"]).filter((o): o is Node => !!o && typeof o === "object");
  if (!offers.length) return { ok: false, reason: "a página não declara nenhuma oferta de venda" };

  const prices = new Set<number>();
  const vatFlags = new Set<boolean>();

  for (const offer of offers) {
    const types = typesOf(offer);
    // Uma oferta agregada resume várias ofertas (vendedores, estados, variantes) que não são validadas uma a uma.
    if (types.includes("AggregateOffer")) {
      return { ok: false, reason: "oferta agregada de vários vendedores ou variantes (não é um preço único verificável)" };
    }
    if (USED_CONDITION.test(String(offer["itemCondition"] ?? ""))) {
      return { ok: false, reason: "artigo usado ou recondicionado" };
    }
    if (/Discontinued/i.test(String(offer["availability"] ?? ""))) {
      return { ok: false, reason: "artigo descontinuado nesta loja (preço possivelmente desatualizado)" };
    }

    // Todos os valores de venda declarados nesta oferta (o próprio preço e cada especificação que não seja de tabela).
    // Preços só para compras mínimas de várias unidades não são comparáveis com o preço de um artigo.
    if (/LeaseOut|Repair|Maintain|ProvideService/i.test(String(offer["businessFunction"] ?? ""))) {
      return { ok: false, reason: "aluguer ou serviço, não venda do artigo" };
    }
    if (!isCurrentlyValid(offer)) {
      return { ok: false, reason: "preço fora do período de validade declarado pela loja" };
    }
    if (minQuantity(offer["eligibleQuantity"]) > 1) {
      return { ok: false, reason: "preço só para compras de várias unidades" };
    }
    const amounts: Array<{ price: number; currency: string | null; vat: boolean | null }> = [];
    const offerCurrency = typeof offer["priceCurrency"] === "string" ? offer["priceCurrency"] : null;
    const offerVat = typeof offer["valueAddedTaxIncluded"] === "boolean" ? offer["valueAddedTaxIncluded"] : null;
    const offerPrice = parsePrice(offer["price"]);
    if (offerPrice != null) amounts.push({ price: offerPrice, currency: offerCurrency, vat: offerVat });

    for (const spec of asArray(offer["priceSpecification"])) {
      if (!spec || typeof spec !== "object") continue;
      const sp = spec as Node;
      if (sp["billingDuration"] != null || sp["billingIncrement"] != null || sp["billingStart"] != null) {
        return { ok: false, reason: "preço periódico (aluguer ou subscrição), não preço de compra" };
      }
      if (!isCurrentlyValid(sp)) {
        return { ok: false, reason: "preço fora do período de validade declarado pela loja" };
      }
      if (minQuantity(sp["eligibleQuantity"]) > 1 || minQuantity(sp["referenceQuantity"]) > 1) {
        return { ok: false, reason: "preço por várias unidades, não por artigo" };
      }
      if (LIST_PRICE_TYPES.test(String(sp["priceType"] ?? ""))) continue; // preço de tabela / riscado
      const specPrice = parsePrice(sp["price"]);
      if (specPrice == null) {
        if (sp["minPrice"] != null || sp["maxPrice"] != null) {
          return { ok: false, reason: "intervalo de preços (mínimo/máximo)" };
        }
        continue;
      }
      amounts.push({
        price: specPrice,
        currency: typeof sp["priceCurrency"] === "string" ? sp["priceCurrency"] : offerCurrency,
        vat: typeof sp["valueAddedTaxIncluded"] === "boolean" ? sp["valueAddedTaxIncluded"] : offerVat,
      });
    }

    if (!amounts.length) return { ok: false, reason: "oferta sem preço legível" };
    if (new Set(amounts.map((x) => x.price)).size > 1) {
      return { ok: false, reason: "preços diferentes na mesma oferta (por exemplo com e sem IVA)" };
    }
    for (const x of amounts) {
      if (!x.currency) return { ok: false, reason: "moeda não declarada nos dados estruturados" };
      if (x.currency.toUpperCase() !== "EUR") return { ok: false, reason: `preço em ${x.currency.toUpperCase()}, não em euros` };
      if (x.vat != null) vatFlags.add(x.vat);
    }
    prices.add(amounts[0]!.price);
  }

  if (prices.size > 1) {
    return { ok: false, reason: "vários preços na mesma página (variantes ou opções)" };
  }
  if (vatFlags.size > 1) {
    return { ok: false, reason: "os dados estruturados indicam o mesmo preço com e sem IVA" };
  }
  return { ok: true, price: [...prices][0]!, vatFromData: (vatFlags.size ? [...vatFlags][0] : null)! };
}

// ── IVA ──────────────────────────────────────────────────────────────────────

const VAT_INCLUDED =
  /(iva\s*(inclu[ií]d[oa]|incl\.?|inc\.)|c\/\s*iva|com\s+iva|iva\s+incluido|impuestos\s+incluidos|tva\s+inclus|inkl\.?\s*mwst|incl\.?\s*vat|vat\s+included|tax\s+included|ttc\b)/i;
const VAT_EXCLUDED =
  /(s\/\s*iva|sem\s+iva|\+\s*iva|iva\s+n[aã]o\s+inclu[ií]d|excl\.?\s*(de\s+)?iva|iva\s+exclu[ií]d|sin\s+iva|iva\s+no\s+incluido|impuestos\s+no\s+incluidos|excl\.?\s*vat|ex\.?\s*vat|vat\s+excluded|hors\s+taxes?|exkl\.?\s*mwst|zzgl\.?\s*mwst)/i;

export type VatCheck = { included: boolean | null; reason: string };

/** Declarações gerais da loja, válidas para todos os preços da página. */
const VAT_ALL_PRICES =
  /(todos\s+os\s+pre[cç]os\s+(incluem|t[eê]m|com)\s+(o\s+)?iva|pre[cç]os\s+com\s+iva\s+inclu[ií]do|todos\s+los\s+precios\s+incluyen\s+(el\s+)?iva|precios\s+con\s+iva\s+incluido|all\s+prices\s+include\s+vat)/i;

const ANY_PRICE = /\d+[.,]\d{2}(?!\d)|\d+\s*€/g;

/** Trechos de texto junto de cada ocorrência do preço, cortados no preço vizinho seguinte/anterior. */
function priceContexts(text: string, price: number): string[] {
  const [intPart, cents] = price.toFixed(2).split(".");
  const intRe = intPart!.replace(/\B(?=(\d{3})+(?!\d))/g, "[.\\s ]?");
  const patterns = [`(?<![\\d.,])${intRe}[.,]${cents}(?!\\d)`];
  if (cents === "00") patterns.push(`(?<![\\d.,])${intRe}(?=\\s*€)`);
  const re = new RegExp(patterns.join("|"), "g");
  const out: string[] = [];
  for (const m of text.matchAll(re)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    let after = text.slice(end, end + 40);
    ANY_PRICE.lastIndex = 0;
    const nextAfter = after.replace(/^\s*€/, "").search(ANY_PRICE);
    if (nextAfter >= 0) after = after.slice(0, nextAfter + (after.length - after.replace(/^\s*€/, "").length));
    let before = text.slice(Math.max(0, start - 25), start);
    const prev = [...before.matchAll(ANY_PRICE)].pop();
    if (prev) before = before.slice((prev.index ?? 0) + prev[0].length);
    out.push(`${before} ${after}`);
  }
  return out;
}

/**
 * Confirma se o preço é PVP com IVA: primeiro pelos dados estruturados; depois pelo texto junto
 * desse mesmo valor na página, ou por uma declaração geral da loja («todos os preços incluem IVA»).
 */
export function checkVat(vatFromData: boolean | null, text: string, price?: number): VatCheck {
  if (vatFromData === true) return { included: true, reason: "IVA incluído declarado nos dados estruturados" };
  if (vatFromData === false) return { included: false, reason: "a loja declara o preço sem IVA" };
  const pageExc = VAT_EXCLUDED.test(text);
  const scope = price == null ? [text] : priceContexts(text, price);
  const inc = scope.some((t) => VAT_INCLUDED.test(t));
  const exc = scope.some((t) => VAT_EXCLUDED.test(t));
  if (inc && !exc) return { included: true, reason: "a página indica «IVA incluído» junto deste preço" };
  if (exc && !inc) return { included: false, reason: "a página indica este preço sem IVA" };
  if (inc && exc) return { included: null, reason: "a página mostra preços com e sem IVA; não é possível saber qual é este" };
  if (VAT_ALL_PRICES.test(text) && !pageExc) {
    return { included: true, reason: "a loja declara que todos os preços incluem IVA" };
  }
  return { included: null, reason: "a página não indica junto deste preço se inclui IVA" };
}

// ── Artigo certo: packs, usados, acessórios ─────────────────────────────────

const PACK = /(\bpack\b|\blote\b|conjunto\s+de\s+\d+|\b\d+\s*(unidades|unid\.|pcs|pe[cç]as)\b)/i;
const USED_NAME = /(\busad[oa]\b|\bused\b|pre[\s-]?owned|second[\s-]?hand|\bocasi[oó]n\b|recondicionad|\bseminov|refurbished|open[\s-]?box|segunda[\s-]m[aã]o|reacondicionad)/i;
const ACCESSORY = /(\bpara\b|\bcompat[ií]vel\b|\bcompatible\b|\bfor\b|\bsuporte\b|\bacess[oó]rio|\baccessor|\bbracket\b|\bcapa\b|\bcover\b|\bholder\b|\bmount\b)/i;

function nameOf(node: Node): string {
  return typeof node["name"] === "string" ? node["name"].slice(0, 200) : "";
}

// ── Avaliação de uma página ─────────────────────────────────────────────────

/**
 * Decide, só com o HTML da página, se o preço pode ser usado.
 * accepted = artigo certo + loja com oferta + EUR + PVP com IVA confirmado.
 * unverified = artigo e preço lidos, mas IVA não confirmado (mostrado, nunca usado).
 * rejected = tudo o resto, com o motivo.
 */
export function evaluateSourcePage(url: string, html: string, target: ReferenceTarget): SourceVerdict {
  const host = hostOf(url);
  const base = { url, host };
  const excluded = excludedHostReason(url, target.ownHosts);
  if (excluded) return { ...base, status: "rejected", reason: excluded };

  const text = visibleText(html);
  const nodes = jsonLdNodes(html);
  const products = nodes.filter(isProduct);

  const byId = products
    .map((p) => ({ p, by: identifierMatch(p, target) }))
    .filter((m): m is { p: Node; by: "sku" | "barcode" } => !!m.by);

  let matches: Array<{ p: Node; by: "sku" | "barcode" | "name" }> = byId;
  if (!matches.length) {
    // Só pelo nome quando o produto não declara nenhum identificador (nunca contra um identificador diferente).
    const skuRe = referencePattern(target.sku);
    matches = products
      .filter((p) => {
        const ids = identifiersOf(p);
        return !ids.refs.length && !ids.gtins.length && !!skuRe && skuRe.test(nameOf(p));
      })
      .map((p) => ({ p, by: "name" as const }));
  }

  if (!matches.length) {
    const otherIds = products.flatMap((p) => identifiersOf(p).refs).slice(0, 3);
    if (otherIds.length) {
      return { ...base, status: "rejected", reason: `os dados da página descrevem outro artigo (${otherIds.join(", ")})` };
    }
    if (!textMentionsReference(text, target)) {
      return { ...base, status: "rejected", reason: "referência exata não encontrada na página" };
    }
    return {
      ...base,
      status: "rejected",
      reason: products.length
        ? "a página tem a referência, mas os dados de produto não a identificam"
        : "a página tem a referência, mas não tem dados estruturados de produto com preço",
    };
  }

  const first = matches[0];
  const productName = nameOf(first!.p);

  if (matches.some((m) => typesOf(m.p).includes("ProductGroup"))) {
    return { ...base, status: "rejected", reason: "página de produto com variantes", product_name: productName };
  }

  const ourName = target.productName || "";
  // Verifica todas as fichas com a referência. Usado/recondicionado rejeita sempre; pack só quando o nosso artigo não é um pack.
  for (const m of matches) {
    const name = nameOf(m.p);
    if (USED_NAME.test(name)) {
      return { ...base, status: "rejected", reason: "artigo usado ou recondicionado", product_name: name };
    }
    if (PACK.test(name) && !PACK.test(ourName)) {
      return { ...base, status: "rejected", reason: "pack ou lote de várias unidades", product_name: name };
    }
    if (m.by === "name" && ACCESSORY.test(name) && !ACCESSORY.test(ourName)) {
      return { ...base, status: "rejected", reason: "parece um acessório para o artigo, não o próprio artigo", product_name: name };
    }
  }

  const reads = matches.map((m) => readOffer(m.p));
  const failed = reads.find((r): r is { ok: false; reason: string } => !r.ok);
  if (failed) return { ...base, status: "rejected", reason: failed.reason, product_name: productName, matched_by: first!.by };
  const okReads = reads as Array<{ ok: true; price: number; vatFromData: boolean | null }>;
  if (new Set(okReads.map((r) => r.price)).size > 1) {
    return { ...base, status: "rejected", reason: "dados estruturados ambíguos: vários preços para a mesma referência", product_name: productName };
  }

  // As indicações de IVA de todas as fichas com a referência têm de concordar.
  const vatDeclared = new Set(okReads.map((r) => r.vatFromData).filter((v): v is boolean => v != null));
  if (vatDeclared.size > 1) {
    return { ...base, status: "rejected", reason: "dados estruturados ambíguos: o mesmo preço aparece com e sem IVA", product_name: productName };
  }
  const price = okReads[0]!.price;
  const vatFromData = vatDeclared.size ? [...vatDeclared][0] : null;
  const vat = checkVat(vatFromData!, text, price);
  const matchedLabel =
    first!.by === "sku" ? "SKU/MPN exato nos dados do produto" : first!.by === "barcode" ? "código de barras exato" : "referência exata no nome do produto";

  if (vat.included === true) {
    return {
      ...base,
      status: "accepted",
      reason: `${matchedLabel}; oferta única em EUR; ${vat.reason}`,
      price,
      vat_included: true,
      product_name: productName,
      matched_by: first!.by,
    };
  }
  if (vat.included === false) {
    return { ...base, status: "rejected", reason: `${vat.reason} (não é PVP)`, price, vat_included: false, product_name: productName, matched_by: first!.by };
  }
  return {
    ...base,
    status: "unverified",
    reason: `Não validado: ${vat.reason}`,
    price,
    vat_included: null,
    product_name: productName,
    matched_by: first!.by,
  };
}

// ── KuantoKusta (comparador de preços em Portugal) ──────────────────────────
//
// O KuantoKusta não é uma loja, mas cada ficha de produto lista as lojas que vendem o artigo,
// com o preço de cada uma. A ficha é validada pelos mesmos critérios (SKU/MPN ou EAN exatos nos
// dados estruturados) e cada loja listada passa a ser uma fonte separada.

const KUANTOKUSTA_HOST = /(^|\.)kuantokusta\.pt$/i;
/** Preços que o KuantoKusta verificou há mais do que isto não são usados. */
export const KUANTOKUSTA_MAX_AGE_DAYS = 7;

export function isKuantoKustaUrl(url: string): boolean {
  return KUANTOKUSTA_HOST.test(hostOf(url));
}

/** Ficha de produto do KuantoKusta (https://www.kuantokusta.pt/p/<id>/<nome>). */
export function isKuantoKustaProductUrl(url: string): boolean {
  if (!isKuantoKustaUrl(url)) return false;
  try {
    return /^\/p\/\d+(\/|$)/.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

/** Endereço de pesquisa do KuantoKusta para uma referência. */
export function kuantoKustaSearchUrl(query: string): string {
  return `https://www.kuantokusta.pt/search?q=${encodeURIComponent(query)}`;
}

/** Fichas de produto listadas numa página de resultados do KuantoKusta, sem repetidos e sem parâmetros. */
export function kuantoKustaProductLinks(html: string, limit = 5): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/href=["'](?:https?:\/\/(?:www\.)?kuantokusta\.pt)?(\/p\/\d+\/[^"'?#\s]*)/gi)) {
    out.add(`https://www.kuantokusta.pt${m[1]}`);
    if (out.size >= limit) break;
  }
  return [...out];
}

/** Forma canónica de uma ficha do KuantoKusta (sem parâmetros de pesquisa), para não a ler duas vezes. */
export function canonicalKuantoKustaUrl(url: string): string {
  try {
    const u = new URL(url);
    return `https://www.kuantokusta.pt${u.pathname.replace(/\/$/, "")}`;
  } catch {
    return url;
  }
}

/** Identidade curta de uma loja (sem acentos, maiúsculas nem separadores), igual para o comparador e para o site. */
export function storeLabel(value: string): string {
  return normalizeRef(value.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
}

type ComparatorOffer = {
  store: string;
  slug: string;
  price: number | null;
  productName: string;
  checkedAt: string | null;
  /** Motivo de rejeição já apurado nos dados da oferta (estado, quantidade, validade, IVA). */
  rejected?: string | undefined;
};

/** Número da ficha no endereço do KuantoKusta (/p/<id>/…). */
function kuantoKustaProductId(url: string): string | null {
  try {
    return new URL(url).pathname.match(/^\/p\/(\d+)/)?.[1] ?? null;
  } catch {
    return null;
  }
}

/**
 * Lista de ofertas por loja: primeiro os dados da página (Next.js), que trazem a data de verificação,
 * mas só a lista cujas ofertas pertencem a esta ficha (productId = número no endereço); senão o Schema.org
 * do produto identificado, com cada oferta validada pelas mesmas regras das lojas.
 */
function kuantoKustaOffers(html: string, ldProduct: Node, pageUrl: string): ComparatorOffer[] {
  const productId = kuantoKustaProductId(pageUrl);
  // Ofertas do Schema.org validadas uma a uma, com o estado declarado no produto.
  const ldOffers: ComparatorOffer[] = asArray(ldProduct["offers"])
    .filter((o): o is Node => !!o && typeof o === "object" && !typesOf(o as Node).includes("AggregateOffer"))
    .map((o) => {
      const seller = o["seller"] && typeof o["seller"] === "object" ? (o["seller"] as Node) : {};
      const store = String(seller["name"] ?? "").trim().slice(0, 120);
      const base = { store, slug: store, productName: "", checkedAt: null };
      const read = readOffer({ "@type": "Product", itemCondition: ldProduct["itemCondition"], offers: o });
      if (!read.ok) return { ...base, price: null, rejected: read.reason };
      if (read.vatFromData === false) {
        return { ...base, price: read.price, rejected: "a loja declara o preço sem IVA (não é PVP)" };
      }
      return { ...base, price: read.price };
    });
  // Exclusões declaradas no Schema.org valem também para a mesma loja nos dados da página.
  const ldRejected = new Map<string, string>();
  for (const o of ldOffers) if (o.rejected && o.store) ldRejected.set(storeLabel(o.store), o.rejected);

  const next = html.match(/<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (next && productId) {
    try {
      let found: Node[] | null = null;
      const isOfferOfThisProduct = (o: unknown) =>
        !!o &&
        typeof o === "object" &&
        "storeName" in (o as Node) &&
        "price" in (o as Node) &&
        String((o as Node)["productId"] ?? "") === productId;
      const walk = (n: unknown, depth: number) => {
        if (found || !n || typeof n !== "object" || depth > 12) return;
        if (Array.isArray(n)) {
          if (n.length && n.every(isOfferOfThisProduct)) {
            found = n as Node[];
            return;
          }
          n.forEach((x) => walk(x, depth + 1));
          return;
        }
        for (const v of Object.values(n as Node)) walk(v, depth + 1);
      };
      walk(JSON.parse(next[1]!), 0);
      if (found) {
        return (found as Node[]).map((o) => {
          const store = String(o["storeName"] ?? "").trim().slice(0, 120);
          return {
            rejected: ldRejected.get(storeLabel(store)),
            store,
            slug: String(o["storeSlug"] ?? store),
            price: parsePrice(o["price"]),
            productName: typeof o["productName"] === "string" ? o["productName"].slice(0, 200) : "",
            checkedAt: typeof o["lastCheckedAt"] === "string" ? o["lastCheckedAt"] : null,
          };
        });
      }
    } catch {
      // dados da página inválidos: usar o Schema.org
    }
  }
  return ldOffers;
}

/**
 * Lê uma ficha de produto do KuantoKusta e devolve uma fonte por loja listada.
 * accepted = ficha com o SKU/MPN ou EAN exatos + loja com preço em euros verificado há menos de 7 dias.
 * Os preços do KuantoKusta são preços de venda ao consumidor em Portugal (com IVA); os portes não contam.
 */
export function evaluateKuantoKustaPage(
  url: string,
  html: string,
  target: ReferenceTarget,
  now = Date.now(),
): SourceVerdict[] {
  const pageUrl = canonicalKuantoKustaUrl(url);
  const base = { url: pageUrl, host: "kuantokusta.pt", via: "kuantokusta" as const };
  const products = jsonLdNodes(html).filter(isProduct);
  const match = products.map((p) => ({ p, by: identifierMatch(p, target) })).find((m) => !!m.by);

  if (!match) {
    const otherIds = products.flatMap((p) => identifiersOf(p).refs).slice(0, 3);
    return [{
      ...base,
      status: "rejected",
      reason: otherIds.length
        ? `KuantoKusta: a ficha descreve outro artigo (${otherIds.join(", ")})`
        : "KuantoKusta: a ficha não identifica o artigo pela referência ou código de barras",
    }];
  }

  const kkName = nameOf(match.p);
  if (products.some((p) => typesOf(p).includes("ProductGroup") && identifierMatch(p, target))) {
    return [{ ...base, status: "rejected", reason: "KuantoKusta: ficha com variantes", product_name: kkName }];
  }
  if (USED_CONDITION.test(String(match.p["itemCondition"] ?? ""))) {
    return [{ ...base, status: "rejected", reason: "KuantoKusta: artigo usado ou recondicionado", product_name: kkName }];
  }
  const ourName = target.productName || "";
  if (USED_NAME.test(kkName)) {
    return [{ ...base, status: "rejected", reason: "KuantoKusta: artigo usado ou recondicionado", product_name: kkName }];
  }
  if (PACK.test(kkName) && !PACK.test(ourName)) {
    return [{ ...base, status: "rejected", reason: "KuantoKusta: pack ou lote de várias unidades", product_name: kkName }];
  }

  const offers = kuantoKustaOffers(html, match.p, pageUrl);
  if (!offers.length) {
    return [{ ...base, status: "rejected", reason: "KuantoKusta: a ficha não lista nenhuma loja com preço", product_name: kkName }];
  }

  const ownLabels = new Set(
    ["vigiatotal", ...(target.ownHosts ?? []).map((h) =>
      storeLabel(storeKey(hostOf(`https://${h.replace(/^https?:\/\//, "")}`)).split(".")[0] ?? ""),
    )]
      .filter(Boolean),
  );
  const matchedLabel = match.by === "sku" ? "SKU/MPN exato" : "código de barras exato";
  const maxAgeMs = KUANTOKUSTA_MAX_AGE_DAYS * 86_400_000;

  return offers.map((o): SourceVerdict => {
    const label = storeLabel(o.slug || o.store);
    const v: SourceVerdict = {
      ...base,
      host: `${o.store || "Loja sem nome"} (via KuantoKusta)`,
      status: "rejected",
      reason: "",
      product_name: o.productName || kkName,
      matched_by: match.by!,
      store_label: label || undefined,
    };
    if (!label) return { ...v, reason: "KuantoKusta: loja sem nome" };
    if (ownLabels.has(label)) return { ...v, reason: "é a nossa própria loja" };
    if (o.rejected) return { ...v, price: o.price ?? undefined, reason: `KuantoKusta: ${o.rejected}` };
    if (o.price == null) return { ...v, reason: "KuantoKusta: loja sem preço legível em euros" };
    if (o.productName && USED_NAME.test(o.productName)) return { ...v, price: o.price, reason: "artigo usado ou recondicionado (nome na loja)" };
    if (o.productName && PACK.test(o.productName) && !PACK.test(ourName)) {
      return { ...v, price: o.price, reason: "pack ou lote de várias unidades (nome na loja)" };
    }
    const checked = o.checkedAt ? Date.parse(o.checkedAt) : NaN;
    if (Number.isFinite(checked) && now - checked > maxAgeMs) {
      return { ...v, price: o.price, reason: `KuantoKusta: preço verificado há mais de ${KUANTOKUSTA_MAX_AGE_DAYS} dias` };
    }
    const when = Number.isFinite(checked) ? `, verificado a ${new Date(checked).toISOString().slice(0, 10)}` : "";
    return {
      ...v,
      status: "accepted",
      price: o.price,
      vat_included: true,
      reason: `${matchedLabel} na ficha do KuantoKusta; preço desta loja listado no comparador${when}; PVP ao consumidor (c/ IVA), portes não incluídos`,
    };
  });
}

// ── Decisão final e preço sugerido ──────────────────────────────────────────

/** Lojas diferentes com preço confirmado necessárias para sugerir um preço. */
export const MIN_CONFIRMED_SOURCES = 2;
/** Regra atual: 1% abaixo do concorrente confirmado mais barato. */
export const UNDERCUT_FACTOR = 0.99;

export interface MarketDecisionInput {
  verdicts: SourceVerdict[];
  costPrice: number | null;
  vatRate: number;
  minMarginPct: number;
  minSources?: number | undefined;
}

export interface MarketDecision {
  status: "confirmed" | "not_confirmed";
  verdicts: SourceVerdict[];
  accepted: SourceVerdict[];
  summary: string;
  market?: { min: number; max: number; avg: number } | undefined;
  suggestion?: {
    gross: number;
    net: number;
    marginPct: number | null;
    marginBlocked: boolean;
    rule: string;
  } | undefined;
}

/** Plataformas onde cada subdomínio é uma loja independente. */
const MULTI_TENANT = /(\.myshopify\.com|\.wixsite\.com|\.square\.site|\.webnode\.[a-z]+|\.wordpress\.com|\.blogspot\.com|\.lojaintegrada\.com\.br|\.shopk\.it)$/i;
const TWO_LEVEL_SUFFIX = /^(com|co|org|net|gov|edu|ac)\.[a-z]{2}$/i;

/**
 * Identidade da loja para contar lojas independentes: pt.loja.com e es.loja.com são a mesma loja;
 * subdomínios de plataformas de lojas (myshopify, wixsite…) são lojas diferentes.
 */
export function storeKey(host: string): string {
  const h = host.toLowerCase().replace(/^www\./, "");
  if (MULTI_TENANT.test(h)) return h;
  const labels = h.split(".");
  if (labels.length <= 2) return h;
  const lastTwo = labels.slice(-2).join(".");
  return TWO_LEVEL_SUFFIX.test(lastTwo) ? labels.slice(-3).join(".") : lastTwo;
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function decideMarketPrice(input: MarketDecisionInput): MarketDecision {
  const minSources = input.minSources ?? MIN_CONFIRMED_SOURCES;
  const verdicts = input.verdicts.map((v) => ({ ...v }));
  const reject = (v: SourceVerdict, reason: string) => {
    v.status = "rejected";
    v.reason = reason;
  };

  // Um preço por loja; outra página da mesma loja com preço diferente torna a loja ambígua.
  // Uma loja vista no comparador e também no próprio site conta uma vez: vale o preço lido no site da loja.
  const directByLabel = new Map<string, string>();
  for (const v of verdicts) {
    if (v.status !== "accepted" || v.store_label) continue;
    const key = storeKey(v.host);
    directByLabel.set(storeLabel(key.split(".")[0] ?? ""), key);
  }
  const keyOf = (v: SourceVerdict) =>
    v.store_label ? (directByLabel.get(v.store_label) ?? `comparador:${v.store_label}`) : storeKey(v.host);

  const byHost = new Map<string, SourceVerdict[]>();
  for (const v of verdicts) {
    if (v.status !== "accepted") continue;
    const key = keyOf(v);
    byHost.set(key, [...(byHost.get(key) ?? []), v]);
  }
  for (const [key, all] of byHost.entries()) {
    let list = all;
    if (list.some((v) => !v.store_label) && list.some((v) => v.store_label)) {
      list.filter((v) => v.store_label).forEach((v) => reject(v, `a mesma loja já foi validada no próprio site (${key})`));
      list = list.filter((v) => !v.store_label);
    }
    if (list.length < 2) continue;
    const distinct = new Set(list.map((v) => v.price));
    list.slice(1).forEach((v) => reject(v, distinct.size > 1 ? "loja com preços diferentes em páginas diferentes" : "outra página da mesma loja"));
    if (distinct.size > 1) reject(list[0]!, "loja com preços diferentes em páginas diferentes");
  }

  // Coerência com o custo (protege contra artigos errados que passem os filtros).
  if (input.costPrice) {
    const costGross = input.costPrice * (1 + input.vatRate / 100);
    for (const v of verdicts) {
      if (v.status !== "accepted" || v.price == null) continue;
      if (v.price < input.costPrice * 0.5) reject(v, "preço muito abaixo do nosso custo — provável artigo diferente");
      else if (v.price > costGross * 10) reject(v, "preço mais de 10× acima do custo — provável artigo diferente");
    }
  }

  // Anti-outliers só com 3 ou mais lojas confirmadas.
  let accepted = verdicts.filter((v) => v.status === "accepted" && v.price != null);
  if (accepted.length >= 3) {
    const med = median(accepted.map((v) => v.price!));
    for (const v of accepted) {
      if (v.price! < med * 0.5 || v.price! > med * 2) reject(v, "preço muito diferente das outras lojas confirmadas");
    }
    accepted = verdicts.filter((v) => v.status === "accepted" && v.price != null);
  }
  accepted.sort((a, b) => a.price! - b.price!);

  if (accepted.length < minSources) {
    const unverified = verdicts.filter((v) => v.status === "unverified").length;
    const summary =
      `Preço não confirmado: ${accepted.length} loja${accepted.length === 1 ? "" : "s"} com preço confirmado ` +
      `(são precisas ${minSources}).` +
      (unverified ? ` ${unverified} resultado${unverified === 1 ? "" : "s"} sem IVA confirmado ficaram por validar.` : "") +
      " Nenhum preço foi sugerido.";
    return { status: "not_confirmed", verdicts, accepted, summary };
  }

  const prices = accepted.map((v) => v.price!);
  const min = prices[0];
  const max = prices[prices.length - 1];
  const avg = round2(prices.reduce((a, b) => a + b, 0) / prices.length);

  const toNet = (gross: number) => round2(gross / (1 + input.vatRate / 100));
  const toGross = (net: number) => round2(net * (1 + input.vatRate / 100));
  const undercutGross = round2(min! * UNDERCUT_FACTOR);
  const undercutNet = toNet(undercutGross);
  const floorNet = input.costPrice ? Math.ceil((input.costPrice / (1 - input.minMarginPct / 100)) * 100) / 100 : null;
  const marginBlocked = !!(floorNet && undercutNet < floorNet);
  const net = marginBlocked ? floorNet! : undercutNet;
  const gross = marginBlocked ? toGross(floorNet!) : undercutGross;
  const marginPct = input.costPrice ? Math.round(((net - input.costPrice) / net) * 1000) / 10 : null;

  const summary =
    `${accepted.length} lojas com preço confirmado (PVP c/ IVA): mín. ${min!.toFixed(2)} €, máx. ${max!.toFixed(2)} €.` +
    (marginBlocked
      ? ` Ficar 1% abaixo da mais barata violaria a margem mínima de ${input.minMarginPct}%; a sugestão foi travada em ${gross.toFixed(2)} € c/ IVA.`
      : ` Sugestão: 1% abaixo da mais barata = ${gross.toFixed(2)} € c/ IVA.`);

  return {
    status: "confirmed",
    verdicts,
    accepted,
    summary,
    market: { min: min!, max: max!, avg },
    suggestion: {
      gross,
      net,
      marginPct,
      marginBlocked,
      rule: marginBlocked ? `margem mínima de ${input.minMarginPct}%` : "1% abaixo da loja confirmada mais barata",
    },
  };
}
