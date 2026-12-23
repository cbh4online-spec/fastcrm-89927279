import { t as createClient } from "../_libs/supabase__supabase-js.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/supabase-auth-api.server-BB4d0aKy.js
function bearerToken(request) {
	const header = request.headers.get("Authorization");
	if (!header?.startsWith("Bearer ")) return null;
	const token = header.slice(7).trim();
	return token.split(".").length === 3 ? token : null;
}
async function authenticateApiRequest(request, allowAnonymous = false) {
	const token = bearerToken(request);
	let userId = null;
	if (token) {
		const url = process.env["SUPABASE_URL"];
		const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
		if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY");
		const { data, error } = await createClient(url, key, {
			global: { headers: { Authorization: `Bearer ${token}` } },
			auth: {
				storage: void 0,
				persistSession: false,
				autoRefreshToken: false
			}
		}).auth.getClaims(token);
		if (data?.claims?.sub && !error) userId = data.claims.sub;
		else if (!allowAnonymous) return null;
	}
	if (!userId && !allowAnonymous) return null;
	return {
		userId,
		getDataAccessToken: async () => token
	};
}
//#endregion
export { authenticateApiRequest };
