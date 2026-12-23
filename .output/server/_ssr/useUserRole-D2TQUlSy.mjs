import { t as supabase } from "./client-47dmfLgg.mjs";
import { n as useAuth } from "./AuthContext-k7f1-yoO.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/useUserRole-D2TQUlSy.js
function useUserRole() {
	const { user } = useAuth();
	const { data: roles, isLoading } = useQuery({
		queryKey: ["user-roles", user?.id],
		queryFn: async () => {
			if (!user?.id) return [];
			const { data: profile, error: profileError } = await supabase.from("profiles").select("id").eq("user_id", user.id).maybeSingle();
			if (profileError) {
				console.error("Error fetching profile:", profileError);
				return [];
			}
			if (!profile) {
				console.warn("No profile found for user:", user.id);
				return [];
			}
			const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", profile.id);
			if (error) {
				console.error("Error fetching user roles:", error);
				return [];
			}
			return data.map((r) => r.role);
		},
		enabled: !!user?.id
	});
	const isSuperAdmin = roles?.includes("super_admin") ?? false;
	const isAdmin = roles?.includes("admin") ?? false;
	return {
		roles: roles ?? [],
		isSuperAdmin,
		isAdmin,
		isLoading
	};
}
//#endregion
export { useUserRole as t };
