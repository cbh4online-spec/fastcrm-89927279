import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { n as useWorkspace } from "./WorkspaceContext-BihcQClV.mjs";
import { n as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { t as useMutation } from "../_libs/tanstack__react-query2.mjs";
import { t as toast } from "../_libs/sonner.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ActivityProfileContext-BI8I5Z3m.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function parseActivityProfile(data) {
	return {
		id: data.id,
		workspace_id: data.workspace_id,
		code: data.code,
		name: data.name,
		description: data.description,
		profile_type: data.profile_type,
		icon: data.icon || "Briefcase",
		color: data.color || "#6366f1",
		is_system: data.is_system ?? false,
		is_active: data.is_active ?? true,
		visible_fields: data.visible_fields || {},
		hidden_fields: data.hidden_fields || {},
		active_modules: Array.isArray(data.active_modules) ? data.active_modules : [],
		module_settings: data.module_settings || {},
		custom_fields_config: Array.isArray(data.custom_fields_config) ? data.custom_fields_config : [],
		automation_triggers: Array.isArray(data.automation_triggers) ? data.automation_triggers : [],
		kpi_config: Array.isArray(data.kpi_config) ? data.kpi_config : [],
		ai_context: data.ai_context || {
			terminology: {},
			focus_areas: []
		},
		ai_suggestions_enabled: data.ai_suggestions_enabled ?? true,
		created_at: data.created_at,
		updated_at: data.updated_at,
		created_by: data.created_by
	};
}
function useActivityProfiles() {
	const { currentWorkspace } = useWorkspace();
	const workspaceId = currentWorkspace?.id;
	return useQuery({
		queryKey: ["activity-profiles", workspaceId],
		queryFn: async () => {
			if (!workspaceId) return [];
			const { data, error } = await supabase.from("activity_profiles").select("*").eq("workspace_id", workspaceId).eq("is_active", true).order("is_system", { ascending: false }).order("name");
			if (error) {
				console.error("Error fetching activity profiles:", error);
				throw error;
			}
			return (data || []).map(parseActivityProfile);
		},
		enabled: !!workspaceId
	});
}
function useInitializeActivityProfiles() {
	const queryClient = useQueryClient();
	const { currentWorkspace } = useWorkspace();
	return useMutation({
		mutationFn: async () => {
			if (!currentWorkspace?.id) throw new Error("No workspace selected");
			const { data: existing } = await supabase.from("activity_profiles").select("id").eq("workspace_id", currentWorkspace.id).limit(1);
			if (existing && existing.length > 0) return { alreadyExists: true };
			const { error } = await supabase.rpc("initialize_workspace_activity_profiles", {
				p_workspace_id: currentWorkspace.id,
				p_created_by: null
			});
			if (error) throw error;
			return { alreadyExists: false };
		},
		onSuccess: (result) => {
			queryClient.invalidateQueries({ queryKey: ["activity-profiles", currentWorkspace?.id] });
			if (!result.alreadyExists) toast.success("Perfis de atividade inicializados");
		},
		onError: (error) => {
			console.error("Error initializing profiles:", error);
			toast.error("Erro ao inicializar perfis");
		}
	});
}
var ActivityProfileContext = (0, import_react.createContext)(null);
function ActivityProfileProvider({ children }) {
	const currentWorkspace = useWorkspace()?.currentWorkspace;
	const { data: profiles = [], isLoading } = useActivityProfiles();
	const initMutation = useInitializeActivityProfiles();
	const [defaultProfile, setDefaultProfile] = (0, import_react.useState)(null);
	const [currentEntityProfile, setCurrentEntityProfile] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		async function fetchDefaultProfile() {
			if (!currentWorkspace?.id || profiles.length === 0) {
				setDefaultProfile(null);
				return;
			}
			const { data: workspace } = await supabase.from("workspaces").select("default_activity_profile_id").eq("id", currentWorkspace.id).single();
			if (workspace?.default_activity_profile_id) {
				const profile = profiles.find((p) => p.id === workspace.default_activity_profile_id);
				setDefaultProfile(profile || null);
			} else {
				const genericProfile = profiles.find((p) => p.code === "generico");
				setDefaultProfile(genericProfile || profiles[0] || null);
			}
		}
		fetchDefaultProfile();
	}, [currentWorkspace?.id, profiles]);
	const getProfileByCode = (code) => {
		return profiles.find((p) => p.code === code);
	};
	const getProfileByType = (type) => {
		return profiles.find((p) => p.profile_type === type);
	};
	const activeProfile = currentEntityProfile || defaultProfile;
	const isModuleActive = (module) => {
		if (!activeProfile) return true;
		return activeProfile.active_modules.includes(module);
	};
	const isFieldVisible = (entityType, fieldName) => {
		if (!activeProfile) return true;
		const entityKey = entityType === "contact" ? "contacts" : entityType === "company" ? "companies" : "opportunities";
		if ((activeProfile.hidden_fields[entityKey] || []).includes(fieldName)) return false;
		const visibleFields = activeProfile.visible_fields[entityKey] || [];
		if (visibleFields.length > 0) return visibleFields.includes(fieldName);
		return true;
	};
	const getTerminology = (key) => {
		const defaults = {
			client: "cliente",
			deal: "oportunidade",
			product: "produto",
			meeting: "reunião"
		};
		if (!activeProfile) return defaults[key] || key;
		return activeProfile.ai_context.terminology?.[key] || defaults[key] || key;
	};
	const initializeProfiles = async () => {
		await initMutation.mutateAsync();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivityProfileContext.Provider, {
		value: {
			profiles,
			isLoading,
			defaultProfile,
			currentEntityProfile,
			setCurrentEntityProfile,
			getProfileByCode,
			getProfileByType,
			isModuleActive,
			isFieldVisible,
			getTerminology,
			initializeProfiles
		},
		children
	});
}
//#endregion
export { ActivityProfileProvider as t };
