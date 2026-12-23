import { o as __toESM } from "./_runtime.mjs";
import { t as require_react } from "./_libs/react.mjs";
import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { s as useParams$1 } from "./_ssr/router-compat-C2yEE0AY.mjs";
import { t as Check } from "./_libs/lucide-react12.mjs";
import { n as CardContent, t as Card } from "./_ssr/card-Duu4acoD.mjs";
import { r as useTracking, t as Breadcrumbs } from "./_ssr/Breadcrumbs-DHgG8JxV.mjs";
import { a as useSEOEntity } from "./_ssr/useSEOEntity-CubdeNUa.mjs";
import { n as SEOPublicLayout, r as generateBreadcrumbs, t as SEOHead } from "./_ssr/SEOPublicLayout-COJOwsyU.mjs";
import { t as PageSkeleton } from "./_ssr/PageSkeleton-BM11K8aP.mjs";
import { t as FAQSection } from "./_ssr/FAQSection-DRHWukjj.mjs";
import { t as CTASection } from "./_ssr/CTASection-Cssevky_.mjs";
import { t as NotFound } from "./_ssr/NotFound-B7yzhVHj.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_slug-C0voiqgx.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function GuidePage() {
	const { slug } = useParams$1();
	const { data: entity, isLoading } = useSEOEntity("guide", slug || "");
	const { trackPageView } = useTracking();
	const [activeSection, setActiveSection] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (entity) trackPageView({
			page_type: "guide",
			entity_slug: slug,
			intent: entity.intent || void 0
		});
	}, [entity, slug]);
	(0, import_react.useEffect)(() => {
		if (!entity?.content?.sections) return;
		const handleScroll = () => {
			const sections = entity.content?.sections || [];
			for (let i = sections.length - 1; i >= 0; i--) {
				const el = document.getElementById(`section-${sections[i].id}`);
				if (el && el.getBoundingClientRect().top <= 100) {
					setActiveSection(sections[i].id);
					break;
				}
			}
		};
		window.addEventListener("scroll", handleScroll, { passive: true });
		return () => window.removeEventListener("scroll", handleScroll);
	}, [entity]);
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOPublicLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageSkeleton, { variant: "detail" }) });
	if (!entity) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotFound, {});
	const breadcrumbs = generateBreadcrumbs(entity);
	const sections = entity.content?.sections || [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SEOPublicLayout, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHead, {
		entity,
		breadcrumbs
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "container py-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Breadcrumbs, { items: breadcrumbs }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid lg:grid-cols-[250px_1fr_250px] gap-8 mt-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
					className: "hidden lg:block",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						className: "sticky top-24",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
							className: "p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-semibold mb-4",
								children: "Índice"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
								className: "space-y-2",
								children: sections.map((section, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: `#section-${section.id}`,
									className: `flex items-center gap-2 text-sm py-1 px-2 rounded-xs transition-colors ${activeSection === section.id ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:text-foreground"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-5 h-5 rounded-full bg-muted flex items-center justify-center text-xs",
										children: index + 1
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "line-clamp-1",
										children: section.heading
									})]
								}, section.id))
							})]
						})
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", { children: [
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
						className: "space-y-12",
						children: sections.map((section, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							id: `section-${section.id}`,
							className: "scroll-mt-24",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3 mb-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium",
										children: index + 1
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-xl font-semibold",
										children: section.heading
									})]
								}),
								section.type === "text" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "prose prose-sm max-w-none dark:prose-invert text-muted-foreground leading-relaxed pl-11",
									dangerouslySetInnerHTML: { __html: section.content }
								}),
								section.type === "steps" && section.items && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "pl-11 space-y-3",
									children: section.items.map((item, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-5 w-5 text-green-500 mt-0.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: item
										})]
									}, i))
								}),
								section.type === "list" && section.items && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "pl-11 space-y-2",
									children: section.items.map((item, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
										className: "text-muted-foreground list-disc list-inside",
										children: item
									}, i))
								})
							]
						}, section.id))
					}),
					entity.content?.faqs && entity.content.faqs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-12",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FAQSection, { faqs: entity.content.faqs })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-12",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
							cta: entity.content?.cta,
							pageType: "guide",
							entitySlug: slug
						})
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
					className: "space-y-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
						variant: "sidebar",
						pageType: "guide",
						entitySlug: slug
					})
				})
			]
		})]
	})] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GuidePage, {});
}
//#endregion
export { RouteComponent as component };
