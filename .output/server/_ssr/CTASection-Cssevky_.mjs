import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as ArrowRight } from "../_libs/lucide-react4.mjs";
import { t as Rocket } from "../_libs/lucide-react37.mjs";
import { t as Sparkles } from "../_libs/lucide-react43.mjs";
import { t as Zap } from "../_libs/lucide-react49.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { t as Card } from "./card-Duu4acoD.mjs";
import { r as useTracking } from "./Breadcrumbs-DHgG8JxV.mjs";
import { a as useSeoUxTracker } from "./SEOPublicLayout-COJOwsyU.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/CTASection-Cssevky_.js
var import_jsx_runtime = require_jsx_runtime();
var defaultCTA = {
	type: "signup",
	text: "Começar gratuitamente",
	url: "/auth",
	variant: "primary"
};
var ctaIcons = {
	signup: Rocket,
	try_tool: Zap,
	export: ArrowRight,
	install: ArrowRight,
	contact: Sparkles,
	upgrade: Sparkles
};
function CTASection({ cta = defaultCTA, pageType, entitySlug, variant = "inline", className = "" }) {
	const { trackCTAClick } = useTracking();
	const { trackCtaClick } = useSeoUxTracker({
		pageType,
		enabled: true
	});
	const Icon = ctaIcons[cta.type] || ArrowRight;
	const handleClick = () => {
		trackCTAClick({
			cta_type: cta.type,
			placement: variant,
			page_type: pageType,
			entity_slug: entitySlug
		});
		trackCtaClick(variant, cta.text);
	};
	if (variant === "hero") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		className: `p-8 bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20 ${className}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col md:flex-row items-center justify-between gap-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-xl font-semibold mb-2",
				children: "Pronto para começar?"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted-foreground",
				children: "Experimente gratuitamente e veja os resultados em minutos."
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
				to: cta.url,
				onClick: handleClick,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "lg",
					className: "gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-5 h-5" }), cta.text]
				})
			})]
		})
	});
	if (variant === "sidebar") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		className: `p-6 sticky top-24 ${className}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-5 h-5 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-semibold",
						children: "Experimente agora"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "Crie a sua conta gratuita e comece a usar em segundos."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
					to: cta.url,
					onClick: handleClick,
					className: "block",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						className: "w-full gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-4 h-4" }), cta.text]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-center text-muted-foreground",
					children: "Sem cartão de crédito"
				})
			]
		})
	});
	if (variant === "footer") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `py-12 text-center ${className}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-2xl font-bold mb-4",
				children: "Comece hoje"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted-foreground mb-6 max-w-md mx-auto",
				children: "Junte-se a milhares de profissionais que já usam o FastCRM."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
				to: cta.url,
				onClick: handleClick,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "lg",
					className: "gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-5 h-5" }), cta.text]
				})
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `flex items-center gap-4 py-4 ${className}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
			to: cta.url,
			onClick: handleClick,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: cta.variant === "outline" ? "outline" : "default",
				className: "gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-4 h-4" }), cta.text]
			})
		})
	});
}
//#endregion
export { CTASection as t };
