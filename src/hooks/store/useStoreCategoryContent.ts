import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  parseCategoryContent,
  type CategoryContent,
} from "@/lib/store/storeCategoryContent";

/** Texto e perguntas da categoria aberta na loja; sem texto (ou com erro) a página fica como estava. */
export function useStoreCategoryContent(
  workspaceId: string | undefined,
  categoryId: string | undefined,
) {
  return useQuery({
    queryKey: ["store-category-content", workspaceId, categoryId],
    enabled: !!workspaceId && !!categoryId,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<CategoryContent | null> => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("page_content, page_faq" as "id")
        .eq("workspace_id", workspaceId!)
        .eq("id", categoryId!)
        .maybeSingle();
      if (error) throw error;
      const row = data as unknown as {
        page_content: string | null;
        page_faq: unknown;
      } | null;
      return row ? parseCategoryContent(row.page_content, row.page_faq) : null;
    },
  });
}
