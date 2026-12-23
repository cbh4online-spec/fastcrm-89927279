import { o as __toESM } from "./_runtime.mjs";
import { t as require_react } from "./_libs/react.mjs";
import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { s as useParams$1 } from "./_ssr/router-compat-C2yEE0AY.mjs";
import { r as useTracking, t as Breadcrumbs } from "./_ssr/Breadcrumbs-DHgG8JxV.mjs";
import { a as useSEOEntity } from "./_ssr/useSEOEntity-CubdeNUa.mjs";
import { n as SEOPublicLayout, r as generateBreadcrumbs, t as SEOHead } from "./_ssr/SEOPublicLayout-COJOwsyU.mjs";
import { t as PageSkeleton } from "./_ssr/PageSkeleton-BM11K8aP.mjs";
import { n as RelatedContent, t as ContentSections } from "./_ssr/RelatedContent-YIuDULo_.mjs";
import { t as FAQSection } from "./_ssr/FAQSection-DRHWukjj.mjs";
import { t as CTASection } from "./_ssr/CTASection-Cssevky_.mjs";
import { t as NotFound } from "./_ssr/NotFound-B7yzhVHj.mjs";
import { t as ToolWidget } from "./_ssr/ToolWidget-BZI8xEnr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_slug-CyQEoeAc.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function KeywordDetailPage() {
	const { slug } = useParams$1();
	const { data: entity, isLoading } = useSEOEntity("keyword", slug || "");
	const { trackPageView, trackScrollDepth } = useTracking();
	(0, import_react.useEffect)(() => {
		if (entity) trackPageView({
			page_type: "keyword",
			entity_slug: slug,
			intent: entity.intent || void 0
		});
	}, [entity, slug]);
	(0, import_react.useEffect)(() => {
		if (!entity) return;
		const handleScroll = () => {
			const scrollPercent = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight) * 100;
			if (scrollPercent >= 25 && scrollPercent < 50) trackScrollDepth({
				depth: 25,
				page_type: "keyword",
				entity_slug: slug
			});
			else if (scrollPercent >= 50 && scrollPercent < 75) trackScrollDepth({
				depth: 50,
				page_type: "keyword",
				entity_slug: slug
			});
			else if (scrollPercent >= 75 && scrollPercent < 100) trackScrollDepth({
				depth: 75,
				page_type: "keyword",
				entity_slug: slug
			});
			else if (scrollPercent >= 100) trackScrollDepth({
				depth: 100,
				page_type: "keyword",
				entity_slug: slug
			});
		};
		window.addEventListener("scroll", handleScroll, { passive: true });
		return () => window.removeEventListener("scroll", handleScroll);
	}, [entity, slug]);
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOPublicLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageSkeleton, { variant: "detail" }) });
	if (!entity) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotFound, {});
	const breadcrumbs = generateBreadcrumbs(entity);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SEOPublicLayout, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHead, {
		entity,
		breadcrumbs
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "container py-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Breadcrumbs, { items: breadcrumbs }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid lg:grid-cols-[1fr_300px] gap-8 mt-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-3xl font-bold mb-4",
					children: entity.h1 || entity.title
				}),
				entity.tldr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-muted/50 border rounded-lg p-4 mb-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-lg text-muted-foreground",
						children: entity.tldr
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContentSections, { sections: entity.content?.sections }),
				entity.content?.toolConfig && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "my-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToolWidget, {
						toolId: entity.content.toolConfig.toolId,
						toolName: entity.title,
						placeholder: entity.content.toolConfig.placeholder,
						maxInputLength: entity.content.toolConfig.maxInputLength,
						showPreview: entity.content.toolConfig.showPreview
					})
				}),
				entity.content?.faqs && entity.content.faqs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FAQSection, { faqs: entity.content.faqs })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
						cta: entity.content?.cta,
						pageType: "keyword",
						entitySlug: slug
					})
				})
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "space-y-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
					variant: "sidebar",
					pageType: "keyword",
					entitySlug: slug
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RelatedContent, {
					entityType: "keyword",
					currentSlug: slug || ""
				})]
			})]
		})]
	})] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeywordDetailPage, {});
}
//#endregion
export { RouteComponent as component };
