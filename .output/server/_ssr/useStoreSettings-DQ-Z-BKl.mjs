import { t as supabase } from "./client-47dmfLgg.mjs";
import { n as useWorkspace } from "./WorkspaceContext-BihcQClV.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
import "../_libs/sonner.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/useStoreSettings-DQ-Z-BKl.js
function useStoreSettings(workspaceId) {
	const { currentWorkspace } = useWorkspace();
	const wsId = workspaceId || currentWorkspace?.id;
	return useQuery({
		queryKey: ["store-settings", wsId],
		queryFn: async () => {
			if (!wsId) return null;
			const { data, error } = await supabase.from("store_settings").select("*").eq("workspace_id", wsId).maybeSingle();
			if (error) throw error;
			return data;
		},
		enabled: !!wsId
	});
}
/** Public version that doesn't require WorkspaceContext */
function usePublicStoreSettings(workspaceId) {
	return useQuery({
		queryKey: ["store-settings-public", workspaceId],
		queryFn: async () => {
			if (!workspaceId) return null;
			const { data, error } = await supabase.from("public_store_settings").select("*").eq("workspace_id", workspaceId).maybeSingle();
			if (error) throw error;
			return data;
		},
		enabled: !!workspaceId
	});
}
//#endregion
export { useStoreSettings as n, usePublicStoreSettings as t };
