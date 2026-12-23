import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as ChevronLeft } from "../_libs/lucide-react14.mjs";
import { t as ChevronRight } from "../_libs/lucide-react15.mjs";
import { t as Funnel } from "../_libs/lucide-react27.mjs";
import { t as Search } from "../_libs/lucide-react39.mjs";
import { t as X } from "../_libs/lucide-react48.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { t as Input } from "./input-BtL2Ogkt.mjs";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-au6wjjTE.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/Pagination-DMjopMtf.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function EntityFilters({ onSearch, onIntentFilter, showIntentFilter = true, placeholder = "Pesquisar..." }) {
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [intent, setIntent] = (0, import_react.useState)("all");
	const handleSearch = (value) => {
		setSearchQuery(value);
		onSearch?.(value);
	};
	const handleIntentChange = (value) => {
		setIntent(value);
		onIntentFilter?.(value === "all" ? null : value);
	};
	const clearFilters = () => {
		setSearchQuery("");
		setIntent("all");
		onSearch?.("");
		onIntentFilter?.(null);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col sm:flex-row gap-4 mb-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
					placeholder,
					value: searchQuery,
					onChange: (e) => handleSearch(e.target.value),
					className: "pl-9"
				})]
			}),
			showIntentFilter && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
				value: intent,
				onValueChange: handleIntentChange,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectTrigger, {
					className: "w-full sm:w-[180px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Funnel, { className: "h-4 w-4 mr-2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Filtrar por tipo" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
						value: "all",
						children: "Todos os tipos"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
						value: "informational",
						children: "Informativo"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
						value: "commercial",
						children: "Comercial"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
						value: "transactional",
						children: "Transacional"
					})
				] })]
			}),
			(searchQuery || intent !== "all") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				size: "icon",
				onClick: clearFilters,
				className: "shrink-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "sr-only",
					children: "Limpar filtros"
				})]
			})
		]
	});
}
function Pagination({ currentPage, totalPages, onPageChange }) {
	if (totalPages <= 1) return null;
	const pages = [];
	const maxVisiblePages = 5;
	let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
	const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
	if (endPage - startPage + 1 < maxVisiblePages) startPage = Math.max(1, endPage - maxVisiblePages + 1);
	for (let i = startPage; i <= endPage; i++) pages.push(i);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center justify-center gap-2 mt-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "icon",
				onClick: () => onPageChange(currentPage - 1),
				disabled: currentPage === 1,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "sr-only",
					children: "Página anterior"
				})]
			}),
			startPage > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: currentPage === 1 ? "default" : "outline",
				size: "sm",
				onClick: () => onPageChange(1),
				children: "1"
			}), startPage > 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted-foreground px-2",
				children: "..."
			})] }),
			pages.map((page) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: currentPage === page ? "default" : "outline",
				size: "sm",
				onClick: () => onPageChange(page),
				children: page
			}, page)),
			endPage < totalPages && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [endPage < totalPages - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted-foreground px-2",
				children: "..."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: currentPage === totalPages ? "default" : "outline",
				size: "sm",
				onClick: () => onPageChange(totalPages),
				children: totalPages
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "icon",
				onClick: () => onPageChange(currentPage + 1),
				disabled: currentPage === totalPages,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "sr-only",
					children: "Próxima página"
				})]
			})
		]
	});
}
//#endregion
export { Pagination as n, EntityFilters as t };
