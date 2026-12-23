import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { n as useWorkspace } from "./WorkspaceContext-BihcQClV.mjs";
import { n as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { t as useMutation } from "../_libs/tanstack__react-query2.mjs";
import { t as toast } from "../_libs/sonner.mjs";
import { a as ScrollAreaViewport, i as ScrollAreaThumb, n as ScrollAreaCorner, r as ScrollAreaScrollbar, t as ScrollArea$1 } from "../_libs/radix-ui__react-scroll-area.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/scroll-area-CRQTb85L.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
async function fetchModules(workspaceId) {
	const { data: workspaceModules, error: modulesError } = await supabase.from("workspace_modules").select(`
      id, workspace_id, module_id, status, subscribed_at,
      trial_ends_at, current_period_start, current_period_end,
      cancel_at_period_end, settings
    `).eq("workspace_id", workspaceId).in("status", ["active", "trial"]);
	if (modulesError) throw modulesError;
	if (!workspaceModules || workspaceModules.length === 0) return [];
	const moduleIds = workspaceModules.map((m) => m.module_id);
	const { data: marketplaceModules } = await supabase.from("marketplace_modules").select("id, slug").in("id", moduleIds);
	const slugMap = new Map(marketplaceModules?.map((m) => [m.id, m.slug]) || []);
	return workspaceModules.map((m) => ({
		...m,
		module_slug: slugMap.get(m.module_id) || void 0
	}));
}
function useWorkspaceModules() {
	const { currentWorkspace } = useWorkspace();
	const queryClient = useQueryClient();
	const workspaceId = currentWorkspace?.id;
	const queryKey = ["workspace-modules", workspaceId ?? "none"];
	const { data: installedModules = [], isLoading, error: queryError } = useQuery({
		queryKey: ["workspace-modules", workspaceId ?? "none"],
		queryFn: () => fetchModules(workspaceId),
		enabled: !!workspaceId,
		staleTime: 3e5
	});
	const installedModuleIds = (0, import_react.useMemo)(() => installedModules.map((m) => m.module_slug).filter((s) => !!s), [installedModules]);
	const installMutation = useMutation({
		mutationFn: async (moduleSlug) => {
			if (!workspaceId) throw new Error("Nenhum workspace selecionado");
			const { data, error } = await supabase.functions.invoke("extension-provisioner", {
				body: {
					action: "enable",
					module_slug: moduleSlug
				},
				headers: { "X-Workspace-Id": workspaceId }
			});
			if (error) {
				const msg = data?.error || error.message || "Erro ao ativar extensão";
				throw new Error(msg);
			}
			if (data?.message === "Already enabled") {
				toast.info("Esta extensão já está ativa");
				return false;
			}
			if (data?.code === "payment_required" && data?.module_id) {
				toast.info(data.error || "O teste deste módulo terminou. Conclua o pagamento para continuar.");
				const { data: checkout, error: checkoutError } = await supabase.functions.invoke("module-checkout", { body: {
					moduleId: data.module_id,
					workspaceId,
					billing: "monthly"
				} });
				if (checkoutError || checkout?.error) throw new Error(checkout?.error || checkoutError?.message || "Erro ao abrir o pagamento");
				if (checkout?.url) window.open(checkout.url, "_blank");
				return false;
			}
			if (data?.action === "trial_started") {
				const ends = data.trial_ends_at ? new Date(data.trial_ends_at).toLocaleDateString("pt-PT", { timeZone: "Europe/Lisbon" }) : null;
				toast.success(ends ? `Teste grátis de 7 dias iniciado. Termina a ${ends}.` : "Teste grátis de 7 dias iniciado.");
				queryClient.invalidateQueries({ queryKey });
				queryClient.invalidateQueries({ queryKey: ["extension-manifests"] });
				queryClient.invalidateQueries({ queryKey: ["extension-audit-log"] });
				return false;
			}
			return true;
		},
		onSuccess: (installed) => {
			if (installed) {
				toast.success("Extensão ativada com sucesso!");
				queryClient.invalidateQueries({ queryKey });
				queryClient.invalidateQueries({ queryKey: ["extension-manifests"] });
				queryClient.invalidateQueries({ queryKey: ["extension-audit-log"] });
			}
		},
		onError: (err) => {
			toast.error(err.message || "Erro ao ativar extensão");
		}
	});
	const uninstallMutation = useMutation({
		mutationFn: async (moduleSlug) => {
			if (!workspaceId) throw new Error("Nenhum workspace selecionado");
			const { data, error } = await supabase.functions.invoke("extension-provisioner", {
				body: {
					action: "disable",
					module_slug: moduleSlug
				},
				headers: { "X-Workspace-Id": workspaceId }
			});
			if (error) {
				const msg = data?.error || error.message || "Erro ao desativar extensão";
				throw new Error(msg);
			}
		},
		onSuccess: () => {
			toast.success("Extensão desativada com sucesso!");
			queryClient.invalidateQueries({ queryKey });
			queryClient.invalidateQueries({ queryKey: ["extension-manifests"] });
			queryClient.invalidateQueries({ queryKey: ["extension-audit-log"] });
		},
		onError: (err) => {
			toast.error(err.message || "Erro ao desativar extensão");
		}
	});
	const installModule = (0, import_react.useCallback)(async (moduleSlug) => {
		try {
			return await installMutation.mutateAsync(moduleSlug);
		} catch {
			return false;
		}
	}, [installMutation]);
	const uninstallModule = (0, import_react.useCallback)(async (moduleSlug) => {
		try {
			await uninstallMutation.mutateAsync(moduleSlug);
			return true;
		} catch {
			return false;
		}
	}, [uninstallMutation]);
	const isModuleInstalled = (0, import_react.useCallback)((moduleSlug) => installedModuleIds.includes(moduleSlug), [installedModuleIds]);
	return {
		installedModules,
		installedModuleIds,
		isLoading,
		error: queryError ? queryError.message : null,
		installModule,
		uninstallModule,
		isModuleInstalled,
		isInstalling: installMutation.isPending,
		isUninstalling: uninstallMutation.isPending,
		refresh: () => queryClient.invalidateQueries({ queryKey })
	};
}
var ScrollArea = import_react.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ScrollArea$1, {
	ref,
	className: cn("relative overflow-hidden", className),
	...props,
	children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollAreaViewport, {
			className: "h-full w-full rounded-[inherit]",
			children
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollBar, {}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollAreaCorner, {})
	]
}));
ScrollArea.displayName = ScrollArea$1.displayName;
var ScrollBar = import_react.forwardRef(({ className, orientation = "vertical", ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollAreaScrollbar, {
	ref,
	orientation,
	className: cn("flex touch-none select-none transition-colors", orientation === "vertical" && "h-full w-2.5 border-l border-l-transparent p-[1px]", orientation === "horizontal" && "h-2.5 flex-col border-t border-t-transparent p-[1px]", className),
	...props,
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollAreaThumb, { className: "relative flex-1 rounded-full bg-border" })
}));
ScrollBar.displayName = ScrollAreaScrollbar.displayName;
//#endregion
export { useWorkspaceModules as n, ScrollArea as t };
