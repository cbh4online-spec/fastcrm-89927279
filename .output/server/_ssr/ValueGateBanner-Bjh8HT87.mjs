import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as ArrowRight } from "../_libs/lucide-react4.mjs";
import { t as ChartColumn } from "../_libs/lucide-react11.mjs";
import { t as CircleCheckBig } from "../_libs/lucide-react18.mjs";
import { t as FileText } from "../_libs/lucide-react26.mjs";
import { t as Lock } from "../_libs/lucide-react33.mjs";
import { t as Search } from "../_libs/lucide-react39.mjs";
import { t as Sparkles } from "../_libs/lucide-react43.mjs";
import { t as Target } from "../_libs/lucide-react44.mjs";
import { t as TrendingUp } from "../_libs/lucide-react45.mjs";
import { t as X } from "../_libs/lucide-react48.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { a as CardTitle, i as CardHeader, n as CardContent, t as Card } from "./card-Duu4acoD.mjs";
import { r as useTracking } from "./Breadcrumbs-DHgG8JxV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ValueGateBanner-Bjh8HT87.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var defaultBenefits = [
	{
		icon: Search,
		title: "Otimização SEO",
		description: "Descubra keywords de baixa concorrência para posicionar o seu conteúdo mais rapidamente."
	},
	{
		icon: FileText,
		title: "Criação de Conteúdo",
		description: "Encontre tópicos que o seu público procura e crie conteúdo relevante."
	},
	{
		icon: Target,
		title: "Campanhas de Ads",
		description: "Identifique keywords comerciais de alta intenção para as suas campanhas pagas."
	}
];
function BenefitsList({ title = "Como estas keyword ideas ajudam", benefits = defaultBenefits, variant = "cards", columns = 3, className = "" }) {
	const gridCols = {
		2: "md:grid-cols-2",
		3: "md:grid-cols-3",
		4: "md:grid-cols-2 lg:grid-cols-4"
	};
	if (variant === "list") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className,
		children: [title && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "text-2xl font-bold mb-6",
			children: title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "space-y-4",
			children: benefits.map((benefit, index) => {
				const Icon = benefit.icon || CircleCheckBig;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "shrink-0 mt-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4 text-primary" })
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-semibold",
						children: benefit.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-muted-foreground",
						children: benefit.description
					})] })]
				}, index);
			})
		})]
	});
	if (variant === "inline") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className,
		children: [title && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "text-2xl font-bold mb-6 text-center",
			children: title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex flex-wrap justify-center gap-6",
			children: benefits.map((benefit, index) => {
				const Icon = benefit.icon || CircleCheckBig;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-5 w-5 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: benefit.title })]
				}, index);
			})
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className,
		children: [title && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "text-2xl font-bold mb-6 text-center",
			children: title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `grid gap-6 ${gridCols[columns]}`,
			children: benefits.map((benefit, index) => {
				const Icon = benefit.icon || CircleCheckBig;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "relative overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, {
						className: "pb-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-6 w-6 text-primary" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
							className: "text-lg",
							children: benefit.title
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-muted-foreground",
						children: benefit.description
					}) })]
				}, index);
			})
		})]
	});
}
var categoryPageBenefits = [
	{
		icon: Target,
		title: "Alta Intenção Comercial",
		description: "Keywords específicas do nicho com maior probabilidade de conversão."
	},
	{
		icon: TrendingUp,
		title: "Baixa Concorrência",
		description: "Oportunidades menos exploradas no seu mercado específico."
	},
	{
		icon: ChartColumn,
		title: "Dados de Volume",
		description: "Volume de pesquisa mensal para priorizar o seu esforço."
	}
];
function ValueGateBanner({ variant, title, description, ctaText, ctaUrl = "/auth", showAfterScroll = 50, pageType, entitySlug, className = "" }) {
	const [isVisible, setIsVisible] = (0, import_react.useState)(false);
	const [isDismissed, setIsDismissed] = (0, import_react.useState)(false);
	const hasTrackedImpression = (0, import_react.useRef)(false);
	const { trackCTAClick } = useTracking();
	const defaultContent = {
		soft: {
			title: "Crie uma conta gratuita para ver todas as keywords",
			description: "Desbloqueie a lista completa de keyword ideas, exportação e mais.",
			ctaText: "Criar Conta Gratuita"
		},
		hard: {
			title: "Exporte as suas keyword ideas",
			description: "Faça upgrade para exportar keywords em CSV e aceder a dados avançados.",
			ctaText: "Fazer Upgrade"
		}
	};
	const content = {
		title: title || defaultContent[variant].title,
		description: description || defaultContent[variant].description,
		ctaText: ctaText || defaultContent[variant].ctaText
	};
	(0, import_react.useEffect)(() => {
		const handleScroll = () => {
			if (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight) * 100 >= showAfterScroll && !isDismissed) {
				setIsVisible(true);
				if (!hasTrackedImpression.current) {
					hasTrackedImpression.current = true;
					trackCTAClick({
						cta_type: `value_gate_${variant}_impression`,
						placement: "banner",
						page_type: pageType,
						entity_slug: entitySlug
					});
				}
			}
		};
		window.addEventListener("scroll", handleScroll);
		return () => window.removeEventListener("scroll", handleScroll);
	}, [
		showAfterScroll,
		isDismissed,
		variant,
		pageType,
		entitySlug,
		trackCTAClick
	]);
	const handleCTAClick = () => {
		trackCTAClick({
			cta_type: `value_gate_${variant}`,
			placement: "banner",
			page_type: pageType,
			entity_slug: entitySlug
		});
	};
	const handleDismiss = () => {
		setIsDismissed(true);
		setIsVisible(false);
	};
	if (!isVisible || isDismissed) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `fixed bottom-0 left-0 right-0 z-50 transform transition-transform duration-300 ${isVisible ? "translate-y-0" : "translate-y-full"} ${className}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `
        ${variant === "soft" ? "bg-primary text-primary-foreground" : "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground"}
        shadow-lg border-t
      `,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "container py-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-4",
						children: [variant === "soft" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-6 w-6 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-6 w-6 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: content.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm opacity-90",
							children: content.description
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
							to: ctaUrl,
							onClick: handleCTAClick,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: variant === "soft" ? "secondary" : "default",
								className: "gap-2 whitespace-nowrap",
								children: [content.ctaText, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4" })]
							})
						}), variant === "soft" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "icon",
							className: "text-primary-foreground hover:bg-primary-foreground/10",
							onClick: handleDismiss,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					})]
				})
			})
		})
	});
}
//#endregion
export { ValueGateBanner as n, categoryPageBenefits as r, BenefitsList as t };
