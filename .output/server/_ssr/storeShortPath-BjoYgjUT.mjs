//#region node_modules/.nitro/vite/services/ssr/assets/storeShortPath-BjoYgjUT.js
var SECTIONS = /* @__PURE__ */ new Set([
	"cancel",
	"catalog",
	"categoria",
	"checkout",
	"cookies",
	"downloads",
	"empresas",
	"gift-cards",
	"loyalty",
	"order",
	"orders",
	"privacy",
	"product",
	"recover",
	"referrals",
	"seller",
	"success",
	"terms",
	"wishlist"
]);
/** /categoria/x → /store/ajax/categoria/x. O que não é página da loja fica como está. */
function toInternalStorePath(pathname, slug) {
	const base = `/store/${encodeURIComponent(slug)}`;
	if (pathname === "" || pathname === "/") return base;
	return SECTIONS.has(pathname.split("/")[1] ?? "") ? `${base}${pathname}` : pathname;
}
/** /store/ajax/categoria/x → /categoria/x. Outras lojas e outras páginas ficam como estão. */
function toShortStorePath(pathname, slug) {
	const base = `/store/${encodeURIComponent(slug)}`;
	if (pathname === base || pathname === `${base}/`) return "/";
	if (!pathname.startsWith(`${base}/`)) return pathname;
	const rest = pathname.slice(base.length);
	return SECTIONS.has(rest.split("/")[1] ?? "") ? rest : pathname;
}
/** O Worker do domínio da loja põe aqui o slug quando serve endereços curtos. */
var STORE_ROOT_META = "meta[name=\"store-root\"]";
var cached;
/** Slug da loja servida na raiz deste domínio; null = endereços /store/<loja>/… como sempre. */
function shortStoreSlug() {
	if (typeof document === "undefined") return null;
	if (cached === void 0) cached = document.querySelector(STORE_ROOT_META)?.getAttribute("content")?.trim() || null;
	return cached;
}
/** Caminho interno (/store/<loja>/…) da página aberta, seja qual for o endereço visível. */
function currentStorePathname() {
	const slug = shortStoreSlug();
	const { pathname } = window.location;
	return slug ? toInternalStorePath(pathname, slug) : pathname;
}
/** Tradução entre o endereço visível e a rota, para o router; undefined = sem endereços curtos. */
function shortStoreRewrite() {
	const slug = shortStoreSlug();
	if (!slug) return void 0;
	return {
		input: ({ url }) => {
			url.pathname = toInternalStorePath(url.pathname, slug);
			return url;
		},
		output: ({ url }) => {
			url.pathname = toShortStorePath(url.pathname, slug);
			return url;
		}
	};
}
//#endregion
export { shortStoreRewrite as n, currentStorePathname as t };
