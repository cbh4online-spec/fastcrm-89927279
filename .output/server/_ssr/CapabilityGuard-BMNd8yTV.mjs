import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as ShieldAlert } from "../_libs/lucide-react41.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { n as useCapability, t as CAPABILITY_LABELS } from "./useCapability-DGzDZBof.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/CapabilityGuard-BMNd8yTV.js
var import_jsx_runtime = require_jsx_runtime();
function AccessDenied({ capability, title = "Acesso restrito", description }) {
	const capLabel = capability ? CAPABILITY_LABELS[capability] : null;
	const msg = description ?? (capLabel ? `Esta área requer a permissão "${capLabel}". Pede a um administrador do workspace para te conceder acesso.` : "Não tens permissão para aceder a esta área. Contacta um administrador do workspace.");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-[60vh] items-center justify-center p-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md rounded-lg border bg-card p-8 text-center shadow-xs",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, {
						className: "h-6 w-6 text-destructive",
						"aria-hidden": "true"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold text-foreground",
					children: title
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: msg
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6 flex justify-center gap-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						variant: "default",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
							to: "/dashboard",
							children: "Voltar ao dashboard"
						})
					})
				})
			]
		})
	});
}
/**
* Bloqueia a renderização dos filhos se o utilizador não tiver a capability.
* Super admins fazem bypass automático via `useCapability`.
*/
function CapabilityGuard({ need, children, fallback }) {
	if (useCapability(need)) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: fallback ?? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccessDenied, { capability: need }) });
}
//#endregion
export { CapabilityGuard as t };
