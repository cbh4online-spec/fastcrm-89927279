import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { r as Navigate } from "./router-compat-C2yEE0AY.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react32.mjs";
import { t as ShieldAlert } from "../_libs/lucide-react41.mjs";
import { n as useAuth } from "./AuthContext-k7f1-yoO.mjs";
import { t as useUserRole } from "./useUserRole-D2TQUlSy.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/RequireSuperAdmin-Bpi90XGX.js
var import_jsx_runtime = require_jsx_runtime();
/**
* Guard para rotas /super-admin-v2/*. Bloqueia acesso a:
* - utilizadores não autenticados (redireciona /login)
* - utilizadores sem role super_admin (mostra ecrã "Acesso restrito")
*
* Componente puramente client-side — a proteção real continua a ser feita
* pelas RLS policies do Supabase. Este wrapper apenas evita render/queries
* desnecessárias e dá feedback visual ao utilizador.
*/
function RequireSuperAdmin({ children }) {
	const { user, loading: authLoading } = useAuth();
	const { isSuperAdmin, isLoading: roleLoading } = useUserRole();
	if (authLoading || roleLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid h-screen place-items-center bg-slate-50",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-8 w-8 animate-spin text-slate-400" })
	});
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: "/login",
		replace: true
	});
	if (!isSuperAdmin) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid h-screen place-items-center bg-slate-50 p-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-rose-50",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "h-6 w-6 text-rose-600" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-lg font-semibold text-slate-900",
					children: "Acesso restrito"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-slate-500",
					children: "Esta área está reservada a Super Administradores do FastCRM."
				})
			]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
//#endregion
export { RequireSuperAdmin as t };
