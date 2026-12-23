import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react32.mjs";
import { t as Lock } from "../_libs/lucide-react33.mjs";
import { t as Sparkles } from "../_libs/lucide-react43.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { t as Card } from "./card-Duu4acoD.mjs";
import { t as Textarea } from "./textarea-Bxp5LtUN.mjs";
import { r as useTracking } from "./Breadcrumbs-DHgG8JxV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ToolWidget-BZI8xEnr.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ToolWidget({ toolId, toolName, placeholder = "Introduza o seu texto aqui...", maxInputLength = 500, showPreview = true, className = "" }) {
	const [input, setInput] = (0, import_react.useState)("");
	const [result, setResult] = (0, import_react.useState)(null);
	const [isLoading, setIsLoading] = (0, import_react.useState)(false);
	const { trackToolRunStarted, trackToolRunCompleted, trackCTAClick } = useTracking();
	const handleRun = async () => {
		if (!input.trim()) return;
		setIsLoading(true);
		trackToolRunStarted({
			tool_name: toolId,
			input_type: "text"
		});
		try {
			await new Promise((resolve) => setTimeout(resolve, 1500));
			const mockResult = `Resultado de exemplo para "${input.slice(0, 50)}..."`;
			setResult(mockResult);
			trackToolRunCompleted({
				tool_name: toolId,
				result_type: "preview"
			});
		} catch (error) {
			console.error("Tool run failed:", error);
		} finally {
			setIsLoading(false);
		}
	};
	const handleCTAClick = () => {
		trackCTAClick({
			cta_type: "signup",
			placement: "inline",
			page_type: "tool",
			entity_slug: toolId
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		className: `p-6 bg-gradient-to-br from-primary/5 to-transparent border-primary/20 ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2 mb-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-5 h-5 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
				className: "font-semibold",
				children: ["Experimenta agora: ", toolName]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
					value: input,
					onChange: (e) => setInput(e.target.value.slice(0, maxInputLength)),
					placeholder,
					className: "min-h-[100px] resize-none"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted-foreground mt-1 text-right",
					children: [
						input.length,
						"/",
						maxInputLength
					]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					onClick: handleRun,
					disabled: isLoading || !input.trim(),
					className: "w-full gap-2",
					children: isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }), "A processar..."] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4" }), "Gerar resultado"] })
				}),
				result && showPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 p-4 bg-muted/50 rounded-lg",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between mb-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-medium",
								children: "Resultado (preview)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted-foreground",
								children: "Limitado"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm",
							children: result
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 p-3 bg-background rounded-xs border border-dashed flex items-center gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4 text-muted-foreground shrink-0" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-medium",
										children: "Quer o resultado completo?"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground",
										children: "Crie uma conta gratuita para desbloquear."
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
									to: "/auth",
									onClick: handleCTAClick,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										children: "Criar conta"
									})
								})
							]
						})
					]
				})
			]
		})]
	});
}
//#endregion
export { ToolWidget as t };
