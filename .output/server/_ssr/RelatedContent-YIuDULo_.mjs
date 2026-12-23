import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as ArrowRight } from "../_libs/lucide-react4.mjs";
import { t as FileText } from "../_libs/lucide-react26.mjs";
import { n as CardContent, t as Card } from "./card-Duu4acoD.mjs";
import { t as useRelatedEntities } from "./useSEOEntity-CubdeNUa.mjs";
import { n as Skeleton } from "./PageSkeleton-BM11K8aP.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/RelatedContent-YIuDULo_.js
var import_jsx_runtime = require_jsx_runtime();
function ContentSections({ sections }) {
	if (!sections?.length) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-8",
		children: sections.map((section) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "prose prose-slate dark:prose-invert max-w-none",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-xl font-semibold mb-4",
					children: section.heading
				}),
				section.type === "text" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-muted-foreground leading-relaxed",
					dangerouslySetInnerHTML: { __html: section.content }
				}),
				section.type === "list" && section.items && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "list-disc pl-6 space-y-2 text-muted-foreground",
					children: section.items.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: item }, index))
				}),
				section.type === "steps" && section.items && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
					className: "list-decimal pl-6 space-y-4",
					children: section.items.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "pl-2 text-muted-foreground",
						children: item
					}, index))
				}),
				section.type === "comparison" && section.items && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid md:grid-cols-2 gap-4",
					children: section.items.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-4 rounded-lg border bg-muted/50",
						children: item
					}, index))
				}),
				section.type === "code" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
					className: "p-4 rounded-lg bg-muted overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
						className: "text-sm",
						children: section.content
					})
				})
			]
		}, section.id))
	});
}
function RelatedContent({ entityType, currentSlug, title = "Conteúdo Relacionado", limit = 5, className = "" }) {
	const { data: related, isLoading } = useRelatedEntities(entityType, currentSlug, limit);
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
			className: "text-lg font-semibold mb-4",
			children: title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-3",
			children: Array.from({ length: 3 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-20 w-full" }, i))
		})]
	});
	if (!related || related.length === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
			className: "text-lg font-semibold mb-4 flex items-center gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-5 h-5 text-primary" }), title]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-3",
			children: related.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
				to: `/${item.entity_type}s/${item.slug}`,
				className: "block group",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					className: "hover:border-primary/50 transition-colors",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
						className: "p-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex-1 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									className: "font-medium group-hover:text-primary transition-colors line-clamp-1",
									children: item.title
								}), item.tldr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted-foreground mt-1 line-clamp-2",
									children: item.tldr
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-1" })]
						})
					})
				})
			}, item.id))
		})]
	});
}
//#endregion
export { RelatedContent as n, ContentSections as t };
