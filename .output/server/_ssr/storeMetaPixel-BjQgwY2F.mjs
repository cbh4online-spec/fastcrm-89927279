import "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { n as safeStorageGet, t as safeRandomId } from "./safeBrowser-BSTr5WP2.mjs";
import { t as currentStorePathname } from "./storeShortPath-BjoYgjUT.mjs";
require_react();
/**
* Regras de anfitrião (hostname) da loja pública.
*
* Uma loja pode ter domínio próprio (`store_settings.custom_domain`). Quando o
* visitante abre a raiz desse domínio, deve ver a loja e não a página de
* apresentação do FastCRM.
*/
var PLATFORM_HOSTS = /* @__PURE__ */ new Set([
	"fastcrm.metodopare.ai",
	"localhost",
	"127.0.0.1"
]);
/** Normaliza um domínio ou hostname: minúsculas, sem protocolo, barra final, porta nem "www.". */
function normalizeStoreHost(value) {
	if (!value) return "";
	return value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/:\d+$/, "").replace(/^www\./, "");
}
/** Anfitriões da própria plataforma (domínio principal, pré-visualizações do Lovable, local). */
function isPlatformHost(hostname) {
	const host = normalizeStoreHost(hostname);
	if (!host) return true;
	if (PLATFORM_HOSTS.has(host)) return true;
	return host.includes("id-preview") || host.endsWith("lovableproject.com") || host.endsWith("lovable.app") || host.endsWith(".supabase.co");
}
var CONSENT_KEY = "store_cookie_consent";
var CONSENT_EVENT = "store-cookie-consent-change";
/**
* Cada loja guarda a sua resposta: no domínio do FastCRM há várias lojas e aceitar numa não vale
* para outra. Fora de /store/* é a resposta do site do FastCRM. O script do GA4 em `__root.tsx`
* lê a mesma chave.
*/
function storeConsentKey(pathname = currentStorePathname()) {
	const slug = /^\/store\/([^/]+)/.exec(pathname)?.[1];
	return slug ? `${CONSENT_KEY}:${slug}` : CONSENT_KEY;
}
/** null = o visitante ainda não respondeu. */
function readStoreConsent() {
	try {
		const parsed = JSON.parse(safeStorageGet("local", storeConsentKey()) ?? "null");
		return parsed && typeof parsed === "object" ? parsed : null;
	} catch {
		return null;
	}
}
function onStoreConsentChange(listener) {
	const handler = (e) => listener(e.detail);
	const fromOtherTab = (e) => {
		if (e.key !== null && e.key !== storeConsentKey()) return;
		listener(readStoreConsent() ?? {
			value: "rejected",
			analytics: false,
			marketing: false
		});
	};
	window.addEventListener(CONSENT_EVENT, handler);
	window.addEventListener("storage", fromOtherTab);
	return () => {
		window.removeEventListener(CONSENT_EVENT, handler);
		window.removeEventListener("storage", fromOtherTab);
	};
}
/** As estatísticas da loja só arrancam depois de aceites; recusar ou não responder = não medir. */
function storeAnalyticsAllowed() {
	return readStoreConsent()?.analytics === true;
}
var initialised = /* @__PURE__ */ new Set();
var revoked = false;
function ensureFbq() {
	if (window.fbq) return window.fbq;
	const n = function(...args) {
		if (n.callMethod) n.callMethod(...args);
		else n.queue.push(args);
	};
	n.push = n;
	n.loaded = true;
	n.version = "2.0";
	n.queue = [];
	n.disablePushState = true;
	window.fbq = n;
	if (!window._fbq) window._fbq = n;
	const script = document.createElement("script");
	script.async = true;
	script.src = "https://connect.facebook.net/en_US/fbevents.js";
	document.head.appendChild(script);
	return n;
}
/** Chamar só com consentimento de marketing. */
function initMetaPixel(pixelId) {
	const fbq = ensureFbq();
	if (revoked) {
		revoked = false;
		fbq("consent", "grant");
	}
	if (initialised.has(pixelId)) return;
	initialised.add(pixelId);
	fbq("set", "autoConfig", false, pixelId);
	fbq("init", pixelId);
}
/** O consentimento foi retirado: apaga o que o script ainda não enviou e suspende o pixel. */
function revokeMetaPixel() {
	const fbq = window.fbq;
	if (!initialised.size || typeof fbq !== "function") return;
	if (Array.isArray(fbq.queue)) fbq.queue = fbq.queue.filter(([command]) => command !== "trackSingle");
	if (revoked) return;
	revoked = true;
	fbq("consent", "revoke");
}
/** Não faz nada enquanto este pixel não tiver sido iniciado. */
function trackMetaPixel(pixelId, eventName, params = {}, eventId) {
	if (!initialised.has(pixelId) || typeof window.fbq !== "function") return;
	window.fbq("trackSingle", pixelId, eventName, params, ...eventId ? [{ eventID: eventId }] : []);
}
/** Pixel do site do FastCRM (nunca o das lojas dos clientes). */
var PLATFORM_META_PIXEL_ID = "1751152942391229";
/**
* Pixel da Meta de cada loja (`store_settings.facebook_pixel_id`). Só mede com consentimento de
* marketing dado no aviso de cookies da loja; nunca usa o pixel do FastCRM nem o de outra loja.
*/
/** undefined = definições da loja por carregar; null = loja sem pixel. */
var target;
var pending = [];
var lastPageView = "";
/** Página de uma loja: /store/* ou o domínio próprio de uma loja. */
function isStoreLocation(hostname, pathname) {
	return pathname === "/store" || pathname.startsWith("/store/") || !isPlatformHost(hostname);
}
function setStoreMetaTarget(next) {
	target = next;
	if (!isStoreLocation(window.location.hostname, window.location.pathname)) lastPageView = "";
	if (next === null) pending = [];
	flush();
}
var isActive = () => !!target && readStoreConsent()?.marketing === true;
function flush() {
	if (readStoreConsent()?.marketing === false) {
		pending = [];
		revokeMetaPixel();
	}
	if (!isActive()) return;
	initMetaPixel(target.pixelId);
	const events = pending;
	pending = [];
	for (const event of events) if (event.path === window.location.pathname) event.send();
}
/** Volta a tentar quando o visitante responde ao aviso de cookies. */
var watchStoreMetaConsent = () => onStoreConsentChange(flush);
function whenAllowed(send) {
	if (isActive()) {
		flush();
		send();
		return;
	}
	if (target === null || readStoreConsent()?.marketing === false) return;
	pending = [...pending, {
		path: window.location.pathname,
		send
	}].slice(-20);
}
function cookie(name) {
	return document.cookie.split("; ").find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);
}
/** Repete o evento no servidor com o mesmo id; a Meta conta-o uma só vez. */
function relayToServer(eventName, params, eventId) {
	const projectId = {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": true,
		"TSS_DEV_SERVER": "false",
		"TSS_DEV_SSR_STYLES_BASEPATH": "/",
		"TSS_DEV_SSR_STYLES_ENABLED": "true",
		"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
		"TSS_INLINE_CSS_ENABLED": "false",
		"TSS_ROUTER_BASEPATH": "",
		"TSS_SERVER_FN_BASE": "/_serverFn/",
		"VITE_SUPABASE_PROJECT_ID": "eumnfkccyvlyoyjchiwe",
		"VITE_SUPABASE_PUBLISHABLE_KEY": "sb_publishable_UEsMJCZWZOQmDbX-wNP85g_5_RWWkou",
		"VITE_SUPABASE_URL": "https://eumnfkccyvlyoyjchiwe.supabase.co"
	}["VITE_SUPABASE_PROJECT_ID"];
	if (!projectId || !target) return;
	fetch(`https://${projectId}.supabase.co/functions/v1/store-capi-event`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			workspace_id: target.workspaceId,
			marketing_consent: true,
			event_name: eventName,
			event_id: eventId,
			event_source_url: window.location.origin + window.location.pathname,
			fbp: cookie("_fbp"),
			fbc: cookie("_fbc"),
			custom_data: params
		}),
		keepalive: true
	}).catch(() => void 0);
}
/** Páginas pessoais (encomenda, descarregamentos, carrinho recuperado): o endereço não sai da loja. */
var PRIVATE_PATH = /^\/store\/[^/]+\/(order|orders|downloads|recover)(\/|$)/;
function trackStorePageView() {
	const { pathname } = window.location;
	if (pathname === lastPageView) return;
	lastPageView = pathname;
	if (PRIVATE_PATH.test(pathname)) return;
	whenAllowed(() => trackMetaPixel(target.pixelId, "PageView", {}, safeRandomId()));
}
function trackStoreMetaEvent(eventName, params, eventId, relay) {
	whenAllowed(() => {
		trackMetaPixel(target.pixelId, eventName, params, eventId);
		if (relay) relayToServer(eventName, params, eventId);
	});
}
//#endregion
export { setStoreMetaTarget as a, trackMetaPixel as c, watchStoreMetaConsent as d, readStoreConsent as i, trackStoreMetaEvent as l, isStoreLocation as n, storeAnalyticsAllowed as o, onStoreConsentChange as r, storeConsentKey as s, PLATFORM_META_PIXEL_ID as t, trackStorePageView as u };
