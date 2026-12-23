import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react32.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/PartnerLoadingScreen-B7PtNGjt.js
var import_jsx_runtime = require_jsx_runtime();
/**
* Estado de carregamento partilhado por todo o Partner Center.
* Garante consistência visual entre:
*  - Suspense fallback dos chunks lazy
*  - Verificação inicial de sessão (PartnerAuthProvider)
*  - Resolução de workspace na PartnerLoginPage
*
* Evita ecrãs brancos e spinners desalinhados entre páginas.
*/
function PartnerLoadingScreen({ message = "A carregar o Partner Center…", inline = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: (inline ? "min-h-[40vh]" : "min-h-screen") + " flex items-center justify-center bg-gradient-to-br from-background via-background to-muted/20",
		role: "status",
		"aria-live": "polite",
		"aria-busy": "true",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-center gap-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
				className: "h-8 w-8 animate-spin text-primary",
				"aria-hidden": "true"
			}), message ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: message
			}) : null]
		})
	});
}
//#endregion
export { PartnerLoadingScreen as t };
