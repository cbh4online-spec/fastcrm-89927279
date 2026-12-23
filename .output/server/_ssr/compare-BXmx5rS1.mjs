import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as ArrowRight } from "../_libs/lucide-react4.mjs";
import { t as Scale } from "../_libs/lucide-react38.mjs";
import { a as CardTitle, i as CardHeader, n as CardContent, t as Card } from "./card-Duu4acoD.mjs";
import { t as Badge } from "./badge-DNW3ANd3.mjs";
import { t as Breadcrumbs } from "./Breadcrumbs-DHgG8JxV.mjs";
import { r as useSEOComparisonsList } from "./useSEOEntity-CubdeNUa.mjs";
import { n as SEOPublicLayout, t as SEOHead } from "./SEOPublicLayout-COJOwsyU.mjs";
import { t as PageSkeleton } from "./PageSkeleton-BM11K8aP.mjs";
import { t as HeroSection } from "./HeroSection-DphprhdJ.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/compare-BXmx5rS1.js
var import_jsx_runtime = require_jsx_runtime();
var breadcrumbs = [{
	name: "Início",
	url: "/"
}, {
	name: "Comparações",
	url: "/compare"
}];
function CompareListPage() {
	const { data, isLoading } = useSEOComparisonsList({ limit: 50 });
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOPublicLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageSkeleton, { variant: "list" }) });
	const comparisons = data?.comparisons || [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SEOPublicLayout, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHead, {
		title: "Comparações de Ferramentas de Keywords | FastCRM",
		description: "Compare o FastCRM com as principais ferramentas de keyword research. Veja preços, funcionalidades e qual é melhor para si.",
		breadcrumbs
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "container",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Breadcrumbs, {
				items: breadcrumbs,
				className: "pt-4"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeroSection, {
				title: "Comparações de Ferramentas",
				subtitle: "Veja como o FastCRM se compara às principais ferramentas de keyword research do mercado.",
				ctaText: "Experimentar Grátis",
				ctaOnClick: () => {},
				badge: "Comparações",
				pageType: "compare"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-4xl mx-auto grid gap-4 mb-16",
				children: [comparisons.map((comparison) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
					to: `/compare/${comparison.slug}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						className: "hover:border-primary/40 transition-colors cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, {
							className: "pb-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scale, { className: "h-5 w-5 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
										className: "text-lg",
										children: comparison.title
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4 text-muted-foreground" })]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: comparison.meta_description
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-2 mt-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: "outline",
								children: "Comparação"
							}), comparison.winner === "a" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: "secondary",
								children: "FastCRM vence"
							})]
						})] })]
					})
				}, comparison.id)), comparisons.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-center text-muted-foreground py-12",
					children: "Nenhuma comparação disponível de momento."
				})]
			})
		]
	})] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CompareListPage, {});
}
//#endregion
export { RouteComponent as component };
