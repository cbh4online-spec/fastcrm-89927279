import { o as __toESM } from "./_runtime.mjs";
import { t as require_react } from "./_libs/react.mjs";
import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { s as useParams$1, t as Link$1 } from "./_ssr/router-compat-C2yEE0AY.mjs";
import { t as ArrowRight } from "./_libs/lucide-react4.mjs";
import { t as TrendingUp } from "./_libs/lucide-react45.mjs";
import { a as CardTitle, i as CardHeader, n as CardContent, t as Card } from "./_ssr/card-Duu4acoD.mjs";
import { t as Badge } from "./_ssr/badge-DNW3ANd3.mjs";
import { n as useScrollDepthTracking, r as useTracking, t as Breadcrumbs } from "./_ssr/Breadcrumbs-DHgG8JxV.mjs";
import { a as useSEOEntity, t as useRelatedEntities } from "./_ssr/useSEOEntity-CubdeNUa.mjs";
import { t as KeywordGeneratorWidget } from "./_ssr/KeywordGeneratorWidget-DRe0l-eu.mjs";
import { n as SEOPublicLayout, r as generateBreadcrumbs, t as SEOHead } from "./_ssr/SEOPublicLayout-COJOwsyU.mjs";
import { t as PageSkeleton } from "./_ssr/PageSkeleton-BM11K8aP.mjs";
import { n as RelatedContent, t as ContentSections } from "./_ssr/RelatedContent-YIuDULo_.mjs";
import { t as FAQSection } from "./_ssr/FAQSection-DRHWukjj.mjs";
import { t as CTASection } from "./_ssr/CTASection-Cssevky_.mjs";
import { t as NotFound } from "./_ssr/NotFound-B7yzhVHj.mjs";
import { t as HeroSection } from "./_ssr/HeroSection-DphprhdJ.mjs";
import { n as ValueGateBanner, r as categoryPageBenefits, t as BenefitsList } from "./_ssr/ValueGateBanner-Bjh8HT87.mjs";
import { t as StickyCTABar } from "./_ssr/StickyCTABar-Hg-Id1-C.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_slug-DegaR_Le.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function CategoryDetailPage() {
	const { slug } = useParams$1();
	const { data: entity, isLoading } = useSEOEntity("category", slug || "");
	const { data: relatedKeywords } = useRelatedEntities("keyword", slug || "", 8);
	const { trackPageView } = useTracking();
	const generatorRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (entity) trackPageView({
			page_type: "category",
			entity_slug: slug,
			intent: entity.intent || void 0
		});
	}, [
		entity,
		slug,
		trackPageView
	]);
	useScrollDepthTracking("category", slug);
	const scrollToGenerator = () => {
		generatorRef.current?.scrollIntoView({
			behavior: "smooth",
			block: "center"
		});
	};
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOPublicLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageSkeleton, { variant: "detail" }) });
	if (!entity) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotFound, {});
	const breadcrumbs = generateBreadcrumbs(entity);
	const categoryName = entity.title || slug || "categoria";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SEOPublicLayout, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHead, {
			entity,
			breadcrumbs
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "container",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Breadcrumbs, {
					items: breadcrumbs,
					className: "pt-4"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeroSection, {
					title: `Keyword Ideas para ${categoryName}`,
					subtitle: entity.tldr || `Descubra keywords de alta intenção e baixa concorrência para o nicho de ${categoryName}`,
					ctaText: `Gerar Keywords de ${categoryName}`,
					ctaOnClick: scrollToGenerator,
					badge: categoryName,
					pageType: "category",
					entitySlug: slug
				}),
				relatedKeywords && relatedKeywords.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "max-w-4xl mx-auto mb-12",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Keywords Populares em ", categoryName] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
							variant: "secondary",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-3 w-3 mr-1" }), "Alta Intenção"]
						})]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid sm:grid-cols-2 gap-3",
						children: relatedKeywords.slice(0, 8).map((kw) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
							to: `/keywords/${kw.slug}`,
							className: "flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium group-hover:text-primary transition-colors",
								children: kw.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" })]
						}, kw.id))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4 text-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: scrollToGenerator,
							className: "text-primary hover:underline inline-flex items-center gap-1 text-sm",
							children: [
								"Ver mais keywords de ",
								categoryName,
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4" })
							]
						})
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					ref: generatorRef,
					className: "max-w-3xl mx-auto mb-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeywordGeneratorWidget, {
						initialSeedKeyword: categoryName.toLowerCase(),
						showResults: true,
						placement: "hero"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid lg:grid-cols-[1fr_300px] gap-8 py-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "space-y-12",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BenefitsList, {
								title: `Porquê keywords de ${categoryName} convertem`,
								benefits: categoryPageBenefits,
								variant: "list"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContentSections, { sections: entity.content?.sections }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-6 rounded-lg bg-primary/5 border border-primary/20 text-center",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-lg font-medium mb-3",
									children: "Encontre keywords de baixa concorrência"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
									cta: {
										type: "try_tool",
										text: `Keywords de Baixa Concorrência para ${categoryName}`,
										url: "/tools/keyword-ideas",
										variant: "primary"
									},
									variant: "inline",
									pageType: "category",
									entitySlug: slug
								})]
							}),
							entity.content?.faqs && entity.content.faqs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FAQSection, { faqs: entity.content.faqs }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
								cta: {
									type: "try_tool",
									text: `Gerar Keyword Ideas para ${categoryName}`,
									url: "/tools/keyword-ideas",
									variant: "primary"
								},
								variant: "hero",
								pageType: "category",
								entitySlug: slug
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
						className: "space-y-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
							variant: "sidebar",
							pageType: "category",
							entitySlug: slug,
							cta: {
								type: "try_tool",
								text: "Ver Keywords de Alta Intenção",
								url: "/tools/keyword-ideas",
								variant: "primary"
							}
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RelatedContent, {
							entityType: "category",
							currentSlug: slug || ""
						})]
					})]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ValueGateBanner, {
			variant: "soft",
			pageType: "category",
			entitySlug: slug,
			showAfterScroll: 55
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickyCTABar, {
			ctaText: `Keywords de ${categoryName}`,
			ctaOnClick: scrollToGenerator,
			showAfterScroll: 40,
			pageType: "category",
			entitySlug: slug
		})
	] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CategoryDetailPage, {});
}
//#endregion
export { RouteComponent as component };
