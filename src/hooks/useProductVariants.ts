import { useMemo } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";
import type { VariantChanges } from "@/lib/products/variantDraft";

export interface ProductVariant {
  id: string;
  product_id: string;
  workspace_id: string;
  name: string;
  sku: string | null;
  price_override: number | null;
  stock_quantity: number;
  stock_reserved: number;
  track_stock: boolean;
  attributes: Record<string, string>;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/** A ficha interna e a loja aberta no mesmo browser mostram logo a alteração. */
function invalidateVariants(qc: QueryClient, productId: string) {
  void qc.invalidateQueries({
    queryKey: ["public-product-variants", productId],
  });
  void qc.invalidateQueries({ queryKey: ["store-variant-product-ids"] });
  void qc.invalidateQueries({ queryKey: ["store-cart-offers"] });
  return qc.invalidateQueries({ queryKey: ["product-variants", productId] });
}

export function useProductVariants(productId: string | undefined) {
  const { currentWorkspace } = useWorkspace();

  return useQuery({
    queryKey: ["product-variants", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", productId!)
        .order("sort_order");
      if (error) throw error;
      return data as ProductVariant[];
    },
    enabled: !!productId && !!currentWorkspace?.id,
  });
}

/** Erro do Postgres em texto que o utilizador percebe. */
function variantError(error: { code?: string; message: string }): Error {
  if (error.code === "23505")
    return new Error(
      "Já existe outra variante com um destes SKU. Use um SKU diferente.",
    );
  return new Error(error.message);
}

/** Grava de uma vez a tabela de variantes da ficha. */
export function useSaveVariants(productId: string, workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      create,
      update,
      remove,
      releaseSku,
    }: VariantChanges) => {
      // Primeiro as retiradas, para libertar os SKU. As que já foram usadas noutro registo ficam inativas.
      let deactivated = 0;
      for (const v of remove) {
        const { error } = await supabase
          .from("product_variants")
          .delete()
          .eq("id", v.id);
        if (!error) continue;
        if (error.code !== "23503") throw variantError(error);
        const { error: offError } = await supabase
          .from("product_variants")
          .update({ is_active: false })
          .eq("id", v.id);
        if (offError) throw variantError(offError);
        deactivated++;
      }
      if (releaseSku.length > 0) {
        const { error } = await supabase
          .from("product_variants")
          .update({ sku: null })
          .in("id", releaseSku);
        if (error) throw variantError(error);
      }
      for (const { id, ...values } of update) {
        const { error } = await supabase
          .from("product_variants")
          .update(values)
          .eq("id", id);
        if (error) throw variantError(error);
      }
      if (create.length > 0) {
        const { error } = await supabase.from("product_variants").insert(
          create.map((v) => ({
            ...v,
            product_id: productId,
            workspace_id: workspaceId,
          })),
        );
        if (error) throw variantError(error);
      }
      return { deactivated };
    },
    onSuccess: ({ deactivated }) => {
      toast.success(
        deactivated > 0
          ? `Variantes guardadas. ${deactivated} já tinham sido usadas noutros registos e ficaram inativas.`
          : "Variantes guardadas",
      );
    },
    onError: (e: Error) => toast.error(e.message),
    // Mesmo com erro a meio, o ecrã volta a mostrar o que ficou gravado
    onSettled: () => invalidateVariants(qc, productId),
  });
}

// Public hook for storefront
export function usePublicProductVariants(productId: string | undefined) {
  return useQuery({
    queryKey: ["public-product-variants", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", productId!)
        .eq("is_active", true)
        .order("sort_order")
        .order("id");
      if (error) throw error;
      return data as ProductVariant[];
    },
    enabled: !!productId,
  });
}

/**
 * Produtos da loja com variantes ativas: os cartões da lista enviam-nos para a ficha,
 * onde se escolhe a variante. Uma leitura por loja, partilhada por todos os cartões.
 */
export function useStoreVariantProductIds(
  workspaceId: string | null | undefined,
): ReadonlySet<string> {
  const { data } = useQuery({
    queryKey: ["store-variant-product-ids", workspaceId],
    queryFn: async () => {
      const ids: string[] = [];
      const page = 1000;
      for (let from = 0; ; from += page) {
        const { data: rows, error } = await supabase
          .from("product_variants")
          .select("product_id")
          .eq("workspace_id", workspaceId!)
          .eq("is_active", true)
          .order("id")
          .range(from, from + page - 1);
        if (error) throw error;
        ids.push(...(rows ?? []).map((r) => r.product_id));
        if ((rows ?? []).length < page) return ids;
      }
    },
    enabled: !!workspaceId,
    staleTime: 60_000,
  });
  return useMemo(() => new Set(data ?? []), [data]);
}
