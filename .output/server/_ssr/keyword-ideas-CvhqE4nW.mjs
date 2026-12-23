import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Lightbulb } from "../_libs/lucide-react31.mjs";
import { t as Target } from "../_libs/lucide-react44.mjs";
import { t as TrendingUp } from "../_libs/lucide-react45.mjs";
import { t as Zap } from "../_libs/lucide-react49.mjs";
import { r as useTracking, t as Breadcrumbs } from "./Breadcrumbs-DHgG8JxV.mjs";
import { t as KeywordGeneratorWidget } from "./KeywordGeneratorWidget-DRe0l-eu.mjs";
import { n as SEOPublicLayout, t as SEOHead } from "./SEOPublicLayout-COJOwsyU.mjs";
import { t as FAQSection } from "./FAQSection-DRHWukjj.mjs";
import { t as CTASection } from "./CTASection-Cssevky_.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/keyword-ideas-CvhqE4nW.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var features = [
	{
		icon: Lightbulb,
		title: "Ideias Instantâneas",
		description: "Gere dezenas de keyword ideas em segundos com IA avançada."
	},
	{
		icon: Target,
		title: "Long-tail Keywords",
		description: "Descubra keywords de cauda longa com baixa concorrência."
	},
	{
		icon: TrendingUp,
		title: "Estimativas de Volume",
		description: "Veja estimativas de volume de pesquisa e dificuldade."
	},
	{
		icon: Zap,
		title: "Perguntas Populares",
		description: "Encontre as perguntas que os utilizadores fazem sobre o tema."
	}
];
var faqs = [
	{
		question: "Como funciona o gerador de keyword ideas?",
		answer: "O nosso gerador usa inteligência artificial para analisar a sua seed keyword e gerar variações relevantes, incluindo keywords principais, long-tail e perguntas que os utilizadores pesquisam."
	},
	{
		question: "As estimativas de volume são precisas?",
		answer: "As estimativas são indicativas (alto, médio, baixo) baseadas em padrões de pesquisa. Para dados exatos, recomendamos cruzar com ferramentas como Google Keyword Planner."
	},
	{
		question: "Posso usar as keywords para SEO e Google Ads?",
		answer: "Sim! As keywords geradas são úteis tanto para otimização orgânica (SEO) quanto para campanhas pagas (Google Ads, Meta Ads)."
	},
	{
		question: "Quantas keywords posso gerar gratuitamente?",
		answer: "Utilizadores gratuitos podem ver 5 keywords de preview. Para desbloquear todas as keywords e exportar em CSV, crie uma conta gratuita."
	},
	{
		question: "O que são keywords de cauda longa (long-tail)?",
		answer: "São frases de pesquisa mais longas e específicas (3-5 palavras) que geralmente têm menor volume mas maior intenção de conversão e menos concorrência."
	}
];
function KeywordIdeasToolPage() {
	const { trackPageView } = useTracking();
	(0, import_react.useEffect)(() => {
		trackPageView({
			page_type: "tool",
			entity_slug: "keyword-ideas",
			intent: "transactional"
		});
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SEOPublicLayout, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHead, {
		title: "Gerador de Keyword Ideas Grátis - Descubra Keywords com IA",
		description: "Gere dezenas de keyword ideas instantaneamente com IA. Descubra long-tail keywords, perguntas populares e estimativas de volume para SEO e Google Ads.",
		canonicalUrl: "https://fastcrm.metodopare.ai/tools/keyword-ideas"
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "container py-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Breadcrumbs, { items: [
			{
				name: "Início",
				url: "/"
			},
			{
				name: "Ferramentas",
				url: "/tools"
			},
			{
				name: "Keyword Ideas",
				url: "/tools/keyword-ideas"
			}
		] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-4xl mx-auto",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center mb-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-4xl font-bold mb-4",
						children: "Gerador de Keyword Ideas com IA"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xl text-muted-foreground max-w-2xl mx-auto",
						children: "Descubra keywords de alto potencial para SEO e campanhas pagas. Insira uma seed keyword e receba dezenas de ideias em segundos."
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeywordGeneratorWidget, { className: "mb-12" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12",
					children: features.map((feature) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-center p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(feature.icon, { className: "w-6 h-6 text-primary" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-semibold mb-1",
								children: feature.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: feature.description
							})
						]
					}, feature.title))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "mb-12",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-2xl font-bold mb-6 text-center",
						children: "Como Usar"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid md:grid-cols-3 gap-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-3 text-lg font-bold",
										children: "1"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-semibold mb-2",
										children: "Insira a Seed Keyword"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-muted-foreground",
										children: "Digite a keyword principal sobre a qual quer gerar ideias."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-3 text-lg font-bold",
										children: "2"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-semibold mb-2",
										children: "Gere as Keywords"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-muted-foreground",
										children: "A nossa IA analisa e gera dezenas de variações relevantes."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-3 text-lg font-bold",
										children: "3"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-semibold mb-2",
										children: "Exporte e Use"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-muted-foreground",
										children: "Copie keywords individuais ou exporte todas em CSV."
									})
								]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FAQSection, { faqs }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
						pageType: "tool",
						entitySlug: "keyword-ideas"
					})
				})
			]
		})]
	})] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeywordIdeasToolPage, {});
}
//#endregion
export { RouteComponent as component };
