import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { n as useWorkspace } from "./WorkspaceContext-BihcQClV.mjs";
import { a as stripInvisible, i as phoneQueryDigits, r as phoneIlikePattern } from "./phoneSearch-Bdixv6pK.mjs";
import { n as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { t as useMutation } from "../_libs/tanstack__react-query2.mjs";
import { t as toast } from "../_libs/sonner.mjs";
import { a as useWorkspaceInstance } from "./SubscriptionContext-BI8QQQ1O.mjs";
import { n as ProgressIndicator, t as Progress$1 } from "../_libs/radix-ui__react-progress.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/progress-CW0440BL.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Torna o texto seguro para filtros ilike dentro de .or(...): vírgulas e parênteses
* partem o filtro, por isso passam a "_" (qualquer carácter), e "Silva, Lda" continua
* a encontrar "Silva, Lda".
*/
function sanitizeIlikeTerm(raw) {
	const clean = stripInvisible(raw).replace(/\s+/g, " ").trim();
	if (!clean.replace(/[,()\s]/g, "")) return "";
	return clean.replace(/[\\%_]/g, (m) => `\\${m}`).replace(/[,()]/g, "_");
}
/** Filtros de telefone: o número em qualquer formato, se a pesquisa for um número. */
function phoneFilters(raw, columns) {
	const digits = phoneQueryDigits(raw);
	if (!digits) return [];
	const pattern = phoneIlikePattern(digits);
	return columns.map((c) => `${c}.ilike.${pattern}`);
}
function buildLeadSearchOr(raw) {
	const t = sanitizeIlikeTerm(raw);
	if (!t) return null;
	return [
		`name.ilike.%${t}%`,
		`email.ilike.%${t}%`,
		`phone.ilike.%${t}%`,
		...phoneFilters(raw, ["phone"])
	].join(",");
}
var LEADS_SELECT_COLUMNS = `
  id, workspace_id, name, email, phone, source, status, tags,
  icp_fit_score, icp_summary, icp_reasons, icp_score_status, call_worthy,
  created_at, updated_at, last_contact_at,
  ai_temperature, lead_score, ai_next_action, ai_next_action_type,
  ai_insight, ai_lead_type, estimated_value, conversion_probability,
  ai_analyzed_at, assigned_to, automation_active, company_name,
  address, address_number, address_floor, city, county, parish, region,
  postal_code, country, tax_id,
  website, business_category, cae_description, capital_social,
  legal_nature, external_email, external_username, linkedin_url,
  facebook_url, instagram_url, twitter_url, fax, company_status,
  services, cae_codes, lead_type, avatar_url, notes,
  instagram_followers_count, instagram_following_count, instagram_posts_count,
  instagram_bio, instagram_external_url, instagram_category, instagram_is_verified,
  instagram_is_business, instagram_enriched_at, inferred_type, inferred_profession,
  inferred_specialty, inferred_workplace, confidence_score, lead_score_explanation,
  lead_score_factors, prospecting_profile_id, industry, number_of_employees,
   annual_revenue, contact_person, contact_person_role, founding_date,
   about, activity_description, racius_url, external_instagram_id,
   external_whatsapp_id, icp_fit_score, engagement_score, pare_score, created_by,
   youtube_url, tiktok_url, pinterest_url, whatsapp_url,
   is_blocked, block_reason, archived_at, archive_reason
`;
/** Lista de leads ativas do workspace (a API devolve no máximo 1000 linhas). */
async function fetchWorkspaceLeads(client, workspaceId, filters) {
	let query = client.from("leads").select(LEADS_SELECT_COLUMNS).eq("workspace_id", workspaceId).is("archived_at", null).order("created_at", { ascending: false });
	if (filters?.status) query = query.eq("status", filters.status);
	if (filters?.search) {
		const or = buildLeadSearchOr(filters.search);
		if (or) query = query.or(or);
	}
	const { data, error } = await query;
	if (error) throw error;
	return data;
}
function useLeads(filters) {
	const { currentWorkspace } = useWorkspace();
	const { workspaceClient } = useWorkspaceInstance();
	return useQuery({
		queryKey: [
			"leads",
			currentWorkspace?.id,
			filters
		],
		queryFn: async () => {
			if (!currentWorkspace) return [];
			return fetchWorkspaceLeads(workspaceClient, currentWorkspace.id, filters);
		},
		enabled: !!currentWorkspace
	});
}
function useBusinessContext() {
	const { currentWorkspace } = useWorkspace();
	const queryClient = useQueryClient();
	const workspaceId = currentWorkspace?.id;
	const query = useQuery({
		queryKey: ["business-context", workspaceId],
		queryFn: async () => {
			if (!workspaceId) return null;
			const { data, error } = await supabase.from("business_context").select("*").eq("workspace_id", workspaceId).maybeSingle();
			if (error) throw error;
			return data;
		},
		enabled: !!workspaceId
	});
	const upsert = useMutation({
		mutationFn: async (updates) => {
			if (!workspaceId) throw new Error("No workspace");
			const { data: existing } = await supabase.from("business_context").select("id").eq("workspace_id", workspaceId).maybeSingle();
			if (existing) {
				const { error } = await supabase.from("business_context").update({
					...updates,
					updated_at: (/* @__PURE__ */ new Date()).toISOString()
				}).eq("workspace_id", workspaceId);
				if (error) throw error;
			} else {
				const { error } = await supabase.from("business_context").insert({
					workspace_id: workspaceId,
					...updates
				});
				if (error) throw error;
			}
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["business-context", workspaceId] });
		},
		onError: (err) => {
			toast.error("Erro ao guardar contexto: " + err.message);
		}
	});
	const isConfigured = query.data?.onboarding_completed === true;
	return {
		data: query.data,
		isLoading: query.isLoading,
		isConfigured,
		upsert
	};
}
var Progress = import_react.forwardRef(({ className, value, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress$1, {
	ref,
	className: cn("relative h-4 w-full overflow-hidden rounded-full bg-secondary", className),
	...props,
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProgressIndicator, {
		className: "h-full w-full flex-1 bg-primary transition-all",
		style: { transform: `translateX(-${100 - (value || 0)}%)` }
	})
}));
Progress.displayName = Progress$1.displayName;
//#endregion
export { useLeads as a, useBusinessContext as i, fetchWorkspaceLeads as n, sanitizeIlikeTerm as r, Progress as t };
