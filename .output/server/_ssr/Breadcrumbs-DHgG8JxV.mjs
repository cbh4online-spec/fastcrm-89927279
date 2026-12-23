import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as ChevronRight } from "../_libs/lucide-react15.mjs";
import { t as House } from "../_libs/lucide-react29.mjs";
import { c as useConsent } from "./dialog-CCokVciO.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/Breadcrumbs-DHgG8JxV.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function pushToDataLayer(event, params) {
	if (typeof window !== "undefined") {
		window.dataLayer = window.dataLayer || [];
		window.dataLayer.push({
			event,
			...params,
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		});
	}
}
function useTracking() {
	const { consent } = useConsent();
	const scrollDepthsTracked = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const canTrackAnalytics = consent.analytics;
	const canTrackMarketing = consent.marketing;
	const trackPageView = (0, import_react.useCallback)((params) => {
		if (!canTrackAnalytics) return;
		pushToDataLayer("seo_page_view", params);
	}, [canTrackAnalytics]);
	const trackSearch = (0, import_react.useCallback)((params) => {
		if (!canTrackAnalytics) return;
		pushToDataLayer("internal_search", params);
	}, [canTrackAnalytics]);
	const trackCTAClick = (0, import_react.useCallback)((params) => {
		pushToDataLayer("cta_click", params);
		if (canTrackMarketing && (params.cta_type === "signup" || params.cta_type === "contact")) pushToDataLayer("meta_lead", { content_name: params.cta_type });
	}, [canTrackMarketing]);
	const trackOutboundClick = (0, import_react.useCallback)((destination, context) => {
		if (!canTrackAnalytics) return;
		pushToDataLayer("outbound_click", {
			destination_domain: new URL(destination).hostname,
			link_context: context
		});
	}, [canTrackAnalytics]);
	const trackScrollDepth = (0, import_react.useCallback)((params) => {
		if (!canTrackAnalytics) return;
		if (scrollDepthsTracked.current.has(params.depth)) return;
		scrollDepthsTracked.current.add(params.depth);
		pushToDataLayer("scroll_depth", params);
	}, [canTrackAnalytics]);
	const trackSignupStarted = (0, import_react.useCallback)((method) => {
		pushToDataLayer("signup_started", { method });
		if (canTrackMarketing) pushToDataLayer("meta_lead", { content_name: "signup_started" });
	}, [canTrackMarketing]);
	const trackSignupCompleted = (0, import_react.useCallback)((method) => {
		pushToDataLayer("signup_completed", { method });
		if (canTrackMarketing) pushToDataLayer("meta_complete_registration", { content_name: method });
	}, [canTrackMarketing]);
	const trackLogin = (0, import_react.useCallback)((method) => {
		pushToDataLayer("login", { method });
	}, []);
	const trackOnboardingStarted = (0, import_react.useCallback)(() => {
		pushToDataLayer("onboarding_started", {});
	}, []);
	const trackOnboardingCompleted = (0, import_react.useCallback)(() => {
		pushToDataLayer("onboarding_completed", {});
	}, []);
	const trackToolRunStarted = (0, import_react.useCallback)((params) => {
		pushToDataLayer("tool_run_started", params);
	}, []);
	const trackToolRunCompleted = (0, import_react.useCallback)((params) => {
		pushToDataLayer("tool_run_completed", params);
	}, []);
	const trackExportStarted = (0, import_react.useCallback)((exportType) => {
		pushToDataLayer("export_started", { export_type: exportType });
	}, []);
	const trackExportCompleted = (0, import_react.useCallback)((exportType) => {
		pushToDataLayer("export_completed", { export_type: exportType });
	}, []);
	const trackSaveTemplate = (0, import_react.useCallback)((templateSlug) => {
		pushToDataLayer("save_template", { template_slug: templateSlug });
	}, []);
	const trackCreateProject = (0, import_react.useCallback)((source) => {
		pushToDataLayer("create_project", { source });
	}, []);
	const trackPricingViewed = (0, import_react.useCallback)(() => {
		pushToDataLayer("pricing_viewed", {});
		if (canTrackMarketing) pushToDataLayer("meta_view_content", {
			content_name: "pricing",
			content_category: "transactional"
		});
	}, [canTrackMarketing]);
	const trackUpgradeClick = (0, import_react.useCallback)((plan) => {
		pushToDataLayer("upgrade_click", { plan });
		if (canTrackMarketing) pushToDataLayer("meta_initiate_checkout", { content_name: plan });
	}, [canTrackMarketing]);
	const trackPurchaseCompleted = (0, import_react.useCallback)((params) => {
		pushToDataLayer("purchase_completed", params);
		if (canTrackMarketing) pushToDataLayer("meta_purchase", {
			value: params.value,
			currency: params.currency,
			content_name: params.plan
		});
	}, [canTrackMarketing]);
	const trackError = (0, import_react.useCallback)((errorType, context) => {
		pushToDataLayer("error_shown", {
			error_type: errorType,
			context
		});
	}, []);
	const trackEmptyState = (0, import_react.useCallback)((context) => {
		pushToDataLayer("empty_state_seen", { context });
	}, []);
	return {
		trackPageView,
		trackSearch,
		trackCTAClick,
		trackOutboundClick,
		trackScrollDepth,
		resetScrollTracking: (0, import_react.useCallback)(() => {
			scrollDepthsTracked.current.clear();
		}, []),
		trackSignupStarted,
		trackSignupCompleted,
		trackLogin,
		trackOnboardingStarted,
		trackOnboardingCompleted,
		trackToolRunStarted,
		trackToolRunCompleted,
		trackExportStarted,
		trackExportCompleted,
		trackSaveTemplate,
		trackCreateProject,
		trackPricingViewed,
		trackUpgradeClick,
		trackPurchaseCompleted,
		trackError,
		trackEmptyState
	};
}
function useScrollDepthTracking(pageType, entitySlug) {
	const { trackScrollDepth, resetScrollTracking } = useTracking();
	(0, import_react.useEffect)(() => {
		resetScrollTracking();
		const handleScroll = () => {
			const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
			const scrollPercent = window.scrollY / scrollHeight * 100;
			for (const depth of [
				25,
				50,
				75,
				100
			]) if (scrollPercent >= depth) trackScrollDepth({
				depth,
				page_type: pageType,
				entity_slug: entitySlug
			});
		};
		window.addEventListener("scroll", handleScroll, { passive: true });
		return () => window.removeEventListener("scroll", handleScroll);
	}, [
		pageType,
		entitySlug,
		trackScrollDepth,
		resetScrollTracking
	]);
}
function Breadcrumbs({ items, className = "" }) {
	if (items.length === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
		"aria-label": "Breadcrumb",
		className: `text-sm ${className}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
			className: "flex items-center flex-wrap gap-1",
			children: items.map((item, index) => {
				const isLast = index === items.length - 1;
				const isFirst = index === 0;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-center",
					children: [index > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-4 h-4 mx-1 text-muted-foreground" }), isLast ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-foreground font-medium",
						"aria-current": "page",
						children: [isFirst && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "w-4 h-4 inline mr-1" }), item.name]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
						to: item.url,
						className: "text-muted-foreground hover:text-primary transition-colors",
						children: [isFirst && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "w-4 h-4 inline mr-1" }), item.name]
					})]
				}, item.url);
			})
		})
	});
}
//#endregion
export { useScrollDepthTracking as n, useTracking as r, Breadcrumbs as t };
