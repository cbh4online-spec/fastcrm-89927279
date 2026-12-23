import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";

/**
 * Tabela antiga store_categories: SÓ LEITURA durante a transição para a gestão central
 * (product_categories). Não voltar a criar, alterar nem apagar linhas a partir da app;
 * remover a tabela só depois de confirmar que nenhum fluxo depende dela.
 */
export interface AdminStoreCategory {
  id: string;
  workspace_id: string;
  name: string;
  slug: string;
  description: string | null;
  position: number;
  is_active: boolean;
  image_url: string | null;
  created_at: string;
}

export function useAdminStoreCategories() {
  const { currentWorkspace } = useWorkspace();
  return useQuery({
    queryKey: ["admin-store-categories", currentWorkspace?.id],
    queryFn: async () => {
      if (!currentWorkspace?.id) return [];
      const { data, error } = await supabase
        .from("store_categories")
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .order("position", { ascending: true })
        .order("name", { ascending: true });
      if (error) throw error;
      return (data || []) as AdminStoreCategory[];
    },
    enabled: !!currentWorkspace?.id,
  });
}
