import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1, r as Navigate } from "./router-compat-C2yEE0AY.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/pricing-yNy6b5eU.js
var import_jsx_runtime = require_jsx_runtime();
/** /pricing foi substituída por /precos; mantém ?ref= dos afiliados e o #. */
function PricingRedirect() {
	const { search, hash } = useLocation$1();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: `/precos${search}${hash}`,
		replace: true
	});
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PricingRedirect, {});
}
//#endregion
export { RouteComponent as component };
