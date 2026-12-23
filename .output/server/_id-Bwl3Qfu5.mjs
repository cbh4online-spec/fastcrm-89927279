import { o as __toESM } from "./_runtime.mjs";
import { t as ssrPageStub } from "./_ssr/ssr-page-stub-Bms0U3hr.mjs";
import { t as require_react } from "./_libs/react.mjs";
import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { t as CapabilityGuard } from "./_ssr/CapabilityGuard-BMNd8yTV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_id-Bwl3Qfu5.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var SecurityMaintenanceVisitDetailPage = (0, import_react.lazy)(() => ssrPageStub);
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CapabilityGuard, {
		need: "security.access",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SecurityMaintenanceVisitDetailPage, {})
	});
}
//#endregion
export { RouteComponent as component };
