import { o as __toESM } from "./_runtime.mjs";
import { t as require_react } from "./_libs/react.mjs";
import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { s as useParams$1 } from "./_ssr/router-compat-C2yEE0AY.mjs";
import { t as CircleCheckBig } from "./_libs/lucide-react18.mjs";
import { t as Lightbulb } from "./_libs/lucide-react31.mjs";
import { t as Target } from "./_libs/lucide-react44.mjs";
import { t as Zap } from "./_libs/lucide-react49.mjs";
import { a as CardTitle, i as CardHeader, n as CardContent, t as Card } from "./_ssr/card-Duu4acoD.mjs";
import { t as Badge } from "./_ssr/badge-DNW3ANd3.mjs";
import { n as useScrollDepthTracking, r as useTracking, t as Breadcrumbs } from "./_ssr/Breadcrumbs-DHgG8JxV.mjs";
import { a as useSEOEntity } from "./_ssr/useSEOEntity-CubdeNUa.mjs";
import { t as KeywordGeneratorWidget } from "./_ssr/KeywordGeneratorWidget-DRe0l-eu.mjs";
import { n as SEOPublicLayout, r as generateBreadcrumbs, t as SEOHead } from "./_ssr/SEOPublicLayout-COJOwsyU.mjs";
import { t as PageSkeleton } from "./_ssr/PageSkeleton-BM11K8aP.mjs";
import { n as RelatedContent, t as ContentSections } from "./_ssr/RelatedContent-YIuDULo_.mjs";
import { t as FAQSection } from "./_ssr/FAQSection-DRHWukjj.mjs";
import { t as CTASection } from "./_ssr/CTASection-Cssevky_.mjs";
import { t as NotFound } from "./_ssr/NotFound-B7yzhVHj.mjs";
import { t as HeroSection } from "./_ssr/HeroSection-DphprhdJ.mjs";
import { n as ValueGateBanner, t as BenefitsList } from "./_ssr/ValueGateBanner-Bjh8HT87.mjs";
import { t as StickyCTABar } from "./_ssr/StickyCTABar-Hg-Id1-C.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_slug-BuYDwnkP.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var templateBenefits = [
	{
		icon: Lightbulb,
		title: "Configuração Guiada",
		description: "Template pré-configurado para o seu caso de uso específico."
	},
	{
		icon: Target,
		title: "Resultados Otimizados",
		description: "Keywords mais relevantes para o seu nicho e objetivo."
	},
	{
		icon: Zap,
		title: "Mais Rápido",
		description: "Poupe tempo com configurações já testadas e otimizadas."
	}
];
function TemplateDetailPage() {
	const { slug } = useParams$1();
	const { data: entity, isLoading } = useSEOEntity("template", slug || "");
	const { trackPageView } = useTracking();
	const generatorRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (entity) trackPageView({
			page_type: "template",
			entity_slug: slug,
			intent: entity.intent || void 0
		});
	}, [
		entity,
		slug,
		trackPageView
	]);
	useScrollDepthTracking("template", slug);
	const scrollToGenerator = () => {
		generatorRef.current?.scrollIntoView({
			behavior: "smooth",
			block: "center"
		});
	};
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOPublicLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageSkeleton, { variant: "detail" }) });
	if (!entity) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotFound, {});
	const breadcrumbs = generateBreadcrumbs(entity);
	const templateName = entity.title || slug || "Template";
	const exampleSeed = entity.content?.toolConfig?.placeholder || "marketing digital";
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
					title: `Template: ${templateName}`,
					subtitle: entity.tldr || "Use este template para gerar keywords otimizadas para o seu caso de uso específico",
					ctaText: "Usar Este Template",
					ctaOnClick: scrollToGenerator,
					badge: "Template de Keywords",
					pageType: "template",
					entitySlug: slug
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "max-w-3xl mx-auto mb-12",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-2xl font-bold mb-6 text-center",
						children: "O que este template faz"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid md:grid-cols-3 gap-6 text-center",
						children: [
							{
								step: "1",
								title: "Escolha o Template",
								desc: "Já está selecionado! Este template está otimizado para o seu caso."
							},
							{
								step: "2",
								title: "Introduza a Keyword",
								desc: "Adicione a sua keyword principal e personalize se necessário."
							},
							{
								step: "3",
								title: "Gere e Exporte",
								desc: "Receba keywords filtradas e otimizadas para exportar."
							}
						].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-lg font-bold mx-auto mb-3",
								children: item.step
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-semibold mb-1",
								children: item.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: item.desc
							})
						] }, item.step))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "max-w-3xl mx-auto mb-12 border-primary/20",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Exemplo Pré-preenchido" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
							variant: "outline",
							className: "text-primary border-primary",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheckBig, { className: "h-3 w-3 mr-1" }), "Template Aplicado"]
						})]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 rounded-lg bg-muted/50 mb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground mb-1",
							children: "Keyword Seed:"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-medium text-lg",
							children: [
								"\"",
								exampleSeed,
								"\""
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "Este template já está configurado para gerar keywords otimizadas. Pode usar a keyword de exemplo ou substituir pela sua."
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					ref: generatorRef,
					className: "max-w-3xl mx-auto mb-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeywordGeneratorWidget, {
						initialSeedKeyword: exampleSeed,
						showResults: true,
						placement: "page"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid lg:grid-cols-[1fr_300px] gap-8 py-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "space-y-12",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BenefitsList, {
								title: "Vantagens deste template",
								benefits: templateBenefits,
								variant: "cards",
								columns: 3
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContentSections, { sections: entity.content?.sections }),
							entity.content?.examples && entity.content.examples.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-2xl font-bold mb-6",
								children: "Casos de Uso"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid gap-4",
								children: entity.content.examples.map((example, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
									className: "pt-4",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheckBig, { className: "h-5 w-5 text-green-500 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-medium",
											children: example.title
										}), example.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm text-muted-foreground mt-1",
											children: example.description
										})] })]
									})
								}) }, index))
							})] }),
							entity.content?.faqs && entity.content.faqs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FAQSection, { faqs: entity.content.faqs }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
								cta: {
									type: "try_tool",
									text: "Personalizar e Exportar Keywords",
									url: "/tools/keyword-ideas",
									variant: "primary"
								},
								variant: "hero",
								pageType: "template",
								entitySlug: slug
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
						className: "space-y-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
							variant: "sidebar",
							pageType: "template",
							entitySlug: slug,
							cta: {
								type: "try_tool",
								text: "Gerar Keywords com Template",
								url: "/tools/keyword-ideas",
								variant: "primary"
							}
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RelatedContent, {
							entityType: "template",
							currentSlug: slug || ""
						})]
					})]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ValueGateBanner, {
			variant: "soft",
			pageType: "template",
			entitySlug: slug,
			showAfterScroll: 60
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickyCTABar, {
			ctaText: "Usar Template",
			ctaOnClick: scrollToGenerator,
			showAfterScroll: 35,
			pageType: "template",
			entitySlug: slug
		})
	] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TemplateDetailPage, {});
}
//#endregion
export { RouteComponent as component };
