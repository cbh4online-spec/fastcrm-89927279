import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1 } from "./router-compat-C2yEE0AY.mjs";
import { n as SEOPublicLayout, t as SEOHead } from "./SEOPublicLayout-COJOwsyU.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/LegalPageLayout-D7n_-lBJ.js
var import_jsx_runtime = require_jsx_runtime();
function LegalPageLayout({ title, description, lastUpdated, children }) {
	const { pathname } = useLocation$1();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SEOPublicLayout, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHead, {
		title,
		description,
		canonicalUrl: `https://fastcrm.metodopare.ai${pathname.replace(/\/$/, "")}`
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "container max-w-4xl py-12 md:py-16",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "mb-10",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-3xl md:text-4xl font-bold tracking-tight",
				children: title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-muted-foreground mt-3",
				children: ["Última atualização: ", lastUpdated]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "prose prose-slate dark:prose-invert max-w-none space-y-8",
			children
		})]
	})] });
}
//#endregion
export { LegalPageLayout as t };
