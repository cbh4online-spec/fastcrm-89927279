import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { r as Navigate, s as useParams$1 } from "./_ssr/router-compat-C2yEE0AY.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_pageSlug-iTQVQzIF.js
var import_jsx_runtime = require_jsx_runtime();
function LandingPageAliasRedirect() {
	const { workspaceSlug, pageSlug } = useParams$1();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: `/p/${workspaceSlug}/${pageSlug}${window.location.search}`,
		replace: true
	});
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LandingPageAliasRedirect, {});
}
//#endregion
export { RouteComponent as component };
