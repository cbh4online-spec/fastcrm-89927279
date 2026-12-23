import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { r as Navigate, s as useParams$1 } from "./_ssr/router-compat-C2yEE0AY.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_workspaceSlug-BgucFNBx.js
var import_jsx_runtime = require_jsx_runtime();
function C2CRedirectToMarketplace() {
	const { workspaceSlug, "*": legacySplat, _splat } = useParams$1();
	const rest = _splat ?? legacySplat;
	const suffix = rest ? `/${rest}` : "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: `/marketplace/${workspaceSlug}${suffix}${window.location.search}`,
		replace: true
	});
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(C2CRedirectToMarketplace, {});
}
//#endregion
export { RouteComponent as component };
