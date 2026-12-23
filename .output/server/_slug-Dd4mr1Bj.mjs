import { o as __toESM } from "./_runtime.mjs";
import { t as require_react } from "./_libs/react.mjs";
import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { s as useParams$1 } from "./_ssr/router-compat-C2yEE0AY.mjs";
import { n as CalendarDays, t as Clock } from "./_libs/lucide-react10.mjs";
import { t as Eye } from "./_libs/lucide-react25.mjs";
import { t as format } from "./_libs/date-fns2.mjs";
import { t as pt } from "./_libs/date-fns5.mjs";
import { r as useTracking, t as Breadcrumbs } from "./_ssr/Breadcrumbs-DHgG8JxV.mjs";
import { a as useSEOEntity } from "./_ssr/useSEOEntity-CubdeNUa.mjs";
import { n as SEOPublicLayout, r as generateBreadcrumbs, t as SEOHead } from "./_ssr/SEOPublicLayout-COJOwsyU.mjs";
import { t as PageSkeleton } from "./_ssr/PageSkeleton-BM11K8aP.mjs";
import { n as RelatedContent, t as ContentSections } from "./_ssr/RelatedContent-YIuDULo_.mjs";
import { t as FAQSection } from "./_ssr/FAQSection-DRHWukjj.mjs";
import { t as CTASection } from "./_ssr/CTASection-Cssevky_.mjs";
import { t as NotFound } from "./_ssr/NotFound-B7yzhVHj.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_slug-Dd4mr1Bj.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function BlogPostPage() {
	const { slug } = useParams$1();
	const { data: entity, isLoading } = useSEOEntity("blog", slug || "");
	const { trackPageView } = useTracking();
	(0, import_react.useEffect)(() => {
		if (entity) trackPageView({
			page_type: "blog",
			entity_slug: slug,
			intent: entity.intent || void 0
		});
	}, [entity, slug]);
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOPublicLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageSkeleton, { variant: "detail" }) });
	if (!entity) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotFound, {});
	const breadcrumbs = generateBreadcrumbs(entity);
	const publishedDate = entity.published_at ? new Date(entity.published_at) : null;
	const wordCount = entity.content?.sections?.reduce((acc, section) => {
		return acc + (section.content?.split(" ").length || 0);
	}, 0) || 0;
	const readingTime = Math.max(1, Math.ceil(wordCount / 200));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SEOPublicLayout, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHead, {
		entity,
		breadcrumbs
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "container py-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Breadcrumbs, { items: breadcrumbs }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "max-w-3xl mx-auto mt-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "mb-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-3xl md:text-4xl font-bold mb-4",
						children: entity.h1 || entity.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-4 text-sm text-muted-foreground",
						children: [
							publishedDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("time", {
									dateTime: entity.published_at || "",
									children: format(publishedDate, "d 'de' MMMM, yyyy", { locale: pt })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [readingTime, " min de leitura"] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [entity.views_count.toLocaleString("pt-PT"), " visualizações"] })]
							})
						]
					})]
				}),
				entity.tldr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-primary/5 border-l-4 border-primary rounded-r-lg p-4 mb-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-lg font-medium",
						children: entity.tldr
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "prose prose-slate dark:prose-invert max-w-none",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContentSections, { sections: entity.content?.sections })
				}),
				entity.content?.faqs && entity.content.faqs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FAQSection, { faqs: entity.content.faqs })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
						cta: entity.content?.cta,
						pageType: "blog",
						entitySlug: slug
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-12 pt-8 border-t",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RelatedContent, {
						entityType: "blog",
						currentSlug: slug || "",
						title: "Artigos Relacionados"
					})
				})
			]
		})]
	})] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BlogPostPage, {});
}
//#endregion
export { RouteComponent as component };
