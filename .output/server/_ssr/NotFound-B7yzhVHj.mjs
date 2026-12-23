import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1, t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as ArrowLeft } from "../_libs/lucide-react3.mjs";
import { t as House } from "../_libs/lucide-react29.mjs";
import { t as LayoutDashboard } from "../_libs/lucide-react30.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { t as Helmet } from "../_libs/react-helmet-async~keyword-ideas-CvhqE4nW~_slug-Ccb-okN7~_slug-BuYDwnkP~_slug-CyQEoeA~l1u89aqd+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/NotFound-B7yzhVHj.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var NotFound = () => {
	const location = useLocation$1();
	(0, import_react.useEffect)(() => {
		console.warn("404:", location.pathname);
	}, [location.pathname]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-screen items-center justify-center bg-muted",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Helmet, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("title", { children: "Página não encontrada | FastCRM" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			name: "robots",
			content: "noindex"
		})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "text-center max-w-md px-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mb-4 text-6xl font-bold text-primary",
					children: "404"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mb-2 text-xl font-medium",
					children: "Página não encontrada"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mb-6 text-muted-foreground",
					children: [
						"A rota ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
							className: "bg-muted-foreground/10 px-2 py-1 rounded-xs text-sm",
							children: location.pathname
						}),
						" não existe."
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row gap-3 justify-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						variant: "default",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
							to: "/",
							className: "gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "h-4 w-4" }), "Página Inicial"]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						variant: "outline",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
							to: "/dashboard",
							className: "gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutDashboard, { className: "h-4 w-4" }), "Já tenho conta"]
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "ghost",
					className: "mt-4 text-muted-foreground",
					onClick: () => window.history.back(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4 mr-2" }), "Voltar"]
				})
			]
		})]
	});
};
//#endregion
export { NotFound as t };
