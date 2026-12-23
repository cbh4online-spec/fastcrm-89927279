import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as ArrowRight } from "../_libs/lucide-react4.mjs";
import { t as Sparkles } from "../_libs/lucide-react43.mjs";
import { t as X } from "../_libs/lucide-react48.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { r as useTracking } from "./Breadcrumbs-DHgG8JxV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/StickyCTABar-Hg-Id1-C.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function StickyCTABar({ ctaText, ctaUrl, ctaOnClick, showAfterScroll = 30, position = "bottom", pageType, entitySlug, className = "" }) {
	const [isVisible, setIsVisible] = (0, import_react.useState)(false);
	const [isDismissed, setIsDismissed] = (0, import_react.useState)(false);
	const hasTrackedImpression = (0, import_react.useRef)(false);
	const { trackCTAClick } = useTracking();
	(0, import_react.useEffect)(() => {
		const handleScroll = () => {
			const scrollPercentage = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight) * 100;
			if (scrollPercentage >= showAfterScroll && !isDismissed) {
				setIsVisible(true);
				if (!hasTrackedImpression.current) {
					hasTrackedImpression.current = true;
					trackCTAClick({
						cta_type: "sticky_cta_impression",
						placement: position,
						page_type: pageType,
						entity_slug: entitySlug
					});
				}
			} else if (scrollPercentage < showAfterScroll - 10) setIsVisible(false);
		};
		window.addEventListener("scroll", handleScroll);
		return () => window.removeEventListener("scroll", handleScroll);
	}, [
		showAfterScroll,
		isDismissed,
		position,
		pageType,
		entitySlug,
		trackCTAClick
	]);
	const handleCTAClick = () => {
		trackCTAClick({
			cta_type: "sticky_cta",
			placement: position,
			page_type: pageType,
			entity_slug: entitySlug
		});
		ctaOnClick?.();
	};
	const handleDismiss = () => {
		setIsDismissed(true);
		setIsVisible(false);
	};
	if (!isVisible || isDismissed) return null;
	const positionClasses = position === "top" ? "top-0 border-b" : "bottom-0 border-t";
	const CTAButton = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
		className: "gap-2",
		onClick: handleCTAClick,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }),
			ctaText,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4" })
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `
        fixed left-0 right-0 z-40 
        bg-background/95 backdrop-blur-xs shadow-lg
        transform transition-transform duration-300
        ${positionClasses}
        ${isVisible ? "translate-y-0" : position === "top" ? "-translate-y-full" : "translate-y-full"}
        ${className}
      `,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "container py-3",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium text-muted-foreground hidden sm:block",
					children: "Pronto para gerar keyword ideas?"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 ml-auto",
					children: [ctaUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
						to: ctaUrl,
						onClick: handleCTAClick,
						children: CTAButton
					}) : CTAButton, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						size: "icon",
						className: "h-8 w-8",
						onClick: handleDismiss,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
					})]
				})]
			})
		})
	});
}
//#endregion
export { StickyCTABar as t };
