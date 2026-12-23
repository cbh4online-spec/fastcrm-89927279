import { o as __toESM } from "../_runtime.mjs";
import { t as ssrPageStub } from "./ssr-page-stub-Bms0U3hr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as DashboardLayout } from "./DashboardLayout-CbFU6Aj9.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/recovery-metrics-D6fAlYE9.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var RecoveryMetricsPage = (0, import_react.lazy)(() => ssrPageStub);
/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
var shell = (children) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DashboardLayout, { children });
function RouteComponent() {
	return shell(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RecoveryMetricsPage, {}));
}
//#endregion
export { RouteComponent as component };
