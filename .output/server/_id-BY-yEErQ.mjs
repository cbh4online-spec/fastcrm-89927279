import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { r as Navigate, s as useParams$1 } from "./_ssr/router-compat-C2yEE0AY.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_id-BY-yEErQ.js
var import_jsx_runtime = require_jsx_runtime();
/** Links antigos /dashboard/products/:id abrem o catálogo com a ficha aberta. */
function ProductIdRedirect() {
	const { id } = useParams$1();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: id ? `/dashboard/products?product=${encodeURIComponent(id)}` : "/dashboard/products",
		replace: true
	});
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductIdRedirect, {});
}
//#endregion
export { RouteComponent as component };
