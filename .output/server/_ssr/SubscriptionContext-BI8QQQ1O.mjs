import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as createClient } from "../_libs/supabase__supabase-js.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { n as useAuth } from "./AuthContext-k7f1-yoO.mjs";
import { n as useWorkspace } from "./WorkspaceContext-BihcQClV.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { t as toast } from "../_libs/sonner.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/SubscriptionContext-BI8QQQ1O.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var clientCache = /* @__PURE__ */ new Map();
function createDynamicClient(supabaseUrl, supabaseAnonKey) {
	const cacheKey = `${supabaseUrl}:${supabaseAnonKey}`;
	if (clientCache.has(cacheKey)) return clientCache.get(cacheKey);
	const client = createClient(supabaseUrl, supabaseAnonKey, { auth: {
		storage: localStorage,
		persistSession: true,
		autoRefreshToken: true
	} });
	clientCache.set(cacheKey, client);
	return client;
}
var WorkspaceInstanceContext = (0, import_react.createContext)(void 0);
function WorkspaceInstanceProvider({ children }) {
	const { user, session } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const [instanceData, setInstanceData] = (0, import_react.useState)(null);
	const [workspaceStatus, setWorkspaceStatus] = (0, import_react.useState)(null);
	const [workspaceClient, setWorkspaceClient] = (0, import_react.useState)(supabase);
	const [isLoading, setIsLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [controlPlaneConfig, setControlPlaneConfig] = (0, import_react.useState)(null);
	const [isUsingControlPlane, setIsUsingControlPlane] = (0, import_react.useState)(false);
	const hasResolved = (0, import_react.useRef)(false);
	const lastWorkspaceId = (0, import_react.useRef)(null);
	const fetchControlPlaneConfig = (0, import_react.useCallback)(async () => {
		try {
			const { data, error } = await supabase.from("admin_settings").select("value").eq("key", "control_plane").maybeSingle();
			if (error) {
				console.error("Error fetching control plane config:", error);
				return null;
			}
			if (data?.value) {
				const config = data.value;
				setControlPlaneConfig(config);
				return config;
			}
			return null;
		} catch (err) {
			console.error("Error fetching control plane config:", err);
			return null;
		}
	}, []);
	const callControlPlane = (0, import_react.useCallback)(async (config, workspaceId) => {
		if (!config.enabled || !config.url || !session?.access_token) return null;
		try {
			const response = await fetch(`${config.url}/resolve-workspace`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${session.access_token}`
				},
				body: JSON.stringify({ workspace_id: workspaceId })
			});
			if (!response.ok) {
				const errorText = await response.text();
				console.error("Control Plane error:", errorText);
				return {
					success: false,
					error: `Control Plane error: ${response.status}`
				};
			}
			return await response.json();
		} catch (err) {
			console.error("Error calling Control Plane:", err);
			return {
				success: false,
				error: "Failed to connect to Control Plane"
			};
		}
	}, [session?.access_token]);
	const fetchLocalInstance = (0, import_react.useCallback)(async (workspaceId) => {
		try {
			const { data, error } = await supabase.from("workspace_instances").select("*").eq("workspace_id", workspaceId).limit(1).maybeSingle();
			if (error) {
				console.error("Error fetching workspace instance:", error);
				return null;
			}
			return data;
		} catch (err) {
			console.error("Error fetching workspace instance:", err);
			return null;
		}
	}, []);
	const resolveWorkspaceInstance = (0, import_react.useCallback)(async () => {
		if (!currentWorkspace?.id) {
			setIsLoading(false);
			return;
		}
		if (!hasResolved.current) setIsLoading(true);
		setError(null);
		try {
			const config = controlPlaneConfig ?? await fetchControlPlaneConfig();
			if (config?.enabled && config?.url) {
				setIsUsingControlPlane(true);
				const cpResponse = await callControlPlane(config, currentWorkspace.id);
				if (cpResponse?.success && cpResponse.workspace) {
					const { workspace } = cpResponse;
					if (workspace.status === "suspended" || workspace.status === "inactive") {
						setWorkspaceStatus(workspace.status);
						setInstanceData(null);
						setWorkspaceClient(supabase);
						setIsLoading(false);
						return;
					}
					const client = createDynamicClient(workspace.supabase_url, workspace.supabase_anon_key);
					setInstanceData({
						id: workspace.id,
						workspace_id: currentWorkspace.id,
						supabase_url: workspace.supabase_url,
						supabase_anon_key: workspace.supabase_anon_key,
						status: workspace.status,
						metadata: workspace.metadata ?? {}
					});
					setWorkspaceStatus(workspace.status);
					setWorkspaceClient(client);
					setIsLoading(false);
					return;
				}
				if (cpResponse?.error) setError(cpResponse.error);
			}
			setIsUsingControlPlane(false);
			const localInstance = await fetchLocalInstance(currentWorkspace.id);
			if (localInstance) {
				if (localInstance.status === "suspended" || localInstance.status === "inactive") {
					setWorkspaceStatus(localInstance.status);
					setInstanceData(localInstance);
					setWorkspaceClient(supabase);
					setIsLoading(false);
					return;
				}
				const client = createDynamicClient(localInstance.supabase_url, localInstance.supabase_anon_key);
				setInstanceData(localInstance);
				setWorkspaceStatus(localInstance.status);
				setWorkspaceClient(client);
			} else {
				setInstanceData(null);
				setWorkspaceStatus("active");
				setWorkspaceClient(supabase);
			}
		} catch (err) {
			console.error("Error resolving workspace instance:", err);
			setError("Failed to resolve workspace configuration");
			setWorkspaceClient(supabase);
		} finally {
			hasResolved.current = true;
			setIsLoading(false);
		}
	}, [
		currentWorkspace?.id,
		controlPlaneConfig,
		fetchControlPlaneConfig,
		callControlPlane,
		fetchLocalInstance
	]);
	(0, import_react.useEffect)(() => {
		if (currentWorkspace?.id && currentWorkspace.id !== lastWorkspaceId.current) {
			hasResolved.current = false;
			lastWorkspaceId.current = currentWorkspace.id;
		}
	}, [currentWorkspace?.id]);
	(0, import_react.useEffect)(() => {
		let cancelled = false;
		if (user && currentWorkspace?.id) {
			const timeoutId = window.setTimeout(() => {
				if (cancelled || hasResolved.current) return;
				hasResolved.current = true;
				setWorkspaceStatus("active");
				setWorkspaceClient(supabase);
				setIsLoading(false);
				setError(null);
			}, 8e3);
			resolveWorkspaceInstance().finally(() => window.clearTimeout(timeoutId));
		} else {
			setIsLoading(false);
			setWorkspaceClient(supabase);
		}
		return () => {
			cancelled = true;
		};
	}, [
		user,
		currentWorkspace?.id,
		resolveWorkspaceInstance
	]);
	const refreshInstance = (0, import_react.useCallback)(async () => {
		await resolveWorkspaceInstance();
	}, [resolveWorkspaceInstance]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceInstanceContext.Provider, {
		value: {
			workspaceClient,
			mainClient: supabase,
			instanceData,
			workspaceStatus,
			isLoading,
			error,
			refreshInstance,
			isUsingControlPlane
		},
		children
	});
}
/** Igual a useWorkspaceInstance, mas devolve undefined fora do provider (componentes da barra de topo). */
function useOptionalWorkspaceInstance() {
	return (0, import_react.useContext)(WorkspaceInstanceContext);
}
function useWorkspaceInstance() {
	const context = (0, import_react.useContext)(WorkspaceInstanceContext);
	if (context === void 0) throw new Error("useWorkspaceInstance must be used within a WorkspaceInstanceProvider");
	return context;
}
var STARTER_LIMITS = {
	max_users: 3,
	max_workspaces: 1,
	dashboard_customization: false,
	sidebar_customization: false,
	user_layout_overrides: false,
	ai_suggestions: false,
	ai_insights: false,
	automation_custom_fields: false,
	max_automations: 5,
	multi_conditions: false,
	multi_actions: false,
	monthly_ai_calls: 0,
	templates: false,
	white_label: false,
	multi_pipeline: false,
	marketplace_access: false,
	api_access: false,
	advanced_roles: false,
	priority_support: false
};
var PLAN_INFO = {
	starter: {
		name: "Starter",
		price: 0,
		description: "For getting started",
		features: [
			"1-3 users",
			"CRM core (Objects + Inbox)",
			"Basic health score",
			"1 pipeline",
			"Up to 5 automations",
			"1 condition per rule",
			"1 action per rule"
		]
	},
	growth: {
		name: "Growth",
		price: 49,
		description: "For growing teams",
		features: [
			"Up to 10 users",
			"Multi-pipeline",
			"Up to 50 automations",
			"Multiple conditions (AND)",
			"Stage benchmarks",
			"Advanced automation templates",
			"Marketplace active",
			"AI suggestions & insights",
			"500 AI calls/month"
		]
	},
	scale: {
		name: "Scale",
		price: 149,
		description: "For scaling companies",
		features: [
			"Unlimited users",
			"Unlimited automations",
			"Multiple actions per rule",
			"Advanced Intelligence",
			"API access",
			"Advanced roles",
			"Priority support",
			"White-label branding",
			"5,000 AI calls/month"
		]
	}
};
var FEATURE_REQUIRED_PLAN = {
	max_users: "growth",
	max_workspaces: "scale",
	dashboard_customization: "growth",
	sidebar_customization: "growth",
	user_layout_overrides: "growth",
	ai_suggestions: "growth",
	ai_insights: "growth",
	automation_custom_fields: "growth",
	max_automations: "growth",
	multi_conditions: "growth",
	multi_actions: "scale",
	monthly_ai_calls: "growth",
	templates: "scale",
	white_label: "scale",
	multi_pipeline: "growth",
	marketplace_access: "growth",
	api_access: "scale",
	advanced_roles: "scale",
	priority_support: "scale"
};
var SubscriptionContext = (0, import_react.createContext)(void 0);
function SubscriptionProvider({ children }) {
	const { currentWorkspace } = useWorkspace();
	const { workspaceClient, isLoading: instanceLoading } = useWorkspaceInstance();
	const { user, session } = useAuth();
	const enabled = !!currentWorkspace?.id && !!session?.access_token && !instanceLoading;
	const subscriptionQuery = useQuery({
		queryKey: [
			"workspace-subscription",
			user?.id,
			currentWorkspace?.id
		],
		enabled,
		staleTime: 55e3,
		refetchInterval: enabled ? 6e4 : false,
		refetchOnWindowFocus: false,
		retry: false,
		queryFn: async ({ signal }) => {
			const timeout = new AbortController();
			const abort = () => timeout.abort();
			signal.addEventListener("abort", abort, { once: true });
			if (signal.aborted) abort();
			const timer = setTimeout(abort, 2e4);
			try {
				const { data, error } = await workspaceClient.functions.invoke("check-subscription", {
					body: { workspaceId: currentWorkspace.id },
					signal: timeout.signal
				});
				if (error) throw error;
				if (!data || data.internal_error || data.error) throw new Error("Não foi possível verificar a subscrição. Tente novamente.");
				return data;
			} finally {
				clearTimeout(timer);
				signal.removeEventListener("abort", abort);
			}
		}
	});
	const data = enabled ? subscriptionQuery.data : void 0;
	const state = {
		plan: data?.plan || "starter",
		limits: data?.limits || STARTER_LIMITS,
		subscribed: data?.subscribed || false,
		subscriptionEnd: data?.subscription_end || null,
		cancelAtPeriodEnd: data?.cancel_at_period_end || false,
		isLoading: instanceLoading || enabled && subscriptionQuery.isLoading,
		error: subscriptionQuery.error ? "Não foi possível verificar a subscrição. Tente novamente." : null
	};
	const checkSubscription = (0, import_react.useCallback)(async () => {
		if (enabled) await subscriptionQuery.refetch({ cancelRefetch: false });
	}, [enabled, subscriptionQuery.refetch]);
	const createCheckout = (0, import_react.useCallback)(async (plan) => {
		if (!currentWorkspace?.id || plan === "starter") return;
		try {
			const { data, error } = await workspaceClient.functions.invoke("create-checkout", { body: {
				plan,
				workspaceId: currentWorkspace.id
			} });
			if (error) throw error;
			if (data?.url) window.open(data.url, "_blank");
		} catch (error) {
			console.error("Error creating checkout:", error);
			toast.error("Error creating payment session");
		}
	}, [currentWorkspace?.id, workspaceClient]);
	const openCustomerPortal = (0, import_react.useCallback)(async () => {
		try {
			const { data, error } = await workspaceClient.functions.invoke("customer-portal");
			if (error) throw error;
			if (data?.url) window.open(data.url, "_blank");
		} catch (error) {
			console.error("Error opening customer portal:", error);
			toast.error("Error opening management portal");
		}
	}, [workspaceClient]);
	const canUseFeature = (0, import_react.useCallback)((feature) => {
		const value = state.limits[feature];
		if (typeof value === "boolean") return value;
		if (typeof value === "number") return value !== 0;
		return false;
	}, [state.limits]);
	const getUpgradeMessage = (0, import_react.useCallback)((feature) => {
		return `This feature requires the ${PLAN_INFO[FEATURE_REQUIRED_PLAN[feature]].name} plan or higher.`;
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SubscriptionContext.Provider, {
		value: {
			...state,
			checkSubscription,
			createCheckout,
			openCustomerPortal,
			canUseFeature,
			getUpgradeMessage
		},
		children
	});
}
function useSubscription() {
	const context = (0, import_react.useContext)(SubscriptionContext);
	if (context === void 0) throw new Error("useSubscription must be used within a SubscriptionProvider");
	return context;
}
//#endregion
export { useWorkspaceInstance as a, useSubscription as i, WorkspaceInstanceProvider as n, useOptionalWorkspaceInstance as r, SubscriptionProvider as t };
