import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { n as useAuth } from "./AuthContext-k7f1-yoO.mjs";
import { t as emitKernelEvent } from "./kernelEmitter-By9blwFD.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/WorkspaceContext-BihcQClV.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var WorkspaceContext = (0, import_react.createContext)(void 0);
function WorkspaceProvider({ children }) {
	const { user } = useAuth();
	const [workspaces, setWorkspaces] = (0, import_react.useState)([]);
	const [currentWorkspace, setCurrentWorkspace] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [loadedUserId, setLoadedUserId] = (0, import_react.useState)(null);
	const [isSuperAdmin, setIsSuperAdmin] = (0, import_react.useState)(false);
	const fetchWorkspaces = async () => {
		if (!user) {
			setWorkspaces([]);
			setCurrentWorkspace(null);
			setLoadedUserId(null);
			setLoading(false);
			setIsSuperAdmin(false);
			return;
		}
		setLoading((prev) => workspaces.length === 0 ? true : prev);
		try {
			const { data: superAdminCheck } = await supabase.rpc("is_super_admin", { _user_id: user.id });
			const isAdmin = !!superAdminCheck;
			setIsSuperAdmin(isAdmin);
			let workspaceList = [];
			if (isAdmin) {
				const { data: allWorkspaces, error: wsError } = await supabase.from("workspaces").select("id, name, slug, created_at, logo_url, ui_mode").order("name");
				if (wsError) throw wsError;
				const { data: ownMemberships } = await supabase.from("workspace_members").select("workspace_id, role").eq("user_id", user.id);
				const ownMembershipMap = new Map((ownMemberships || []).map((m) => [m.workspace_id, m.role]));
				workspaceList = (allWorkspaces || []).map((ws) => ({
					id: ws.id,
					name: ws.name,
					slug: ws.slug,
					created_at: ws.created_at,
					role: ownMembershipMap.get(ws.id) || "agency",
					isAgencyManaged: !ownMembershipMap.has(ws.id),
					logo_url: ws.logo_url,
					ui_mode: ws.ui_mode ?? "auto"
				}));
			} else {
				const { data, error } = await supabase.from("workspace_members").select(`
            role,
            workspace:workspaces(id, name, slug, created_at, managed_by_workspace_id, logo_url, ui_mode)
          `).eq("user_id", user.id);
				if (error) throw error;
				const ownWorkspacesList = (data || []).filter((item) => item.workspace).map((item) => ({
					id: item.workspace.id,
					name: item.workspace.name,
					slug: item.workspace.slug,
					role: item.role,
					created_at: item.workspace.created_at,
					isAgencyManaged: false,
					logo_url: item.workspace.logo_url,
					ui_mode: item.workspace.ui_mode ?? "auto"
				}));
				const userAgencyWorkspaceIds = ownWorkspacesList.filter((ws) => ws.role === "owner" || ws.role === "admin").map((ws) => ws.id);
				let managedByAgencyList = [];
				if (userAgencyWorkspaceIds.length > 0) {
					const { data: managedWorkspaces } = await supabase.from("workspaces").select("id, name, slug, created_at, managed_by_workspace_id, logo_url, ui_mode").in("managed_by_workspace_id", userAgencyWorkspaceIds);
					managedByAgencyList = (managedWorkspaces || []).map((ws) => ({
						id: ws.id,
						name: ws.name,
						slug: ws.slug,
						created_at: ws.created_at,
						role: "agency",
						isAgencyManaged: true,
						logo_url: ws.logo_url,
						ui_mode: ws.ui_mode ?? "auto"
					}));
				}
				workspaceList = [...ownWorkspacesList, ...managedByAgencyList];
			}
			setWorkspaces(workspaceList);
			const savedWorkspaceId = localStorage.getItem("currentWorkspaceId");
			const savedWorkspace = workspaceList.find((w) => w.id === savedWorkspaceId);
			if (savedWorkspace) setCurrentWorkspace(savedWorkspace);
			else if (workspaceList.length > 0) {
				if (savedWorkspaceId) {
					console.warn("Saved workspace ID not found in user's workspaces, clearing:", savedWorkspaceId);
					localStorage.removeItem("currentWorkspaceId");
				}
				setCurrentWorkspace(workspaceList[0]);
				localStorage.setItem("currentWorkspaceId", workspaceList[0].id);
			} else {
				localStorage.removeItem("currentWorkspaceId");
				setCurrentWorkspace(null);
			}
		} catch (error) {
			console.error("Error fetching workspaces:", error);
		} finally {
			setLoadedUserId(user.id);
			setLoading(false);
		}
	};
	const handleSetCurrentWorkspace = (workspace) => {
		setCurrentWorkspace(workspace);
		localStorage.setItem("currentWorkspaceId", workspace.id);
	};
	const createWorkspace = async (name) => {
		if (!user) return {
			error: /* @__PURE__ */ new Error("Sessão não iniciada."),
			workspace: null
		};
		const trimmedName = name.trim();
		if (!trimmedName) return {
			error: /* @__PURE__ */ new Error("O nome do workspace é obrigatório."),
			workspace: null
		};
		try {
			const { data, error } = await supabase.rpc("create_workspace_with_owner", {
				p_name: trimmedName,
				p_slug: null
			});
			if (error) throw error;
			const workspaceData = data;
			const newWorkspace = {
				id: workspaceData.id,
				name: workspaceData.name,
				slug: workspaceData.slug,
				role: "owner",
				created_at: workspaceData.created_at
			};
			setWorkspaces((prev) => [...prev, newWorkspace]);
			handleSetCurrentWorkspace(newWorkspace);
			console.log(`[WORKSPACES] Created workspace: ${newWorkspace.id}`);
			emitKernelEvent({
				workspace_id: newWorkspace.id,
				type: "WORKSPACE.CREATED",
				entity_kind: "workspace",
				entity_id: newWorkspace.id,
				source_module: "admin-workspaces",
				payload: {
					workspace_name: newWorkspace.name,
					slug: newWorkspace.slug
				}
			});
			return {
				error: null,
				workspace: newWorkspace
			};
		} catch (error) {
			const raw = error.message ?? "";
			console.warn("[WORKSPACES] CREATE_FAILED", raw);
			let friendly = "Não foi possível criar o workspace. Tenta novamente.";
			if (raw.includes("WORKSPACE_NAME_REQUIRED")) friendly = "O nome do workspace é obrigatório.";
			else if (raw.includes("Not authenticated")) friendly = "A tua sessão expirou. Volta a iniciar sessão.";
			else if (/limit|quota|max_workspaces/i.test(raw)) friendly = "O teu plano atual não permite criar mais workspaces. Faz upgrade para continuar.";
			else if (/duplicate key|unique constraint/i.test(raw)) friendly = "Já existe um workspace com esse nome. Escolhe outro nome.";
			else if (/permission denied|row-level security/i.test(raw)) friendly = "Não tens permissão para criar workspaces nesta conta.";
			return {
				error: new Error(friendly),
				workspace: null
			};
		}
	};
	(0, import_react.useEffect)(() => {
		fetchWorkspaces();
	}, [user]);
	const ownWorkspaces = workspaces.filter((w) => !w.isAgencyManaged);
	const managedWorkspaces = workspaces.filter((w) => w.isAgencyManaged);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceContext.Provider, {
		value: {
			workspaces,
			currentWorkspace,
			loading: loading || !!user && loadedUserId !== user.id,
			isSuperAdmin,
			ownWorkspaces,
			managedWorkspaces,
			setCurrentWorkspace: handleSetCurrentWorkspace,
			refreshWorkspaces: fetchWorkspaces,
			createWorkspace
		},
		children
	});
}
function useWorkspace() {
	const context = (0, import_react.useContext)(WorkspaceContext);
	if (context === void 0) throw new Error("useWorkspace must be used within a WorkspaceProvider");
	return context;
}
//#endregion
export { useWorkspace as n, WorkspaceProvider as t };
