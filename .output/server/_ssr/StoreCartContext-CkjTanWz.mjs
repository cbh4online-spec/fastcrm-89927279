import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { n as safeStorageGet, t as safeRandomId } from "./safeBrowser-BSTr5WP2.mjs";
import { t as currentStorePathname } from "./storeShortPath-BjoYgjUT.mjs";
import { t as captureException } from "../_libs/sentry__core.mjs";
import { c as trackMetaPixel, i as readStoreConsent, l as trackStoreMetaEvent, n as isStoreLocation, o as storeAnalyticsAllowed, t as PLATFORM_META_PIXEL_ID } from "./storeMetaPixel-BjQgwY2F.mjs";
import { r as moneyToNumber, t as calcSubtotal } from "./money-BImnChti.mjs";
import { t as Tv } from "../_libs/posthog-js.mjs";
import { i as useStore, n as persist, r as create, t as createJSONStorage } from "../_libs/zustand.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/StoreCartContext-CkjTanWz.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Safe event tracking — no-op when PostHog is not initialised or opted out.
*/
function trackEvent(event, properties) {
	try {
		Tv.capture?.(event, properties);
	} catch {}
}
/**
* Store Tracking Event Helper
* 
* Fires events to `store_tracking_events` table, respecting GDPR consent.
* Can be called from any store component or hook.
*/
var SESSION_KEY$1 = "store_view_session_id";
function getSessionId() {
	return localStorage.getItem(SESSION_KEY$1);
}
/**
* Track a store interaction event.
* Only fires after the visitor accepts analytics in the store cookie notice.
*/
function trackStoreEvent(workspaceId, eventType, eventData = {}) {
	if (!storeAnalyticsAllowed()) return;
	const sessionId = getSessionId();
	if (!sessionId || !workspaceId) return;
	const BLOCKED = /* @__PURE__ */ new Set([
		"email",
		"phone",
		"name",
		"address",
		"password",
		"token",
		"secret"
	]);
	const clean = {};
	for (const [k, v] of Object.entries(eventData)) if (!BLOCKED.has(k.toLowerCase()) && (typeof v === "string" || typeof v === "number" || typeof v === "boolean" || v === null)) clean[k] = v;
	supabase.from("store_tracking_events").insert({
		workspace_id: workspaceId,
		session_id: sessionId,
		event_type: eventType,
		event_data: clean,
		page_url: currentStorePathname()
	}).then(({ error }) => {
		if (error) console.warn("[ECOMMERCE] TRACK_EVENT_FAILED", error.message);
	});
}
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
var inStore = () => isStoreLocation(window.location.hostname, window.location.pathname);
function pushGA4(eventName, params) {
	if (typeof window === "undefined") return;
	if (inStore()) {
		if (readStoreConsent()?.analytics !== true) return;
		const w = window;
		w.__fcLoadGA?.();
		if (w.__fcGALoaded) w.gtag?.("event", eventName, params);
		return;
	}
	window.dataLayer = window.dataLayer || [];
	window.dataLayer.push({ ecommerce: null });
	window.dataLayer.push({
		event: eventName,
		ecommerce: params
	});
}
/** Eventos que `store-capi-event` aceita. A compra é enviada pelo servidor quando é paga. */
var RELAYED = /* @__PURE__ */ new Set([
	"ViewContent",
	"AddToCart",
	"InitiateCheckout"
]);
function fireMeta(eventName, params, eventId = safeRandomId()) {
	if (typeof window === "undefined") return;
	if (inStore()) trackStoreMetaEvent(eventName, params, eventId, RELAYED.has(eventName));
	else trackMetaPixel(PLATFORM_META_PIXEL_ID, eventName, params, eventId);
}
/** Id do artigo no catálogo da Meta: o mesmo do feed (`storeProductFeed`), SKU ou id do produto. */
var metaContentId = (item) => item.sku?.trim() || item.item_id;
var metaItems = (items, value, currency) => ({
	content_ids: items.map(metaContentId),
	content_type: "product",
	value,
	currency,
	num_items: items.reduce((s, i) => s + i.quantity, 0)
});
/** Add to cart */
function trackAddToCart(item) {
	const currency = item.currency || "EUR";
	const value = item.price * item.quantity;
	pushGA4("add_to_cart", {
		currency,
		value,
		items: [{
			...item,
			currency
		}]
	});
	fireMeta("AddToCart", {
		...metaItems([item], value, currency),
		content_name: item.item_name
	});
}
var norm = (s) => s.toLocaleLowerCase("pt-PT");
/** Identificador da linha do carrinho: o mesmo produto com escolhas diferentes fica em linhas separadas. */
function cartLineId(productId, options) {
	if (!options || options.length === 0) return productId;
	const sig = options.map((o) => `${o.group ?? o.kind}=${norm(o.value)}`).sort().join("|");
	return sig ? `${productId}::${sig}` : productId;
}
/** Identificador estável de uma linha do carrinho (compatível com carrinhos antigos). */
function lineIdOf(item) {
	return item.lineId || cartLineId(item.productId, item.options);
}
/** SKU a enviar à Meta; undefined = usa-se o id do produto. Carrinhos antigos só têm `sku`. */
var catalogSkuOf = (item) => item.catalogSku === void 0 ? item.sku : item.catalogSku || void 0;
var SESSION_KEY = "store_view_session_id";
var SYNC_DEBOUNCE_MS = 2e3;
var syncTimers = /* @__PURE__ */ new Map();
function syncToDb(items, subtotal) {
	const sessionId = safeStorageGet("local", SESSION_KEY);
	if (!sessionId) return;
	const cartData = items.length > 0 ? items.map((i) => ({
		productId: i.productId,
		name: i.name,
		price: i.price,
		quantity: i.quantity,
		sku: i.sku,
		...i.options && i.options.length > 0 ? { options: i.options } : {}
	})) : null;
	supabase.rpc("sync_store_visitor_cart", {
		p_session_id: sessionId,
		p_cart_items: cartData,
		p_cart_subtotal: items.length > 0 ? subtotal : 0
	}).then(({ error }) => {
		if (error) {
			console.warn("[ECOMMERCE] CART_SYNC_FAILED", error.message);
			try {
				captureException(/* @__PURE__ */ new Error(`Cart sync failed: ${error.message}`));
			} catch {}
		}
	});
}
function debouncedSync(wsSlug, items, subtotal) {
	const existing = syncTimers.get(wsSlug);
	if (existing) clearTimeout(existing);
	syncTimers.set(wsSlug, setTimeout(() => {
		syncToDb(items, subtotal);
		syncTimers.delete(wsSlug);
	}, SYNC_DEBOUNCE_MS));
}
function computeDerived(items) {
	return {
		totalItems: items.reduce((s, i) => s + i.quantity, 0),
		subtotal: moneyToNumber(calcSubtotal(items))
	};
}
var storeCache = /* @__PURE__ */ new Map();
function createCartStore(wsSlug) {
	return create()(persist((set, get) => ({
		items: [],
		isOpen: false,
		totalItems: 0,
		subtotal: 0,
		_wsSlug: wsSlug,
		_wsId: void 0,
		addItem: (item, quantity = 1) => {
			set((state) => {
				const options = item.options && item.options.length > 0 ? item.options : void 0;
				const lineId = cartLineId(item.productId, options);
				const newItems = state.items.find((i) => lineIdOf(i) === lineId) ? state.items.map((i) => lineIdOf(i) === lineId ? {
					...i,
					quantity: i.quantity + quantity
				} : i) : [...state.items, {
					...item,
					options,
					lineId,
					quantity
				}];
				const derived = computeDerived(newItems);
				debouncedSync(wsSlug, newItems, derived.subtotal);
				trackEvent("add_to_cart", {
					workspaceSlug: wsSlug,
					productId: item.productId,
					productName: item.name,
					quantity,
					currency: item.currency
				});
				const wsId = state._wsId;
				if (wsId) trackStoreEvent(wsId, "add_to_cart", {
					productId: item.productId,
					quantity,
					price: item.price,
					currency: item.currency
				});
				trackAddToCart({
					item_id: item.productId,
					item_name: item.name,
					price: item.price,
					quantity,
					currency: item.currency,
					sku: catalogSkuOf(item)
				});
				return {
					items: newItems,
					isOpen: true,
					...derived
				};
			});
		},
		removeItem: (id) => {
			set((state) => {
				const removed = state.items.find((i) => lineIdOf(i) === id);
				const productId = removed?.productId ?? id;
				const newItems = state.items.filter((i) => lineIdOf(i) !== id);
				const derived = computeDerived(newItems);
				debouncedSync(wsSlug, newItems, derived.subtotal);
				if (removed) {
					trackEvent("remove_from_cart", {
						workspaceSlug: wsSlug,
						productId,
						productName: removed.name
					});
					const wsId = state._wsId;
					if (wsId) trackStoreEvent(wsId, "remove_from_cart", {
						productId,
						price: removed.price,
						currency: removed.currency
					});
				}
				return {
					items: newItems,
					...derived
				};
			});
		},
		updateQuantity: (id, quantity) => {
			set((state) => {
				const newItems = quantity <= 0 ? state.items.filter((i) => lineIdOf(i) !== id) : state.items.map((i) => lineIdOf(i) === id ? {
					...i,
					quantity
				} : i);
				const derived = computeDerived(newItems);
				debouncedSync(wsSlug, newItems, derived.subtotal);
				return {
					items: newItems,
					...derived
				};
			});
		},
		clearCart: () => {
			const wsId = get()._wsId;
			debouncedSync(wsSlug, [], 0);
			trackEvent("cart_cleared", { workspaceSlug: wsSlug });
			if (wsId) trackStoreEvent(wsId, "cart_cleared", {});
			set({
				items: [],
				totalItems: 0,
				subtotal: 0
			});
		},
		setIsOpen: (open) => set({ isOpen: open })
	}), {
		name: `store-cart:${wsSlug}`,
		storage: createJSONStorage(() => localStorage),
		partialize: (state) => ({ items: state.items }),
		onRehydrateStorage: () => (state) => {
			if (state) {
				const derived = computeDerived(state.items);
				state.totalItems = derived.totalItems;
				state.subtotal = derived.subtotal;
			}
		}
	}));
}
function getStoreCartStore(wsSlug) {
	if (!storeCache.has(wsSlug)) storeCache.set(wsSlug, createCartStore(wsSlug));
	return storeCache.get(wsSlug);
}
var StoreCartContext = (0, import_react.createContext)(null);
function StoreCartProvider({ children }) {
	const { pathname } = useLocation$1();
	const slug = pathname.match(/^\/store\/([^/]+)/)?.[1] || "_default";
	const store = (0, import_react.useMemo)(() => getStoreCartStore(slug), [slug]);
	const items = useStore(store, (s) => s.items);
	const isOpen = useStore(store, (s) => s.isOpen);
	const totalItems = useStore(store, (s) => s.totalItems);
	const subtotal = useStore(store, (s) => s.subtotal);
	const addItem = useStore(store, (s) => s.addItem);
	const removeItem = useStore(store, (s) => s.removeItem);
	const updateQuantity = useStore(store, (s) => s.updateQuantity);
	const clearCart = useStore(store, (s) => s.clearCart);
	const setIsOpen = useStore(store, (s) => s.setIsOpen);
	const value = (0, import_react.useMemo)(() => ({
		items,
		addItem,
		removeItem,
		updateQuantity,
		clearCart,
		totalItems,
		subtotal,
		isOpen,
		setIsOpen
	}), [
		items,
		addItem,
		removeItem,
		updateQuantity,
		clearCart,
		totalItems,
		subtotal,
		isOpen,
		setIsOpen
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StoreCartContext.Provider, {
		value,
		children
	});
}
//#endregion
export { StoreCartProvider as t };
