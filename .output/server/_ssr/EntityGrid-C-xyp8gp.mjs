import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as ArrowRight } from "../_libs/lucide-react4.mjs";
import { t as Eye } from "../_libs/lucide-react25.mjs";
import { i as CardHeader, n as CardContent, t as Card } from "./card-Duu4acoD.mjs";
import { t as Badge } from "./badge-DNW3ANd3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/EntityGrid-C-xyp8gp.js
var import_jsx_runtime = require_jsx_runtime();
var intentLabels = {
	informational: {
		label: "Informativo",
		variant: "secondary"
	},
	commercial: {
		label: "Comercial",
		variant: "default"
	},
	transactional: {
		label: "Transacional",
		variant: "outline"
	}
};
var typeRoutes = {
	keyword: "keywords",
	template: "templates",
	category: "categories",
	tool: "tools",
	glossary: "glossary",
	guide: "guides",
	blog: "blog",
	profile: "profiles"
};
function EntityCard({ entity }) {
	const intent = entity.intent ? intentLabels[entity.intent] : null;
	const route = typeRoutes[entity.entity_type];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		className: "group hover:shadow-md transition-shadow",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
			to: `/${route}/${entity.slug}`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, {
				className: "pb-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-semibold text-lg line-clamp-2 group-hover:text-primary transition-colors",
						children: entity.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-1" })]
				}), intent && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
					variant: intent.variant,
					className: "w-fit",
					children: intent.label
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { children: [entity.tldr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground line-clamp-3 mb-4",
				children: entity.tldr
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1 text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3 w-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [entity.views_count.toLocaleString("pt-PT"), " visualizações"] })]
			})] })]
		})
	});
}
function EntityGrid({ entities, isLoading }) {
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid gap-6 md:grid-cols-2 lg:grid-cols-3",
		children: Array.from({ length: 6 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-48 rounded-lg bg-muted animate-pulse" }, i))
	});
	if (!entities?.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "text-center py-12",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-muted-foreground",
			children: "Nenhum resultado encontrado."
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid gap-6 md:grid-cols-2 lg:grid-cols-3",
		children: entities.map((entity) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EntityCard, { entity }, entity.id))
	});
}
//#endregion
export { EntityGrid as t };
