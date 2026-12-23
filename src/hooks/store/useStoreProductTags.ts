import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Etiquetas de um produto publicado, para a ficha da loja.
 * Os visitantes não leem `product_tags` diretamente: passam pela função
 * `get_public_product_tags`, que só devolve etiquetas de produtos publicados.
 */
export function useStoreProductTags(productId?: string) {
  return useQuery({
    queryKey: ["store-product-tags", productId],
    enabled: !!productId,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<string[]> => {
      if (!productId) return [];
      try {
        const { data, error } = await supabase.rpc("get_public_product_tags", { p_product_id: productId });
        // As etiquetas são um complemento: uma falha nunca pode partir a ficha do produto.
        if (error || !Array.isArray(data)) return [];
        return data.filter((t): t is string => typeof t === "string" && t.trim().length > 0);
      } catch {
        return [];
      }
    },
  });
}

/** Produtos publicados cuja etiqueta contém o termo; lista vazia se a pesquisa falhar. */
export async function findStoreProductIdsByTag(workspaceId: string | undefined, term: string): Promise<string[]> {
  if (!workspaceId || term.trim().length < 2) return [];
  try {
    const { data, error } = await supabase.rpc("search_public_store_product_ids_by_tag", {
      p_workspace_id: workspaceId,
      p_term: term,
    });
    if (error || !Array.isArray(data)) return [];
    return (data as unknown[]).filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}
