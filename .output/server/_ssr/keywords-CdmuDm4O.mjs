import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { r as useTracking, t as Breadcrumbs } from "./Breadcrumbs-DHgG8JxV.mjs";
import { i as useSEOEntitiesList } from "./useSEOEntity-CubdeNUa.mjs";
import { n as SEOPublicLayout, t as SEOHead } from "./SEOPublicLayout-COJOwsyU.mjs";
import { t as PageSkeleton } from "./PageSkeleton-BM11K8aP.mjs";
import { t as CTASection } from "./CTASection-Cssevky_.mjs";
import { t as EntityGrid } from "./EntityGrid-C-xyp8gp.mjs";
import { n as Pagination, t as EntityFilters } from "./Pagination-DMjopMtf.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/keywords-CdmuDm4O.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ITEMS_PER_PAGE = 12;
function KeywordsListPage() {
	const [page, setPage] = (0, import_react.useState)(1);
	const [intent, setIntent] = (0, import_react.useState)(null);
	const { trackPageView } = useTracking();
	const { data, isLoading } = useSEOEntitiesList("keyword", {
		limit: ITEMS_PER_PAGE,
		offset: (page - 1) * ITEMS_PER_PAGE,
		intent: intent || void 0
	});
	(0, import_react.useEffect)(() => {
		trackPageView({
			page_type: "keyword",
			intent: "informational"
		});
	}, []);
	const totalPages = data?.total ? Math.ceil(data.total / ITEMS_PER_PAGE) : 1;
	if (isLoading && page === 1) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOPublicLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageSkeleton, { variant: "list" }) });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SEOPublicLayout, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHead, {
		title: "Keywords de CRM - Encontre as Melhores Palavras-Chave",
		description: "Explore as principais keywords de CRM para otimizar a sua estratégia de marketing. Descubra palavras-chave com alto potencial de conversão.",
		canonicalUrl: "https://fastcrm.metodopare.ai/keywords"
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "container py-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Breadcrumbs, { items: [{
				name: "Início",
				url: "/"
			}, {
				name: "Keywords",
				url: "/keywords"
			}] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-8",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-3xl font-bold mb-2",
					children: "Keywords de CRM"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted-foreground text-lg",
					children: "Explore as principais palavras-chave para a sua estratégia de CRM e vendas."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EntityFilters, {
				onIntentFilter: setIntent,
				placeholder: "Pesquisar keywords..."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EntityGrid, {
				entities: data?.entities,
				isLoading
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pagination, {
				currentPage: page,
				totalPages,
				onPageChange: setPage
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-16",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
					variant: "footer",
					pageType: "keyword"
				})
			})
		]
	})] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeywordsListPage, {});
}
//#endregion
export { RouteComponent as component };
