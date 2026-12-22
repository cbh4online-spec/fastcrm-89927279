import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllRows } from "@/lib/supabase/fetchAllRows";
import type { CountableProduct } from "@/lib/products/categoryCounts";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";
import type { CategoryFaqItem } from "@/lib/store/storeCategoryContent";

export type CostMode = "value" | "percent";
export type CostBase = "price" | "direct_cost";

export interface CategoryCostDefaults {
  default_direct_cost?: number | null | undefined;
  default_direct_cost_mode?: CostMode | null | undefined;
  default_operational_cost?: number | null | undefined;
  default_operational_cost_mode?: CostMode | null | undefined;
  default_operational_cost_base?: CostBase | null | undefined;
  default_commission?: number | null | undefined;
  default_commission_mode?: CostMode | null | undefined;
  default_commission_base?: CostBase | null | undefined;
  default_tax_rate?: number | null | undefined;
  default_tax_rate_mode?: CostMode | null | undefined;
  default_target_margin?: number | null | undefined;
  default_target_margin_mode?: CostMode | null | undefined;
}

export type VariantDisplayMode = "grouped" | "separate";

export interface ProductCategory extends CategoryCostDefaults {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  image_url: string | null;
  position: number;
  is_active: boolean;
  slug: string | null;
  store_visible: boolean;
  variant_display_mode: VariantDisplayMode;
  /** Texto e perguntas mostrados no fim da página da categoria na loja. */
  page_content?: string | null | undefined;
  page_faq?: unknown;
  /** Categoria-mãe (null = categoria de topo). */
  parent_id?: string | null | undefined;
  created_at: string;
  updated_at: string;
}

export interface CreateProductCategoryInput extends CategoryCostDefaults {
  name: string;
  description?: string | undefined;
  color?: string | undefined;
  icon?: string | undefined;
  image_url?: string | undefined;
  is_active?: boolean | undefined;
  store_visible?: boolean | undefined;
  slug?: string | undefined;
  variant_display_mode?: VariantDisplayMode | undefined;
  page_content?: string | null | undefined;
  page_faq?: CategoryFaqItem[] | null | undefined;
  /** Categoria superior (null = categoria de topo). */
  parent_id?: string | null | undefined;
}

export interface UpdateProductCategoryInput extends Partial<CreateProductCategoryInput> {
  id: string;
}

export function useProductCategoriesList() {
  const { currentWorkspace } = useWorkspace();

  return useQuery({
    queryKey: ["product-categories", currentWorkspace?.id],
    queryFn: async () => {
      if (!currentWorkspace?.id) return [];

      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .order("position", { ascending: true })
        .order("name", { ascending: true });

      if (error) throw error;
      return data as ProductCategory[];
    },
    enabled: !!currentWorkspace?.id,
  });
}

/**
 * Categoria e estado de todos os produtos do workspace, para contar por categoria
 * (`countProductsByCategory`). Lê em blocos: a API corta cada resposta em 1.000 linhas.
 */
export function useProductCategoryRows() {
  const { currentWorkspace } = useWorkspace();

  return useQuery({
    queryKey: ["products", currentWorkspace?.id, "category-rows"],
    queryFn: async () => {
      const workspaceId = currentWorkspace?.id;
      if (!workspaceId) return [];

      const { rows } = await fetchAllRows<CountableProduct & { id: string }>(
        (withCount) =>
          supabase
            .from("products")
            .select(
              "id, category, status",
              withCount ? { count: "exact" } : undefined,
            )
            .eq("workspace_id", workspaceId)
            .not("category", "is", null)
            .order("id", { ascending: true }),
      );
      return rows;
    },
    enabled: !!currentWorkspace?.id,
    staleTime: 60_000,
  });
}

export function useCreateProductCategory() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();

  return useMutation({
    mutationFn: async (input: CreateProductCategoryInput) => {
      // Check if user is authenticated
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error(
          "Utilizador não autenticado. Por favor, faça login novamente.",
        );
      }

      if (!currentWorkspace?.id) {
        throw new Error(
          "Workspace não encontrado. Por favor, selecione um workspace.",
        );
      }

      // Verify user has access to this workspace
      const { data: membership, error: membershipError } = await supabase
        .from("workspace_members")
        .select("id")
        .eq("workspace_id", currentWorkspace.id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (membershipError) {
        console.error("Error checking membership:", membershipError);
        throw new Error("Erro ao verificar permissões");
      }

      if (!membership) {
        throw new Error(
          "Não tem permissões para criar categorias neste workspace",
        );
      }

      const { data, error } = await supabase
        .from("product_categories")
        .insert({
          ...input,
          workspace_id: currentWorkspace.id,
        } as never)
        .select()
        .single();

      if (error) {
        console.error("Error creating category:", error);
        throw error;
      }
      return data as ProductCategory;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-categories"] });
      toast.success("Categoria criada com sucesso!");
    },
    onError: (error) => {
      console.warn("[PRODUCTS] CATEGORY_CREATE_FAILED", error.message);
      if (error.message.includes("duplicate")) {
        toast.error("Já existe uma categoria com este nome");
      } else if (error.message.includes("row-level security")) {
        toast.error("Sem permissões. Por favor, faça login novamente.");
      } else {
        toast.error("Erro ao criar categoria: " + error.message);
      }
    },
  });
}

export function useUpdateProductCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...input }: UpdateProductCategoryInput) => {
      const { data, error } = await supabase
        .from("product_categories")
        .update({
          ...input,
          updated_at: new Date().toISOString(),
        } as never)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as ProductCategory;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-categories"] });
      toast.success("Categoria atualizada com sucesso!");
    },
    onError: (error) => {
      console.warn("[PRODUCTS] CATEGORY_UPDATE_FAILED", error.message);
      if (error.message.includes("duplicate")) {
        toast.error("Já existe uma categoria com este nome");
      } else {
        toast.error("Erro ao atualizar categoria: " + error.message);
      }
    },
  });
}

export function useDeleteProductCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("product_categories")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-categories"] });
      toast.success("Categoria eliminada com sucesso!");
    },
    onError: (error) => {
      console.warn("[PRODUCTS] CATEGORY_DELETE_FAILED", error.message);
      toast.error("Erro ao eliminar categoria: " + error.message);
    },
  });
}

export function useReorderProductCategories() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (categories: { id: string; position: number }[]) => {
      const updates = categories.map(({ id, position }) =>
        supabase
          .from("product_categories")
          .update({ position, updated_at: new Date().toISOString() })
          .eq("id", id),
      );

      const results = await Promise.all(updates);
      const errors = results.filter((r) => r.error);
      if (errors.length > 0) {
        throw new Error("Erro ao reordenar categorias");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-categories"] });
    },
    onError: (error) => {
      console.warn("[PRODUCTS] CATEGORY_REORDER_FAILED", error.message);
      toast.error("Erro ao reordenar categorias: " + error.message);
    },
  });
}

export type CategoryCostField =
  | "direct_cost"
  | "operational_cost"
  | "commission"
  | "tax_rate"
  | "target_margin";

export function useApplyCategoryCostsToProducts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      categoryId: string;
      includeSubcategories?: boolean | undefined;
      fields?: CategoryCostField[] | undefined;
    }) => {
      const { data, error } = await supabase.rpc(
        "apply_category_costs_to_products" as any,
        {
          p_category_id: params.categoryId,
          p_include_subcategories: params.includeSubcategories ?? true,
          p_fields: params.fields ?? [
            "direct_cost",
            "operational_cost",
            "commission",
            "tax_rate",
            "target_margin",
          ],
        },
      );
      if (error) throw error;
      return data as {
        success: boolean;
        affected_products: number;
        category_name: string;
      };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success(
        `${data.affected_products} produto(s) atualizados em "${data.category_name}"`,
      );
    },
    onError: (error: any) => {
      console.warn("[PRODUCTS] APPLY_CATEGORY_COSTS_FAILED", error.message);
      toast.error("Erro ao aplicar custos: " + (error.message ?? ""));
    },
  });
}

/**
 * Produtos ligados (por id) a um conjunto de categorias: usado para avisar antes de mover um ramo.
 * Conta só no servidor (head + count), sem descarregar produtos.
 */
export async function countProductsInCategories(
  workspaceId: string,
  categoryIds: string[],
): Promise<number> {
  if (!workspaceId || categoryIds.length === 0) return 0;
  const { count, error } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .in("store_category_id", categoryIds);
  if (error) throw error;
  return count ?? 0;
}

/**
 * Mover/reordenar numa só operação (`move_product_category`, migração 0250). Não muda id, slug,
 * nome nem produtos; a ordem fica em `position` e é a ordem da loja online.
 */
export function useMoveProductCategory() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();

  return useMutation({
    mutationFn: async (req: {
      categoryId: string;
      newParentId: string | null;
      orderedIds: string[];
    }) => {
      // Função nova (0250) ainda fora dos tipos gerados
      const client = supabase as unknown as {
        rpc: (
          fn: string,
          args: Record<string, unknown>,
        ) => Promise<{ error: { message: string } | null }>;
      };
      const { error } = await client.rpc("move_product_category", {
        p_category_id: req.categoryId,
        p_new_parent_id: req.newParentId,
        p_ordered_ids: req.orderedIds,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-categories"] });
      queryClient.invalidateQueries({
        queryKey: ["store-category-tree-rpc", currentWorkspace?.id],
      });
    },
    onError: (e: Error) => {
      toast.error(
        /move_product_category|function .* does not exist/i.test(e.message)
          ? "Falta aplicar a migração 0250 na base de dados."
          : e.message,
      );
      queryClient.invalidateQueries({ queryKey: ["product-categories"] });
    },
  });
}
