import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { t as cva } from "../_libs/class-variance-authority.mjs";
import { t as Label$1 } from "../_libs/radix-ui__react-label.mjs";
import { t as X } from "../_libs/lucide-react48.mjs";
import { a as DialogOverlay$1, i as DialogDescription$1, n as DialogClose, o as DialogPortal$1, r as DialogContent$1, s as DialogTitle$1, t as Dialog$1 } from "../_libs/@radix-ui/react-dialog~_id-CYW4YR4l~_id-BTWpvMzZ~profiles-D8ziqscp~import-BHMeEFDc~fi~f4ujd69x+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/dialog-CCokVciO.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var CONSENT_STORAGE_KEY = "gdpr_consent";
var VISITOR_ID_KEY = "gdpr_visitor_id";
function generateVisitorId() {
	return "v_" + Math.random().toString(36).substring(2) + Date.now().toString(36);
}
function getVisitorId() {
	let visitorId = localStorage.getItem(VISITOR_ID_KEY);
	if (!visitorId) {
		visitorId = generateVisitorId();
		localStorage.setItem(VISITOR_ID_KEY, visitorId);
	}
	return visitorId;
}
function useConsent() {
	const [consent, setConsent] = (0, import_react.useState)({
		necessary: true,
		analytics: false,
		marketing: false,
		hasConsented: false
	});
	const [isLoading, setIsLoading] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		const loadConsent = async () => {
			try {
				const stored = localStorage.getItem(CONSENT_STORAGE_KEY);
				if (stored) {
					const parsed = JSON.parse(stored);
					setConsent(parsed);
				}
				const visitorId = getVisitorId();
				const { data, error } = await supabase.rpc("get_my_gdpr_consent", { p_visitor_id: visitorId });
				if (error) console.warn("GDPR consent lookup failed:", error.message);
				else {
					const row = Array.isArray(data) ? data[0] : data;
					if (row) {
						const dbConsent = {
							necessary: row.consent_necessary,
							analytics: row.consent_analytics,
							marketing: row.consent_marketing,
							hasConsented: true
						};
						setConsent(dbConsent);
						localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(dbConsent));
					}
				}
			} catch (error) {
				console.error("Error loading consent:", error);
			} finally {
				setIsLoading(false);
			}
		};
		loadConsent();
	}, []);
	const updateConsent = (0, import_react.useCallback)(async (newConsent) => {
		const visitorId = getVisitorId();
		const updatedConsent = {
			necessary: newConsent.necessary ?? consent.necessary,
			analytics: newConsent.analytics ?? consent.analytics,
			marketing: newConsent.marketing ?? consent.marketing,
			hasConsented: true
		};
		setConsent(updatedConsent);
		localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(updatedConsent));
		if (typeof window !== "undefined" && window.dataLayer) window.dataLayer.push({
			event: "consent_update",
			analytics_storage: updatedConsent.analytics ? "granted" : "denied",
			ad_storage: updatedConsent.marketing ? "granted" : "denied"
		});
		try {
			const { error: rpcError } = await supabase.rpc("upsert_my_gdpr_consent", {
				p_visitor_id: visitorId,
				p_necessary: updatedConsent.necessary,
				p_analytics: updatedConsent.analytics,
				p_marketing: updatedConsent.marketing,
				p_user_agent: navigator.userAgent
			});
			if (rpcError) throw rpcError;
		} catch (error) {
			console.error("Error saving consent:", error);
		}
	}, [consent]);
	return {
		consent,
		isLoading,
		updateConsent,
		acceptAll: (0, import_react.useCallback)(() => {
			updateConsent({
				necessary: true,
				analytics: true,
				marketing: true
			});
		}, [updateConsent]),
		rejectOptional: (0, import_react.useCallback)(() => {
			updateConsent({
				necessary: true,
				analytics: false,
				marketing: false
			});
		}, [updateConsent]),
		resetConsent: (0, import_react.useCallback)(() => {
			localStorage.removeItem(CONSENT_STORAGE_KEY);
			setConsent({
				necessary: true,
				analytics: false,
				marketing: false,
				hasConsented: false
			});
		}, []),
		hasConsented: consent.hasConsented
	};
}
var labelVariants = cva("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70");
var Label = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label$1, {
	ref,
	className: cn(labelVariants(), className),
	...props
}));
Label.displayName = Label$1.displayName;
var Dialog = Dialog$1;
var DialogPortal = DialogPortal$1;
var DialogOverlay = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay$1, {
	ref,
	className: cn("fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0", className),
	...props
}));
DialogOverlay.displayName = DialogOverlay$1.displayName;
var DialogContent = import_react.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent$1, {
	ref,
	className: cn("fixed left-[50%] top-[50%] z-50 grid w-[calc(100%-2rem)] max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-4 sm:p-6 shadow-lg duration-200 max-h-[calc(100vh-2rem)] overflow-y-auto data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] rounded-lg", className),
	...props,
	children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogClose, {
		className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity data-[state=open]:bg-accent data-[state=open]:text-muted-foreground hover:opacity-100 focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "sr-only",
			children: "Close"
		})]
	})]
})] }));
DialogContent.displayName = DialogContent$1.displayName;
var DialogHeader = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex flex-col space-y-1.5 text-center sm:text-left", className),
	...props
});
DialogHeader.displayName = "DialogHeader";
var DialogFooter = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className),
	...props
});
DialogFooter.displayName = "DialogFooter";
var DialogTitle = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle$1, {
	ref,
	className: cn("text-lg font-semibold leading-none tracking-tight", className),
	...props
}));
DialogTitle.displayName = DialogTitle$1.displayName;
var DialogDescription = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription$1, {
	ref,
	className: cn("text-sm text-muted-foreground", className),
	...props
}));
DialogDescription.displayName = DialogDescription$1.displayName;
//#endregion
export { DialogHeader as a, useConsent as c, DialogFooter as i, DialogContent as n, DialogTitle as o, DialogDescription as r, Label as s, Dialog as t };
