import { o as __toESM } from "../_runtime.mjs";
import { t as ssrPageStub } from "./ssr-page-stub-Bms0U3hr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as PartnerLoadingScreen } from "./PartnerLoadingScreen-B7PtNGjt.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/login-CTNDf_R8.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var PartnerLoginPage = (0, import_react.lazy)(() => ssrPageStub);
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
		fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartnerLoadingScreen, { message: "A preparar o portal…" }),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartnerLoginPage, {})
	});
}
//#endregion
export { RouteComponent as component };
