import { o as __toESM } from "./_runtime.mjs";
import { t as require_react } from "./_libs/react.mjs";
import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { s as useParams$1 } from "./_ssr/router-compat-C2yEE0AY.mjs";
import { t as BookOpen } from "./_libs/lucide-react5.mjs";
import { t as Lightbulb } from "./_libs/lucide-react31.mjs";
import { n as CardContent, t as Card } from "./_ssr/card-Duu4acoD.mjs";
import { r as useTracking, t as Breadcrumbs } from "./_ssr/Breadcrumbs-DHgG8JxV.mjs";
import { a as useSEOEntity } from "./_ssr/useSEOEntity-CubdeNUa.mjs";
import { n as SEOPublicLayout, r as generateBreadcrumbs, t as SEOHead } from "./_ssr/SEOPublicLayout-COJOwsyU.mjs";
import { t as PageSkeleton } from "./_ssr/PageSkeleton-BM11K8aP.mjs";
import { n as RelatedContent, t as ContentSections } from "./_ssr/RelatedContent-YIuDULo_.mjs";
import { t as CTASection } from "./_ssr/CTASection-Cssevky_.mjs";
import { t as NotFound } from "./_ssr/NotFound-B7yzhVHj.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_slug-DwgpkhLT.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function GlossaryTermPage() {
	const { slug } = useParams$1();
	const { data: entity, isLoading } = useSEOEntity("glossary", slug || "");
	const { trackPageView } = useTracking();
	(0, import_react.useEffect)(() => {
		if (entity) trackPageView({
			page_type: "glossary",
			entity_slug: slug,
			intent: "informational"
		});
	}, [entity, slug]);
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOPublicLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageSkeleton, { variant: "detail" }) });
	if (!entity) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotFound, {});
	const breadcrumbs = generateBreadcrumbs(entity);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SEOPublicLayout, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHead, {
		entity,
		breadcrumbs
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "container py-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Breadcrumbs, { items: breadcrumbs }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "max-w-3xl mx-auto mt-6",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "mb-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-primary mb-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { className: "h-5 w-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm font-medium",
							children: "Glossário"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-3xl md:text-4xl font-bold",
						children: entity.h1 || entity.title
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					className: "mb-8 border-l-4 border-l-primary",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
						className: "p-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lightbulb, { className: "h-6 w-6 text-primary shrink-0 mt-1" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-semibold mb-2",
								children: "Definição"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-lg text-muted-foreground",
								children: entity.tldr || entity.meta_description
							})] })]
						})
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "prose prose-slate dark:prose-invert max-w-none",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContentSections, { sections: entity.content?.sections })
				}),
				entity.content?.examples && entity.content.examples.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-xl font-semibold mb-4",
						children: "Exemplos Práticos"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-4",
						children: entity.content.examples.map((example, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
							className: "p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-medium mb-2",
									children: example.title
								}),
								example.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-muted-foreground",
									children: example.description
								}),
								example.input && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-2 p-2 bg-muted rounded-xs text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium",
											children: "Input:"
										}),
										" ",
										example.input
									]
								}),
								example.output && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-2 p-2 bg-green-50 dark:bg-green-950 rounded-xs text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium",
											children: "Output:"
										}),
										" ",
										example.output
									]
								})
							]
						}) }, index))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
						cta: entity.content?.cta,
						pageType: "glossary",
						entitySlug: slug
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-12 pt-8 border-t",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RelatedContent, {
						entityType: "glossary",
						currentSlug: slug || "",
						title: "Termos Relacionados"
					})
				})
			] })
		})]
	})] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GlossaryTermPage, {});
}
//#endregion
export { RouteComponent as component };
