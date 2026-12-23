import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1, r as Navigate } from "./router-compat-C2yEE0AY.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/new-BUFkjkJm.js
var import_jsx_runtime = require_jsx_runtime();
/** /dashboard/proposals/new abre a lista com o diálogo de criação (mantém parâmetros). */
function ProposalNewRedirect() {
	const { search } = useLocation$1();
	const params = new URLSearchParams(search);
	params.set("new", "1");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: `/dashboard/proposals?${params.toString()}`,
		replace: true
	});
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProposalNewRedirect, {});
}
//#endregion
export { RouteComponent as component };
