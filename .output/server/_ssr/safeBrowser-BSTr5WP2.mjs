//#region node_modules/.nitro/vite/services/ssr/assets/safeBrowser-BSTr5WP2.js
/**
* Utilitários de browser tolerantes a ambientes limitados (iOS antigo, browsers
* embutidos em apps, modo privado, contextos não seguros). Nunca lançam erro:
* as páginas públicas não podem falhar por causa de identificadores ou
* armazenamento local usados apenas para métricas.
*/
function safeRandomId() {
	try {
		const c = typeof globalThis !== "undefined" ? globalThis.crypto : void 0;
		if (c && typeof c.randomUUID === "function") return c.randomUUID();
		if (c && typeof c.getRandomValues === "function") {
			const b = c.getRandomValues(/* @__PURE__ */ new Uint8Array(16));
			b[6] = b[6] & 15 | 64;
			b[8] = b[8] & 63 | 128;
			const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
			return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
		}
	} catch {}
	const r = () => Math.floor(Math.random() * 65536).toString(16).padStart(4, "0");
	return `${r()}${r()}-${r()}-4${r().slice(1)}-${(8 + Math.random() * 4 | 0).toString(16)}${r().slice(1)}-${r()}${r()}${r()}`;
}
function getStorage(kind) {
	try {
		return (kind === "local" ? window.localStorage : window.sessionStorage) ?? null;
	} catch {
		return null;
	}
}
function safeStorageGet(kind, key) {
	try {
		return getStorage(kind)?.getItem(key) ?? null;
	} catch {
		return null;
	}
}
function safeStorageSet(kind, key, value) {
	try {
		getStorage(kind)?.setItem(key, value);
	} catch {}
}
//#endregion
export { safeStorageGet as n, safeStorageSet as r, safeRandomId as t };
