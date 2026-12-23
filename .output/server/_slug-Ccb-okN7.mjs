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
//#region node_modules/.nitro/vite/services/ssr/assets/_slug-Ccb-okN7.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ToolDetailPage() {
	const { slug } = useParams$1();
	const { data: entity, isLoading } = useSEOEntity("tool", slug || "");
	const { trackPageView } = useTracking();
	(0, import_react.useEffect)(() => {
		if (entity) trackPageView({
			page_type: "tool",
			entity_slug: slug,
			intent: "transactional"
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
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "my-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToolWidget, {
						toolId: entity.content?.toolConfig?.toolId || slug || "",
						toolName: entity.title,
						placeholder: entity.content?.toolConfig?.placeholder,
						maxInputLength: entity.content?.toolConfig?.maxInputLength,
						showPreview: entity.content?.toolConfig?.showPreview ?? true
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContentSections, { sections: entity.content?.sections }),
				entity.content?.faqs && entity.content.faqs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FAQSection, { faqs: entity.content.faqs })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
						cta: entity.content?.cta,
						pageType: "tool",
						entitySlug: slug
					})
				})
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "space-y-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
					variant: "sidebar",
					pageType: "tool",
					entitySlug: slug
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RelatedContent, {
					entityType: "tool",
					currentSlug: slug || ""
				})]
			})]
		})]
	})] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToolDetailPage, {});
}
//#endregion
export { RouteComponent as component };
