import { o as __toESM } from "./_runtime.mjs";
import { t as ssrPageStub } from "./_ssr/ssr-page-stub-Bms0U3hr.mjs";
import { t as require_react } from "./_libs/react.mjs";
import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { t as Link$1 } from "./_ssr/router-compat-C2yEE0AY.mjs";
import { t as ArrowLeft } from "./_libs/lucide-react3.mjs";
import { t as RefreshCw } from "./_libs/lucide-react36.mjs";
import { t as TriangleAlert } from "./_libs/lucide-react46.mjs";
import { t as Button } from "./_ssr/button-BWWUDsO-.mjs";
import { t as currentStorePathname } from "./_ssr/storeShortPath-BjoYgjUT.mjs";
import { t as captureException } from "./_libs/sentry__core.mjs";
import { r as recoverFromChunkError, t as isChunkLoadError } from "./_ssr/chunkRecovery-D7xbsMWj.mjs";
import { t as C } from "./_libs/react-error-boundary.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_productId-DnuJGR22.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function getWorkspaceSlug(fallback) {
	if (fallback) return fallback;
	return currentStorePathname().match(/^\/store\/([^/]+)/)?.[1] || "";
}
function StoreErrorFallback({ error, resetErrorBoundary, variant, workspaceSlug }) {
	if (variant === "section") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "my-6 border-y py-6 text-center",
		role: "alert",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "mx-auto h-6 w-6 text-muted-foreground" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm font-medium text-foreground",
				children: "Não foi possível apresentar esta secção"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				size: "sm",
				onClick: isChunkLoadError(error) ? () => void recoverFromChunkError(true) : resetErrorBoundary,
				className: "mt-2 gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), "Tentar novamente"]
			})
		]
	});
	const slug = getWorkspaceSlug(workspaceSlug);
	const chunkError = isChunkLoadError(error);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "flex min-h-screen items-center justify-center bg-background px-6",
		role: "alert",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "mx-auto h-10 w-10 text-destructive" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-4 text-xl font-semibold text-foreground",
					children: "Não foi possível abrir esta página"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: chunkError ? "Foi publicada uma versão nova da loja. Toque em Atualizar para carregar a versão mais recente." : "Ocorreu um problema temporário ao apresentar o produto. Tente novamente."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap justify-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: chunkError ? () => void recoverFromChunkError(true) : resetErrorBoundary,
						className: "gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-4 w-4" }), chunkError ? "Atualizar" : "Tentar novamente"]
					}), slug && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						variant: "outline",
						className: "gap-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
							to: `/store/${slug}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" }), "Voltar à loja"]
						})
					})]
				}),
				false
			]
		})
	});
}
function StoreErrorBoundary({ children, variant = "page", workspaceSlug }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(C, {
		fallbackRender: (props) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StoreErrorFallback, {
			...props,
			variant,
			workspaceSlug
		}),
		onError: (error, info) => {
			if (isChunkLoadError(error)) recoverFromChunkError();
			captureException(error, {
				tags: {
					surface: "public-store",
					boundary: variant
				},
				extra: { componentStack: info.componentStack }
			});
		},
		onReset: () => window.location.reload(),
		children
	});
}
var StoreProductPage = (0, import_react.lazy)(() => ssrPageStub);
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StoreErrorBoundary, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StoreProductPage, {}) });
}
//#endregion
export { RouteComponent as component };
