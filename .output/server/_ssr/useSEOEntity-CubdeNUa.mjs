import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/useSEOEntity-CubdeNUa.js
function useSEOEntity(entityType, slug, language = "pt") {
	return useQuery({
		queryKey: [
			"seo-entity",
			entityType,
			slug,
			language
		],
		queryFn: async () => {
			const { data, error } = await supabase.from("seo_entities").select("*").eq("entity_type", entityType).eq("slug", slug).eq("language", language).eq("status", "published").single();
			if (error) throw error;
			supabase.from("seo_entities").update({ views_count: (data.views_count || 0) + 1 }).eq("id", data.id).then(() => {});
			return data;
		},
		staleTime: 3e5
	});
}
function useSEOEntitiesList(entityType, options) {
	const { language = "pt", limit = 50, offset = 0, intent } = options || {};
	return useQuery({
		queryKey: [
			"seo-entities-list",
			entityType,
			language,
			limit,
			offset,
			intent
		],
		queryFn: async () => {
			let query = supabase.from("seo_entities").select("*", { count: "exact" }).eq("entity_type", entityType).eq("language", language).eq("status", "published").order("views_count", { ascending: false }).range(offset, offset + limit - 1);
			if (intent) query = query.eq("intent", intent);
			const { data, error, count } = await query;
			if (error) throw error;
			return {
				entities: data,
				total: count || 0
			};
		},
		staleTime: 3e5
	});
}
function useSEOComparison(slug) {
	return useQuery({
		queryKey: ["seo-comparison", slug],
		queryFn: async () => {
			const { data, error } = await supabase.from("seo_comparisons").select("*").eq("slug", slug).eq("status", "published").single();
			if (error) throw error;
			const [entityARes, entityBRes] = await Promise.all([supabase.from("seo_entities").select("id, title, slug, tldr, entity_type").eq("id", data.entity_a_id).single(), supabase.from("seo_entities").select("id, title, slug, tldr, entity_type").eq("id", data.entity_b_id).single()]);
			supabase.from("seo_comparisons").update({ views_count: (data.views_count || 0) + 1 }).eq("id", data.id).then(() => {});
			return {
				...data,
				entity_a: entityARes.data || void 0,
				entity_b: entityBRes.data || void 0
			};
		},
		staleTime: 3e5
	});
}
function useSEOComparisonsList(options) {
	const { limit = 50, offset = 0 } = options || {};
	return useQuery({
		queryKey: [
			"seo-comparisons-list",
			limit,
			offset
		],
		queryFn: async () => {
			const { data, error, count } = await supabase.from("seo_comparisons").select("*", { count: "exact" }).eq("status", "published").order("views_count", { ascending: false }).range(offset, offset + limit - 1);
			if (error) throw error;
			return {
				comparisons: data,
				total: count || 0
			};
		},
		staleTime: 3e5
	});
}
function useRelatedEntities(entityType, currentSlug, limit = 5) {
	return useQuery({
		queryKey: [
			"related-entities",
			entityType,
			currentSlug,
			limit
		],
		queryFn: async () => {
			const { data, error } = await supabase.from("seo_entities").select("id, title, slug, tldr, entity_type").eq("entity_type", entityType).eq("status", "published").neq("slug", currentSlug).order("views_count", { ascending: false }).limit(limit);
			if (error) throw error;
			return data;
		},
		staleTime: 6e5
	});
}
//#endregion
export { useSEOEntity as a, useSEOEntitiesList as i, useSEOComparison as n, useSEOComparisonsList as r, useRelatedEntities as t };
