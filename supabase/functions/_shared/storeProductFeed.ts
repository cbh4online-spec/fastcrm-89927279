// Feed de produtos da loja (RSS 2.0 formato Google Merchant), partilhado por
// store-facebook-feed (Meta) e store-product-feed (Google Merchant Center).
//
// Uma só leitura e um só formato: os dois canais recebem os mesmos produtos
// (os que a loja online mostra) e os mesmos campos. Funções puras testadas em
// src/test/store/storeProductFeed.test.ts; sem dependências, corre em Deno e no Node.
import { storeFeedPrice } from "./storeFeedPrice.ts";
import { visibleCategoryIds } from "./storeCategoryVisibility.ts";
import { lineUnitWeightKg, quoteStoreShipping, REFERENCE_POSTAL_CODE_PT, type ShippingMethodConfig } from "./storeShipping.ts";
import { effectiveStoreAvailability, type StoreAvailabilityDefault } from "./storeAvailability.ts";

export const DEFAULT_STORE_DOMAIN = "fastcrm.metodopare.ai";
/** Código postal de referência do Continente para o preço dos portes no feed. */
export const FEED_REFERENCE_POSTAL_CODE = REFERENCE_POSTAL_CODE_PT;

export const PRODUCT_FEED_FIELDS =
  "id, name, short_description, commercial_description, base_price, currency, sku, mpn, brand, gtin, barcode, category, images, primary_image_index, stock_status, stock_quantity, track_stock, product_condition, store_slug, store_category_id, weight, weight_gross, product_type, billing_type, store_availability:metadata->store_availability";

export interface FeedStoreSettings {
  workspace_id: string;
  store_name: string | null;
  store_description?: string | null;
  custom_domain: string | null;
  hide_out_of_stock: boolean | null;
  /** short_addresses: true quando o Worker do domínio próprio tem STORE_SLUG (endereços sem /store/<loja>). */
  product_page_config?: unknown;
}

export interface FeedProduct {
  id: string;
  name: string | null;
  short_description?: string | null;
  commercial_description?: string | null;
  base_price: number | string;
  currency?: string | null;
  sku?: string | null;
  mpn?: string | null;
  brand?: string | null;
  gtin?: string | null;
  barcode?: string | null;
  category?: string | null;
  images?: unknown;
  primary_image_index?: number | null;
  stock_status?: string | null;
  stock_quantity?: number | null;
  track_stock?: boolean | null;
  product_condition?: string | null;
  store_slug?: string | null;
  store_category_id?: string | null;
  weight?: number | null;
  weight_gross?: number | null;
  product_type?: string | null;
  billing_type?: string | null;
  /** metadata->store_availability (estado de disponibilidade da ficha: em stock, entrega rápida, por encomenda). */
  store_availability?: unknown;
}

export const escXml = (s: unknown) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** GTIN-8/12/13/14 com dígito de controlo certo. Códigos internos ou mal copiados ficam de fora. */
export function isValidGtin(raw: string | null | undefined): boolean {
  const s = String(raw ?? "").trim();
  if (!/^\d+$/.test(s) || ![8, 12, 13, 14].includes(s.length)) return false;
  if (/^0+$/.test(s)) return false;
  const digits = s.split("").map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

/** Marca escrita sempre da mesma forma (HIKVISION e Hikvision contam como a mesma). */
export function normalizeBrand(raw: string | null | undefined): string {
  const s = String(raw ?? "").trim().replace(/\s+/g, " ");
  if (!s) return "";
  if (s.length > 3 && s === s.toUpperCase() && /[A-Z]/.test(s)) {
    return s.charAt(0) + s.slice(1).toLowerCase();
  }
  return s;
}

const SECURITY = "Home & Garden > Business & Home Security";
/**
 * Categoria Google (taxonomia oficial, caminho em inglês) a partir da categoria da loja e do nome.
 * A primeira regra que coincidir ganha; sem coincidência fica a categoria geral de segurança.
 */
const GOOGLE_CATEGORY_RULES: Array<[RegExp, string]> = [
  [/\bcabos?\b|conector|cablagem/i, "Electronics > Electronics Accessories > Cables"],
  [/bateria|pilha|powerbank|carregador/i, "Electronics > Electronics Accessories > Power > Batteries"],
  [/fonte[s]? de alimenta|\bups\b|energia|proteç(ão|ões) elétrica/i, "Electronics > Electronics Accessories > Power"],
  [/disco|\bssd\b|memória|memorias|cartões de memória/i, "Electronics > Electronics Accessories > Computer Components > Storage Devices"],
  [/switch|router|\brede\b|fibra|\bsfp\b|pontos? de acesso|wi-fi e extensores|extensores wi-fi/i, "Electronics > Networking"],
  [/fechadura|cilindro|eletroíman|cofre/i, "Hardware > Locks & Keys"],
  [/fumo|incêndio|incendio|calor|monóxido|monoxido|\bgás\b|\bgas\b|inunda/i, "Home & Garden > Flood, Fire & Gas Safety"],
  [/videoporteiro|intercomunicador|interfone|campainha|porteiro|placas de rua|botoneira/i, "Electronics > Communications > Intercoms"],
  [/gravador|\bnvr\b|\bdvr\b|\bxvr\b|monitor/i, `${SECURITY} > Security Monitors & Recorders`],
  [/câmara|camara|câmera|camera|bullet|dome|turret|ptz|videovigil/i, "Cameras & Optics > Cameras > Surveillance Cameras"],
  [/detetor|detector|sensor|movimento|contactos? de porta|abertura|magnético|magnetico|\bpir\b|barreira|perimetral/i, `${SECURITY} > Security System Sensors`],
  [/alarme|central de alarme|centrais de alarme|sirene|teclados e comandos|keypad|keyfob|intrusão/i, `${SECURITY} > Home Alarm Systems`],
];

/**
 * A categoria da loja manda: só quando o produto não tem categoria se olha para o nome,
 * porque nomes de acessórios citam muitas vezes o equipamento a que se destinam.
 * Sem regra que coincida: null (o feed omite o campo), para não classificar mal lojas de
 * outros ramos; ver defaultGoogleCategoryForStore para a categoria geral de lojas de segurança.
 */
export function googleProductCategory(category: string | null | undefined, name: string | null | undefined): string | null {
  const text = String(category ?? "").trim() || String(name ?? "").trim();
  for (const [re, path] of GOOGLE_CATEGORY_RULES) if (re.test(text)) return path;
  return null;
}

/**
 * Categoria geral para os produtos sem regra: só numa loja em que a maioria dos produtos
 * caiu numa regra de segurança/eletrónica (ex.: suportes, racks e software de uma loja de
 * videovigilância). Nas outras lojas fica sem categoria.
 */
export function defaultGoogleCategoryForStore(products: Array<Pick<FeedProduct, "category" | "name">>): string | null {
  if (products.length === 0) return null;
  const matched = products.filter((p) => googleProductCategory(p.category, p.name) !== null).length;
  return matched / products.length >= 0.5 ? SECURITY : null;
}

export function isOutOfStock(p: FeedProduct): boolean {
  return p.stock_status === "out_of_stock" || (!!p.track_stock && Number(p.stock_quantity ?? 0) <= 0 && p.stock_status !== "available");
}

/**
 * Portes para Portugal Continental calculados pelo mesmo motor do checkout (quoteStoreShipping):
 * uma unidade do produto, código postal de referência do Continente e o preço do produto como
 * subtotal. Assim aplicam-se as mesmas regras de métodos por categoria/tipo, zonas, escalões de
 * peso e portes grátis. Fica a opção de transporte mais barata; sem opção (peso em falta, sem
 * tarifa, produto não enviado): null, e o Merchant Center usa as definições da conta.
 */
export function feedShippingPt(
  methods: ShippingMethodConfig[],
  product: Pick<FeedProduct, "id" | "name" | "weight" | "weight_gross" | "product_type" | "billing_type" | "store_category_id" | "store_availability">,
  grossPrice: number,
  storeAvailabilityDefault: StoreAvailabilityDefault = null,
): { price: number; service: string } | null {
  const requiresShipping = !["recurring", "subscription"].includes(String(product.billing_type || "").toLowerCase());
  const quote = quoteStoreShipping({
    methods,
    lines: [
      {
        productId: product.id,
        name: String(product.name || ""),
        quantity: 1,
        weightGrossKg: product.weight_gross ?? null,
        weightKg: product.weight ?? null,
        requiresShipping,
        // Mesmo estado que a página e o checkout: o da ficha, senão o predefinido da loja.
        availabilityMode: effectiveStoreAvailability({ store_availability: product.store_availability ?? null }, storeAvailabilityDefault)?.mode ?? null,
        productType: product.product_type ?? null,
        categoryId: product.store_category_id ?? null,
      },
    ],
    country: "PT",
    postalCode: FEED_REFERENCE_POSTAL_CODE,
    subtotalForFreeShipping: grossPrice,
  });
  const transport = quote.options.filter((o) => o.serviceType === "transport");
  if (transport.length === 0) return null;
  const best = transport.reduce((a, b) => (b.price < a.price ? b : a));
  return { price: best.price, service: best.name };
}

export function feedWeightKg(p: Pick<FeedProduct, "weight" | "weight_gross">): number | null {
  return lineUnitWeightKg({ weightGrossKg: p.weight_gross ?? null, weightKg: p.weight ?? null });
}

export interface FeedCategoryRow {
  id: string;
  workspace_id: string;
  parent_id: string | null;
  store_visible: boolean | null;
  is_active?: boolean | null;
}

export function buildProductFeedXml(params: {
  slug: string;
  settings: FeedStoreSettings;
  products: FeedProduct[];
  categories: FeedCategoryRow[];
  shippingMethods: ShippingMethodConfig[];
  storeAvailabilityDefault?: StoreAvailabilityDefault;
  channelDescription?: string;
}): { xml: string; itemCount: number } {
  const { slug, settings, products, categories, shippingMethods } = params;
  const domain = (settings.custom_domain || DEFAULT_STORE_DOMAIN).replace(/^https?:\/\//i, "").replace(/\/+$/, "").toLowerCase();
  // O mesmo endereço que a loja, o canonical e o sitemap usam, para o Google e o Meta não passarem por um 301.
  const config = settings.product_page_config;
  const isShort =
    !!settings.custom_domain && !!config && typeof config === "object" && (config as Record<string, unknown>)["short_addresses"] === true;
  const storeUrl = isShort ? `https://${domain}` : `https://${domain}/store/${slug}`;

  // Categoria oculta da loja online (ou por baixo de uma oculta) não vai para o feed como product_type
  const visibleCats = visibleCategoryIds(categories, settings.workspace_id);
  const categoryFor = (p: FeedProduct): string | null =>
    !p.category ? null : !p.store_category_id || visibleCats.has(p.store_category_id) ? p.category : null;

  // Loja que esconde produtos sem stock: também ficam fora do feed.
  const listed = settings.hide_out_of_stock ? products.filter((p) => !isOutOfStock(p)) : products;
  const defaultGoogleCategory = defaultGoogleCategoryForStore(listed);

  // O Meta e o Google exigem ids únicos: um SKU repetido em vários produtos passa a usar o id interno.
  const skuCount = new Map<string, number>();
  for (const p of listed) if (p.sku) skuCount.set(p.sku, (skuCount.get(p.sku) ?? 0) + 1);
  const feedId = (p: FeedProduct) => (p.sku && skuCount.get(p.sku) === 1 ? p.sku : p.id);

  const items = listed.map((p) => {
    const imgs: string[] = Array.isArray(p.images) ? (p.images as unknown[]).filter((u): u is string => typeof u === "string" && !!u) : [];
    const main = imgs[p.primary_image_index ?? 0] || imgs[0] || "";
    const extra = imgs.filter((u) => u !== main).slice(0, 10);
    // Igual à página pública e ao checkout B2C; nunca soma IVA duas vezes.
    const price = storeFeedPrice(Number(p.base_price));
    const out = isOutOfStock(p);
    const condition = p.product_condition === "used" ? "used" : p.product_condition === "refurbished" ? "refurbished" : "new";
    const desc = String(p.short_description || p.commercial_description || p.name || "").replace(/<[^>]*>/g, "").slice(0, 5000);
    const gtinRaw = String(p.gtin || p.barcode || "").trim();
    const gtin = isValidGtin(gtinRaw) ? gtinRaw : "";
    // Sem marca na ficha fica sem marca: o nome da loja não é o fabricante.
    const brand = normalizeBrand(p.brand);
    const mpn = String(p.mpn || p.sku || "").trim();
    const identifierExists = !!gtin || (!!brand && !!mpn);
    const category = categoryFor(p);
    const weight = feedWeightKg(p);
    const shipping = feedShippingPt(shippingMethods, p, Number(price), params.storeAvailabilityDefault ?? null);
    const googleCategory = googleProductCategory(p.category, p.name) ?? defaultGoogleCategory;
    return [
      "    <item>",
      `      <g:id>${escXml(feedId(p))}</g:id>`,
      `      <g:title>${escXml(String(p.name || "").slice(0, 150))}</g:title>`,
      `      <g:description>${escXml(desc)}</g:description>`,
      `      <g:link>${escXml(`${storeUrl}/product/${p.store_slug || p.id}`)}</g:link>`,
      `      <g:image_link>${escXml(main)}</g:image_link>`,
      ...extra.map((u) => `      <g:additional_image_link>${escXml(u)}</g:additional_image_link>`),
      `      <g:price>${price} ${escXml(p.currency || "EUR")}</g:price>`,
      `      <g:availability>${out ? "out of stock" : "in stock"}</g:availability>`,
      `      <g:condition>${condition}</g:condition>`,
      brand ? `      <g:brand>${escXml(brand)}</g:brand>` : "",
      mpn ? `      <g:mpn>${escXml(mpn)}</g:mpn>` : "",
      gtin ? `      <g:gtin>${escXml(gtin)}</g:gtin>` : "",
      identifierExists ? "" : "      <g:identifier_exists>no</g:identifier_exists>",
      googleCategory ? `      <g:google_product_category>${escXml(googleCategory)}</g:google_product_category>` : "",
      category ? `      <g:product_type>${escXml(category)}</g:product_type>` : "",
      weight !== null ? `      <g:shipping_weight>${weight} kg</g:shipping_weight>` : "",
      shipping
        ? `      <g:shipping><g:country>PT</g:country><g:service>${escXml(shipping.service)}</g:service><g:price>${shipping.price.toFixed(2)} EUR</g:price></g:shipping>`
        : "",
      "    </item>",
    ].filter(Boolean).join("\n");
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escXml(settings.store_name || "Loja")}</title>
    <link>${escXml(storeUrl)}</link>
    <description>${escXml(params.channelDescription || settings.store_description || "Catálogo de produtos")}</description>
${items.join("\n")}
  </channel>
</rss>`;
  return { xml, itemCount: items.length };
}
