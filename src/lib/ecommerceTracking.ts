/**
 * Eventos de comércio: GA4 + Meta Pixel.
 *
 * - view_item / ViewContent
 * - add_to_cart / AddToCart
 * - begin_checkout / InitiateCheckout
 * - purchase / Purchase
 * - search / Search, generate_lead / Lead
 *
 * Nas páginas de uma loja os eventos da Meta vão só para o pixel dessa loja
 * (`storeMetaPixel`, com consentimento); fora delas vão para o pixel do FastCRM.
 */
import { safeRandomId } from "@/lib/browser/safeBrowser";
import { readStoreConsent } from "@/lib/store/storeConsent";
import {
  isStoreLocation,
  trackStoreMetaEvent,
} from "@/lib/store/storeMetaPixel";
import {
  PLATFORM_META_PIXEL_ID,
  trackMetaPixel,
} from "@/lib/tracking/metaPixel";

/* ────────── helpers ────────── */

const inStore = () =>
  isStoreLocation(window.location.hostname, window.location.pathname);

function pushGA4(eventName: string, params: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  if (inStore()) {
    if (readStoreConsent()?.analytics !== true) return;
    // A loja não carrega o Tag Manager do FastCRM: o evento vai direto ao GA4, se foi aceite.
    const w = window as unknown as {
      __fcLoadGA?: () => void;
      __fcGALoaded?: boolean;
      gtag?: (...args: unknown[]) => void;
    };
    w.__fcLoadGA?.(); // só carrega uma vez
    if (w.__fcGALoaded) w.gtag?.("event", eventName, params);
    return;
  }
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ecommerce: null }); // clear previous ecommerce
  window.dataLayer.push({ event: eventName, ecommerce: params });
}

/** Eventos que `store-capi-event` aceita. A compra é enviada pelo servidor quando é paga. */
const RELAYED = new Set(["ViewContent", "AddToCart", "InitiateCheckout"]);

function fireMeta(
  eventName: string,
  params: Record<string, unknown>,
  eventId = safeRandomId(),
) {
  if (typeof window === "undefined") return;
  if (inStore())
    trackStoreMetaEvent(eventName, params, eventId, RELAYED.has(eventName));
  else trackMetaPixel(PLATFORM_META_PIXEL_ID, eventName, params, eventId);
}

/* ────────── Item type ────────── */

export interface EcommerceItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
  currency?: string | undefined;
  item_brand?: string | undefined;
  item_category?: string | undefined;
  item_variant?: string | undefined;
  /** SKU do produto (não o da variante): é o id do artigo no catálogo da Meta. */
  sku?: string | undefined;
  image?: string | undefined;
}

/** Id do artigo no catálogo da Meta: o mesmo do feed (`storeProductFeed`), SKU ou id do produto. */
export const metaContentId = (
  item: Pick<EcommerceItem, "item_id" | "sku">,
): string => item.sku?.trim() || item.item_id;

const metaItems = (
  items: EcommerceItem[],
  value: number,
  currency: string,
) => ({
  content_ids: items.map(metaContentId),
  content_type: "product",
  value,
  currency,
  num_items: items.reduce((s, i) => s + i.quantity, 0),
});

/* ────────── Events ────────── */

/** Product page view */
export function trackViewItem(item: EcommerceItem) {
  const currency = item.currency || "EUR";
  pushGA4("view_item", {
    currency,
    value: item.price,
    items: [{ ...item, currency }],
  });
  fireMeta("ViewContent", {
    content_ids: [metaContentId(item)],
    content_name: item.item_name,
    content_type: "product",
    value: item.price,
    currency,
  });
}

/** Add to cart */
export function trackAddToCart(item: EcommerceItem) {
  const currency = item.currency || "EUR";
  const value = item.price * item.quantity;
  pushGA4("add_to_cart", { currency, value, items: [{ ...item, currency }] });
  fireMeta("AddToCart", {
    ...metaItems([item], value, currency),
    content_name: item.item_name,
  });
}

/** Begin checkout */
export function trackBeginCheckout(
  items: EcommerceItem[],
  value: number,
  currency = "EUR",
) {
  pushGA4("begin_checkout", {
    currency,
    value,
    items: items.map((i) => ({ ...i, currency })),
  });
  fireMeta("InitiateCheckout", metaItems(items, value, currency));
}

/** Purchase completed */
export function trackPurchase(
  transactionId: string,
  items: EcommerceItem[],
  value: number,
  currency = "EUR",
) {
  pushGA4("purchase", {
    transaction_id: transactionId,
    currency,
    value,
    items: items.map((i) => ({ ...i, currency })),
  });
  // Mesmo id que o servidor usa para esta encomenda (purchaseEventId em _shared/storeMetaCapi.ts).
  fireMeta(
    "Purchase",
    metaItems(items, value, currency),
    `purchase_${transactionId}`,
  );
}

let lastSearch = "";

/** Pesquisa feita na loja. Voltar a montar a lista com o mesmo termo não é outra pesquisa. */
export function trackSearch(term: string) {
  const query = term.trim();
  if (query === lastSearch) return;
  lastSearch = query;
  if (!query) return;
  pushGA4("search", { search_term: query });
  fireMeta("Search", { search_string: query });
}

/** Clique para a comunidade no Telegram (só GA4: não é um evento da Meta). */
export function trackCommunityClick(location: string) {
  pushGA4("telegram_community_click", { button_location: location });
}

/** Pedido de orçamento ou de contacto recebido pelo servidor. Nunca leva dados da pessoa. */
export function trackLead(contentName: string) {
  pushGA4("generate_lead", { lead_source: contentName });
  fireMeta("Lead", { content_name: contentName });
}
