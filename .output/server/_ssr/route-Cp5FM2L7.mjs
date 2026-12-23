import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { i as Outlet$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as PartnerLoadingScreen } from "./PartnerLoadingScreen-B7PtNGjt.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/route-Cp5FM2L7.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Wrapper de Suspense apenas para o conteúdo das rotas autenticadas.
*
* Fica DENTRO do `PartnerProtectedLayout`, abaixo do header/nav, para que
* o lazy-load de uma nova página só substitua o conteúdo principal —
* o chrome do portal (header, branding, cart badge) permanece montado.
*/
function PartnerSuspenseOutlet() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
		fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartnerLoadingScreen, {
			message: "A carregar…",
			inline: true
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet$1, {})
	});
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartnerSuspenseOutlet, {});
}
//#endregion
export { RouteComponent as component };
