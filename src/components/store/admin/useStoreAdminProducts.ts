import { sanitizeIlikeTerm } from "@/lib/contacts/searchFilter";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllRows } from "@/lib/supabase/fetchAllRows";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { isSuggestionShowable } from "@/lib/pricing/priceSuggestions";

export interface ProductStoreData {
  id: string;
  name: string;
  sku: string | null;
  category: string | null;
  base_price: number;
  currency: string;
  status: string;
  store_published: boolean;
  store_featured: boolean;
  store_sort_order: number | null;
  images: string[] | null;
  primary_image_index: number | null;
  competitor_price_low: number | null;
  competitor_source: string | null;
  competitor_refs_count: number | null;
  competitor_checked_at: string | null;
  auto_price_excluded: boolean | null;
  tax_included: boolean | null;
  tax_rate_estimate_pct: number | null;
  brand_logo_url: string | null;
  specifications: Record<string, string> | null;
  direct_cost: number | null;
  operational_cost: number | null;
  short_description: string | null;
  product_condition: string | null;
  stock_status: string | null;
  stock_quantity: number | null;
  variants_count: number;
  price_on_request: boolean;
  weight: number | null;
  product_images?: Array<{ url: string; position: number | null; is_cover?: boolean | null | undefined; created_at?: string | null | undefined }> | undefined;
}

export interface PriceSuggestion {
  id: string;
  product_id: string;
  original_price: number;
  suggested_price: number;
  margin_change: number | null;
  optimization_type: string;
  reasoning: string | null;
  applied: boolean;
  created_at: string;
  status?: string | null | undefined;
  expires_at?: string | null | undefined;
  refs_count?: number | null | undefined;
  source_name?: string | null | undefined;
  limited_by_margin?: boolean | null | undefined;
}

type StoreProductRow = Omit<ProductStoreData, "variants_count"> & {
  product_variants?: Array<{ count: number }> | undefined;
};

export function useStoreAdminProducts(search: string) {
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [loadingPrices, setLoadingPrices] = useState<Record<string, boolean>>({});
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["store-admin-products", currentWorkspace?.id, search],
    queryFn: async () => {
      if (!currentWorkspace?.id) return [];
      // Todo o catálogo ativo, em blocos (a API corta cada resposta em 1.000 linhas),
      // com ordenação estável (… + id) para não haver repetidos entre blocos.
      const { rows: data } = await fetchAllRows<StoreProductRow>((withCount) => {
        let query = supabase
          .from("products")
          .select("id, name, sku, category, base_price, currency, status, store_published, store_featured, store_sort_order, images, primary_image_index, competitor_price_low, competitor_source, competitor_refs_count, competitor_checked_at, auto_price_excluded, tax_included, tax_rate_estimate_pct, brand_logo_url, specifications, direct_cost, operational_cost, short_description, product_condition, stock_status, stock_quantity, price_on_request, weight, product_variants(count), product_images(url, position, is_cover, created_at)", withCount ? { count: "exact" } : undefined)
          .eq("workspace_id", currentWorkspace.id)
          .eq("status", "active")
          .order("store_sort_order", { ascending: true, nullsFirst: false })
          .order("name", { ascending: true })
          .order("id", { ascending: true });

        if (search) {
          const t = sanitizeIlikeTerm(search);
          query = query.or(`name.ilike.%${t}%,sku.ilike.%${t}%,barcode.ilike.%${t}%,gtin.ilike.%${t}%,category.ilike.%${t}%`);
        }
        return query;
      });
      return ((data || []) as StoreProductRow[]).map((item) => ({
        ...item,
        images: item.images?.length
          ? item.images
          : (item.product_images || [])
              .slice()
              .sort((a, b) => {
                if ((b.is_cover ? 1 : 0) !== (a.is_cover ? 1 : 0)) return (b.is_cover ? 1 : 0) - (a.is_cover ? 1 : 0);
                const pa = a.position ?? Number.MAX_SAFE_INTEGER;
                const pb = b.position ?? Number.MAX_SAFE_INTEGER;
                if (pa !== pb) return pa - pb;
                return (a.created_at ?? "").localeCompare(b.created_at ?? "");
              })
              .map((image) => image.url)
              .filter(Boolean),
        variants_count: item.product_variants?.[0]?.count || 0,
        product_variants: undefined,
      })) as ProductStoreData[];
    },
    enabled: !!currentWorkspace?.id,
  });

  const { data: rawSuggestions = [] } = useQuery({
    queryKey: ["price-suggestions", currentWorkspace?.id],
    queryFn: async () => {
      if (!currentWorkspace?.id) return [];
      const { data, error } = await supabase
        .from("price_optimization_logs")
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .eq("status", "pending")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as PriceSuggestion[];
    },
    enabled: !!currentWorkspace?.id,
  });

  // Uma sugestão por produto (a mais recente) e apenas se ainda fizer sentido face ao preço atual.
  const priceById = new Map(products.map((p) => [p.id, p.base_price]));
  const seenProducts = new Set<string>();
  const suggestions = rawSuggestions.filter((s) => {
    if (seenProducts.has(s.product_id)) return false;
    if (!isSuggestionShowable(s, priceById.get(s.product_id))) return false;
    seenProducts.add(s.product_id);
    return true;
  });

  const updateProduct = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Record<string, any>) => {
      const { error } = await supabase.from("products").update(updates as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["store-admin-products"] }),
    onError: (error) => toast.error("Erro: " + error.message),
  });

  const applySuggestion = useMutation({
    mutationFn: async (suggestion: PriceSuggestion) => {
      const { error: prodErr } = await supabase.from("products").update({ base_price: suggestion.suggested_price }).eq("id", suggestion.product_id);
      if (prodErr) throw prodErr;
      const { error: logErr } = await supabase.from("price_optimization_logs").update({ applied: true, status: "applied", applied_at: new Date().toISOString(), applied_by: user?.id } as never).eq("id", suggestion.id);
      if (logErr) throw logErr;
    },
    onMutate: async (suggestion) => {
      await queryClient.cancelQueries({ queryKey: ["price-suggestions", currentWorkspace?.id] });
      const previous = queryClient.getQueryData<PriceSuggestion[]>(["price-suggestions", currentWorkspace?.id]);
      queryClient.setQueryData<PriceSuggestion[]>(["price-suggestions", currentWorkspace?.id], (old) => old?.filter(s => s.id !== suggestion.id) ?? []);
      return { previous };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-admin-products"] });
      toast.success("Preço atualizado com sucesso");
    },
    onError: (err: any, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(["price-suggestions", currentWorkspace?.id], context.previous);
      toast.error("Erro: " + err.message);
    },
  });

  const dismissSuggestion = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("price_optimization_logs").update({ status: "dismissed", dismissed_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["price-suggestions", currentWorkspace?.id] });
      const previous = queryClient.getQueryData<PriceSuggestion[]>(["price-suggestions", currentWorkspace?.id]);
      queryClient.setQueryData<PriceSuggestion[]>(["price-suggestions", currentWorkspace?.id], (old) => old?.filter(s => s.id !== id) ?? []);
      return { previous };
    },
    onSuccess: () => toast.success("Sugestão descartada"),
    onError: (_err, _id, context) => {
      if (context?.previous) queryClient.setQueryData(["price-suggestions", currentWorkspace?.id], context.previous);
    },
  });

  const togglePublish = (id: string, current: boolean) => {
    updateProduct.mutate({ id, store_published: !current });
    toast.success(!current ? "Produto publicado na loja" : "Produto removido da loja");
  };

  const toggleFeatured = (id: string, current: boolean) => {
    updateProduct.mutate({ id, store_featured: !current });
    toast.success(!current ? "Produto marcado como destaque" : "Destaque removido");
  };

  const togglePriceOnRequest = (id: string, current: boolean) => {
    updateProduct.mutate({ id, price_on_request: !current });
    toast.success(!current ? "Preço sob consulta ativado" : "Preço visível na loja");
  };

  const bulkSetPublished = useMutation({
    mutationFn: async ({ ids, published }: { ids: string[]; published: boolean }) => {
      if (!currentWorkspace?.id || ids.length === 0) return 0;
      const chunkSize = 200;
      let updated = 0;
      for (let i = 0; i < ids.length; i += chunkSize) {
        const chunk = ids.slice(i, i + chunkSize);
        const { error, count } = await supabase
          .from("products")
          .update({ store_published: published }, { count: "exact" })
          .eq("workspace_id", currentWorkspace.id)
          .in("id", chunk);
        if (error) throw error;
        updated += count ?? chunk.length;
      }
      return updated;
    },
    onSuccess: (updated, { published }) => {
      queryClient.invalidateQueries({ queryKey: ["store-admin-products"] });
      toast.success(published ? `${updated} produtos publicados na loja` : `${updated} produtos removidos da loja`);
    },
    onError: (error: any) => toast.error("Erro na publicação em massa: " + error.message),
  });

  const moveOrder = (id: string, currentOrder: number | null, direction: "up" | "down") => {
    const newOrder = (currentOrder || 0) + (direction === "up" ? -1 : 1);
    updateProduct.mutate({ id, store_sort_order: Math.max(0, newOrder) });
  };

  const updateSinglePrice = async (productId: string) => {
    setLoadingPrices((prev) => ({ ...prev, [productId]: true }));
    try {
      const { data, error } = await supabase.functions.invoke("compare-prices", { body: { productId } });
      if (error) throw error;
      const count = data?.data?.length || 0;
      toast.success(count > 0 ? `${count} preços encontrados` : "Sem preços encontrados");
      queryClient.invalidateQueries({ queryKey: ["store-admin-products"] });
    } catch (err: any) {
      toast.error("Erro ao pesquisar preços: " + (err.message || "Erro desconhecido"));
    } finally {
      setLoadingPrices((prev) => ({ ...prev, [productId]: false }));
    }
  };

  const updateAllPrices = async () => {
    const publishedProducts = products.filter((p) => p.store_published);
    if (publishedProducts.length === 0) { toast.info("Sem produtos publicados para atualizar"); return; }
    setBulkProgress({ current: 0, total: publishedProducts.length });
    let withRefs = 0;
    let withoutRefs = 0;
    let failed = 0;
    for (let i = 0; i < publishedProducts.length; i++) {
      setBulkProgress({ current: i + 1, total: publishedProducts.length });
      try {
        const { data } = await supabase.functions.invoke("compare-prices", { body: { productId: publishedProducts[i]!.id } });
        if ((data?.data?.length || 0) > 0) withRefs++; else withoutRefs++;
      } catch (err) {
        failed++;
        console.error(`Failed to update prices for ${publishedProducts[i]!.name}:`, err);
      }
    }
    setBulkProgress(null);
    queryClient.invalidateQueries({ queryKey: ["store-admin-products"] });
    queryClient.invalidateQueries({ queryKey: ["price-suggestions"] });
    toast.success(
      `${publishedProducts.length} produtos analisados · ${withRefs} com referências · ${withoutRefs} sem referências${failed ? ` · ${failed} com erro` : ""}`,
    );
  };

  return {
    products, isLoading, suggestions,
    updateProduct, applySuggestion, dismissSuggestion,
    togglePublish, toggleFeatured, togglePriceOnRequest, moveOrder, bulkSetPublished,
    updateSinglePrice, updateAllPrices,
    loadingPrices, bulkProgress,
    publishedCount: products.filter(p => p.store_published).length,
    featuredCount: products.filter(p => p.store_featured).length,
    missingWeightCount: products.filter(p => p.weight === null || p.weight === undefined).length,
  };
}
