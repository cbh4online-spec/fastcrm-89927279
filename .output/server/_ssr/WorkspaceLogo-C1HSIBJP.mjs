import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { o as Building2 } from "../_libs/lucide-react8.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/WorkspaceLogo-C1HSIBJP.js
var import_jsx_runtime = require_jsx_runtime();
var sizeClasses = {
	xs: "w-5 h-5",
	sm: "w-6 h-6",
	md: "w-8 h-8",
	lg: "w-10 h-10",
	xl: "w-12 h-12"
};
var textSizeClasses = {
	xs: "text-[8px]",
	sm: "text-[10px]",
	md: "text-xs",
	lg: "text-sm",
	xl: "text-base"
};
var iconSizeClasses = {
	xs: "w-3 h-3",
	sm: "w-3.5 h-3.5",
	md: "w-4 h-4",
	lg: "w-5 h-5",
	xl: "w-6 h-6"
};
function WorkspaceLogo({ logoUrl, workspaceName, size = "md", className, variant = "default" }) {
	const initials = workspaceName?.split(" ").map((word) => word[0]).join("").toUpperCase().slice(0, 2) || "WS";
	if (logoUrl) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: logoUrl,
		alt: workspaceName || "Workspace",
		className: cn(sizeClasses[size], "rounded-lg object-contain shrink-0", className)
	});
	const baseClasses = cn(sizeClasses[size], "rounded-lg flex items-center justify-center shrink-0", className);
	if (variant === "sidebar") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn(baseClasses, "bg-gradient-to-br from-primary to-violet-600 shadow-lg shadow-primary/25"),
		children: workspaceName ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: cn("font-bold text-white", textSizeClasses[size]),
			children: initials
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: cn("text-white", iconSizeClasses[size]) })
	});
	if (variant === "portal") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn(baseClasses, "bg-primary"),
		children: workspaceName ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: cn("font-bold text-primary-foreground", textSizeClasses[size]),
			children: initials
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: cn("text-primary-foreground", iconSizeClasses[size]) })
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn(baseClasses, "bg-primary/10"),
		children: workspaceName ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: cn("font-bold text-primary", textSizeClasses[size]),
			children: initials
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: cn("text-primary", iconSizeClasses[size]) })
	});
}
//#endregion
export { WorkspaceLogo as t };
