import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as ArrowRight } from "../_libs/lucide-react4.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react32.mjs";
import { n as CardContent, t as Card } from "./card-Duu4acoD.mjs";
import { t as normalizeSearchTerm } from "./normalize-ChuSwtJx.mjs";
import { r as useTracking, t as Breadcrumbs } from "./Breadcrumbs-DHgG8JxV.mjs";
import { i as useSEOEntitiesList } from "./useSEOEntity-CubdeNUa.mjs";
import { n as SEOPublicLayout, t as SEOHead } from "./SEOPublicLayout-COJOwsyU.mjs";
import { t as PageSkeleton } from "./PageSkeleton-BM11K8aP.mjs";
import { t as CTASection } from "./CTASection-Cssevky_.mjs";
import { n as Pagination, t as EntityFilters } from "./Pagination-DMjopMtf.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/glossary-D2kUZDQJ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Returns the correct public base URL for the project.
* Preview/dev domains fall back to the custom domain; all others use origin.
*/
function getPublicBaseUrl() {
	const hostname = window.location.hostname.toLowerCase();
	if (hostname.includes("id-preview") || hostname.includes("lovableproject.com") || hostname.includes("lovable.app")) return "https://fastcrm.metodopare.ai";
	return window.location.origin;
}
var ITEMS_PER_PAGE = 24;
var SEARCH_LIMIT = 1e3;
function groupByLetter(entities) {
	return entities.reduce((acc, entity) => {
		const letter = entity.title.charAt(0).toUpperCase();
		if (!acc[letter]) acc[letter] = [];
		acc[letter].push(entity);
		return acc;
	}, {});
}
function GlossaryListPage() {
	const [page, setPage] = (0, import_react.useState)(1);
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const { trackPageView } = useTracking();
	const isSearching = searchQuery.length > 0;
	const { data, isLoading } = useSEOEntitiesList("glossary", {
		limit: isSearching ? SEARCH_LIMIT : ITEMS_PER_PAGE,
		offset: isSearching ? 0 : (page - 1) * ITEMS_PER_PAGE
	});
	(0, import_react.useEffect)(() => {
		trackPageView({
			page_type: "glossary",
			intent: "informational"
		});
	}, []);
	(0, import_react.useEffect)(() => {
		if (isSearching) setPage(1);
	}, [searchQuery]);
	const totalPages = isSearching ? 1 : data?.total ? Math.ceil(data.total / ITEMS_PER_PAGE) : 1;
	const filteredEntities = data?.entities?.filter((entity) => entity.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(searchQuery)) || entity.tldr?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(searchQuery)) || entity.meta_description?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(searchQuery))) || [];
	const groupedEntities = groupByLetter(filteredEntities);
	const letters = Object.keys(groupedEntities).sort();
	if (isLoading && !data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOPublicLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageSkeleton, { variant: "list" }) });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SEOPublicLayout, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHead, {
		title: "Glossário de CRM - Termos e Definições",
		description: "Descubra o significado de termos de CRM, vendas e marketing. Guia completo de A a Z com explicações claras e exemplos práticos.",
		canonicalUrl: `${getPublicBaseUrl()}/glossary`
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "container py-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Breadcrumbs, { items: [{
				name: "Início",
				url: "/"
			}, {
				name: "Glossário",
				url: "/glossary"
			}] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-8",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-3xl font-bold mb-2",
					children: "Glossário de CRM"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted-foreground text-lg",
					children: "Termos e definições essenciais para dominar CRM, vendas e marketing."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EntityFilters, {
				onSearch: setSearchQuery,
				showIntentFilter: false,
				placeholder: "Pesquisar termos..."
			}),
			isLoading && data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-center gap-2 py-4 text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm",
					children: "A carregar..."
				})]
			}),
			letters.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap gap-2 mb-8",
				children: letters.map((letter) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					href: `#letter-${letter}`,
					className: "w-8 h-8 rounded-xs bg-muted hover:bg-primary hover:text-primary-foreground flex items-center justify-center text-sm font-medium transition-colors",
					children: letter
				}, letter))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-8",
				children: letters.map((letter) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					id: `letter-${letter}`,
					className: "scroll-mt-24",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-2xl font-bold mb-4 border-b pb-2",
						children: letter
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid gap-3 md:grid-cols-2 lg:grid-cols-3",
						children: groupedEntities[letter].map((entity) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							className: "group hover:shadow-xs transition-shadow",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
								className: "p-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
									to: `/glossary/${entity.slug}`,
									className: "block",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between mb-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium group-hover:text-primary transition-colors",
											children: entity.title
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" })]
									}), (entity.tldr || entity.meta_description) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground line-clamp-2",
										children: entity.tldr || entity.meta_description
									})]
								})
							})
						}, entity.slug))
					})]
				}, letter))
			}),
			filteredEntities.length === 0 && !isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "text-center py-12",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted-foreground",
					children: "Nenhum termo encontrado."
				})
			}),
			!isSearching && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pagination, {
				currentPage: page,
				totalPages,
				onPageChange: setPage
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-16",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
					variant: "footer",
					pageType: "glossary"
				})
			})
		]
	})] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GlossaryListPage, {});
}
//#endregion
export { RouteComponent as component };
