import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as ArrowRight } from "../_libs/lucide-react4.mjs";
import { t as Sparkles } from "../_libs/lucide-react43.mjs";
import { t as Zap } from "../_libs/lucide-react49.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { t as Badge } from "./badge-DNW3ANd3.mjs";
import { r as useTracking } from "./Breadcrumbs-DHgG8JxV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/HeroSection-DphprhdJ.js
var import_jsx_runtime = require_jsx_runtime();
function HeroSection({ title, subtitle, ctaText, ctaUrl, ctaOnClick, secondaryCTAText, secondaryCTAUrl, badge, showFreeLabel = true, pageType, entitySlug, className = "" }) {
	const { trackCTAClick } = useTracking();
	const handlePrimaryClick = () => {
		trackCTAClick({
			cta_type: "primary",
			placement: "hero",
			page_type: pageType,
			entity_slug: entitySlug
		});
		ctaOnClick?.();
	};
	const handleSecondaryClick = () => {
		trackCTAClick({
			cta_type: "secondary",
			placement: "hero",
			page_type: pageType,
			entity_slug: entitySlug
		});
	};
	const PrimaryButton = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
		size: "lg",
		className: "gap-2 text-lg px-8 py-6",
		onClick: handlePrimaryClick,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-5 w-5" }),
			ctaText,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-5 w-5" })
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		className: `py-12 md:py-16 lg:py-20 ${className}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-4xl mx-auto text-center space-y-6",
			children: [
				badge && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
					variant: "secondary",
					className: "text-sm px-4 py-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-3 w-3 mr-1" }), badge]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight",
					children: title
				}),
				subtitle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto",
					children: subtitle
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row items-center justify-center gap-4 pt-4",
					children: [ctaUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
						to: ctaUrl,
						onClick: handlePrimaryClick,
						children: PrimaryButton
					}) : PrimaryButton, secondaryCTAText && secondaryCTAUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
						to: secondaryCTAUrl,
						onClick: handleSecondaryClick,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							size: "lg",
							className: "gap-2",
							children: secondaryCTAText
						})
					})]
				}),
				showFreeLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "✓ Grátis · Sem necessidade de cartão de crédito"
				})
			]
		})
	});
}
//#endregion
export { HeroSection as t };
