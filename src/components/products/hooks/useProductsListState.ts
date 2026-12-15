import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProductCategories, useArchiveProduct, useDeleteProduct, useDeleteProductsBatch } from "@/hooks/useProducts";
import { useProductTypes, useBillingTypes } from "@/hooks/useProductSettings";
import { useAuth } from "@/contexts/AuthContext";
import { useBarcodeLookup } from "@/hooks/useBarcodeLookup";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useColumnPreferences, ColumnConfig } from "@/components/common/ColumnSelector";
import { useColumnWidths } from "@/hooks/useColumnWidths";
import { useWorkspaceTags } from "@/hooks/useProductTags";
import { useCanViewCostMargin } from "@/hooks/useCanViewCostMargin";

import { useDebounce } from "@/hooks/useDebounce";
import {
  productTypeLabels,
  productStatusLabels,
  billingTypeLabels,
  type Product,
  type ProductType,
  type BillingType,
} from "@/types/product";
import { toast } from "sonner";
import { fetchAllRows } from "@/lib/supabase/fetchAllRows";
import { useProductCatalogIndex, useProductsPage, useSelectedProducts } from "@/hooks/useProductsPage";
import {
  fetchMatchingProductIds,
  fetchProductsByIds,
  updateProductsByIds,
} from "@/lib/products/productListFetch";
import {
  PRODUCT_SELECTION_COLUMNS,
  computeIndicators,
  hydrateImages,
  isComputedSmartFilter,
  isPendingUpdate as isPendingUpdateRule,
  type PendingUpdateContext,
  type ProductIndexRow,
  type ProductIndicators,
  type ProductListFilters,
} from "@/lib/products/productListQuery";

export const PAGE_SIZE_OPTIONS = [25, 50, 100, 250];

export const PRODUCT_COLUMNS: ColumnConfig[] = [
  { id: "name", label: "Nome", category: "basic", defaultVisible: true },
  { id: "sku", label: "SKU", category: "basic", defaultVisible: false },
  { id: "product_type", label: "Tipo", category: "basic", defaultVisible: true },
  { id: "category", label: "Categoria", category: "basic", defaultVisible: true },
  { id: "short_description", label: "Descrição Curta", category: "basic", defaultVisible: false },
  { id: "commercial_description", label: "Descrição Comercial", category: "basic", defaultVisible: false },
  { id: "benefits", label: "Benefícios", category: "basic", defaultVisible: false },
  { id: "conditions", label: "Condições", category: "basic", defaultVisible: false },
  { id: "specifications", label: "Especificações", category: "basic", defaultVisible: false },
  { id: "currency", label: "Moeda", category: "business", defaultVisible: false },
  { id: "setup_fee", label: "Setup Fee", category: "business", defaultVisible: false },
  { id: "recurring_fee", label: "Mensalidade", category: "business", defaultVisible: false },
  { id: "target_margin_pct", label: "Margem Alvo", category: "business", defaultVisible: false },
  { id: "unit_name", label: "Nome Unidade", category: "business", defaultVisible: false },
  { id: "labor_hours", label: "Horas Trabalho", category: "business", defaultVisible: false },
  { id: "labor_hourly_rate", label: "€/Hora", category: "business", defaultVisible: false },
  { id: "sheet_slug", label: "Slug Ficha", category: "basic", defaultVisible: false },
  { id: "demo_video_url", label: "Vídeo Demo", category: "basic", defaultVisible: false },
  { id: "store_featured", label: "Destacado Loja", category: "basic", defaultVisible: false },
  { id: "primary_image_url", label: "Imagem Principal", category: "basic", defaultVisible: false },
  { id: "base_price", label: "Preço", category: "business", defaultVisible: true },
  { id: "direct_cost", label: "Custo Direto", category: "business", defaultVisible: false },
  { id: "operational_cost", label: "Custo Operacional", category: "business", defaultVisible: false },
  { id: "margin", label: "Margem", category: "business", defaultVisible: true },
  { id: "margin_status", label: "Saúde Margem", category: "business", defaultVisible: true },
  { id: "recommended_price", label: "PVP Recomendado", category: "business", defaultVisible: false },
  { id: "billing_type", label: "Cobrança", category: "business", defaultVisible: true },
  { id: "billing_frequency", label: "Frequência", category: "business", defaultVisible: false },
  { id: "status", label: "Estado", category: "basic", defaultVisible: false },
  { id: "store_published", label: "Loja Online", category: "basic", defaultVisible: true },
  { id: "b2b_published", label: "Portal B2B", category: "basic", defaultVisible: true },
  { id: "total_units", label: "Unidades", category: "business", defaultVisible: false },
  { id: "unit_duration", label: "Duração", category: "business", defaultVisible: false },
  { id: "validity_days", label: "Validade (dias)", category: "business", defaultVisible: false },
  { id: "tax_rate_estimate_pct", label: "Taxa IVA", category: "business", defaultVisible: false },
  { id: "commission_default", label: "Comissão", category: "business", defaultVisible: false },
  { id: "delivery_mode", label: "Modo Entrega", category: "business", defaultVisible: false },
  { id: "created_at", label: "Criado em", category: "basic", defaultVisible: false },
  { id: "updated_at", label: "Atualizado", category: "basic", defaultVisible: true },
];

export const INITIAL_COL_WIDTHS: Record<string, number> = {
  name: 220, sku: 120, product_type: 100, category: 130,
  base_price: 90, direct_cost: 100, operational_cost: 100, margin: 80, margin_status: 90, recommended_price: 110,
  billing_type: 100, billing_frequency: 100, status: 90,
  store_published: 90, b2b_published: 80, total_units: 80,
  unit_duration: 90, validity_days: 90, tax_rate_estimate_pct: 80,
  commission_default: 90, delivery_mode: 100, created_at: 110, updated_at: 110,
};

export const pageTabs = [
  { id: "products", label: "Produtos" },
  { id: "categories", label: "Categorias" },
  { id: "pricing", label: "Tabelas de Preço" },
  { id: "bundles", label: "Bundles" },
  { id: "qa", label: "Perguntas" },
  { id: "pricing-rules", label: "Regras de Preço" },
  { id: "stock-alerts", label: "Alertas Stock" },
  { id: "health", label: "Saúde Preços" },
  { id: "reports", label: "Relatórios" },
  { id: "settings", label: "Configurações" },
];

export const sortOptions = [
  { value: "name_asc", label: "Nome (A-Z)" },
  { value: "name_desc", label: "Nome (Z-A)" },
  { value: "price_asc", label: "Preço (menor)" },
  { value: "price_desc", label: "Preço (maior)" },
  { value: "updated_desc", label: "Mais recentes" },
  { value: "updated_asc", label: "Mais antigos" },
];

function escapeCsvField(value: string | number | undefined | null): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Parse sortValue (e.g. "name_asc") into sortBy + sortDirection */
function parseSortValue(sortValue: string): { sortBy: string; sortDirection: "asc" | "desc" } {
  switch (sortValue) {
    case "name_asc": return { sortBy: "name", sortDirection: "asc" };
    case "name_desc": return { sortBy: "name", sortDirection: "desc" };
    case "price_asc": return { sortBy: "base_price", sortDirection: "asc" };
    case "price_desc": return { sortBy: "base_price", sortDirection: "desc" };
    case "updated_asc": return { sortBy: "updated_at", sortDirection: "asc" };
    case "updated_desc":
    default:
      return { sortBy: "updated_at", sortDirection: "desc" };
  }
}

export function useProductsListState() {
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // --- UI state ---
  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [billingFilter, setBillingFilter] = useState<string>("all");
  const [storePublishedFilter, setStorePublishedFilter] = useState<boolean | undefined>(undefined);
  const [createOpen, setCreateOpen] = useState(false);
  const [batchImportOpen, setBatchImportOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanResultOpen, setScanResultOpen] = useState(false);
  const [scannedBarcode, setScannedBarcode] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(() => {
    if (typeof window === "undefined") return 1;
    const n = Number(new URLSearchParams(window.location.search).get("page"));
    return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
  });
  const [pageSize, setPageSize] = useState(() => {
    if (typeof window === "undefined") return 25;
    const n = Number(new URLSearchParams(window.location.search).get("pageSize"));
    return PAGE_SIZE_OPTIONS.includes(n as never) ? n : 25;
  });
  const [activeTab, setActiveTab] = useState("products");
  const [showFilterSidebar, setShowFilterSidebar] = useState(() => typeof window !== "undefined" ? window.innerWidth >= 768 : true);
  const [activeFilterId, setActiveFilterId] = useState<string | undefined>();
  // Permite deep-link a partir de outras páginas (ex.: Stock Valorizado) via ?search=SKU
  const [searchValue, setSearchValue] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("search") || "";
  });
  const [sortValue, setSortValue] = useState("updated_desc");
  const [storeFilter, setStoreFilter] = useState<string>("all");
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState<Product | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkCostOpen, setBulkCostOpen] = useState(false);

  // --- Permissões ---
  const canViewCostMargin = useCanViewCostMargin();

  // --- Debounce search (proper cleanup via hook) ---
  const debouncedSearch = useDebounce(searchValue, 300);


  // --- Parse sort into server params ---
  const { sortBy, sortDirection } = parseSortValue(sortValue);

  // --- Barcode ---
  const { lookup, isLoading: scanLoading, result: scanResult, reset: resetScan } = useBarcodeLookup(currentWorkspace?.id);
  const handleBarcodeScan = useCallback(async (barcode: string) => {
    setScannedBarcode(barcode);
    setScanResultOpen(true);
    await lookup(barcode);
  }, [lookup]);

  // --- Column preferences ---
  const { visibleColumns, setVisibleColumns, columnOrder, setColumnOrder } = useColumnPreferences(
    "products-table-columns-v2",
    PRODUCT_COLUMNS
  );
  const colWidths = useColumnWidths("products-table-columns-v2", INITIAL_COL_WIDTHS);
  const tableRef = useRef<HTMLTableElement | null>(null);

  // Global mouse events for column resize
  useEffect(() => {
    const handleMove = (e: MouseEvent) => colWidths.onMouseMove(e);
    const handleUp = () => colWidths.onMouseUp();
    document.addEventListener("mousemove", handleMove);
    document.addEventListener("mouseup", handleUp);
    return () => {
      document.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseup", handleUp);
    };
  }, [colWidths.onMouseMove, colWidths.onMouseUp]);

  // --- Data queries: paginação, filtros, pesquisa e ordenação no servidor ---
  // O filtro da barra lateral (smart_* / tag_*) também vai para o servidor; os
  // restantes ids (type_, status_, cat_, billing_, store_) já se refletem nos filtros base.
  const pageFilterId = activeFilterId && (activeFilterId.startsWith("smart_") || activeFilterId.startsWith("tag_"))
    ? activeFilterId
    : undefined;
  const listFilters = useMemo<ProductListFilters>(() => ({
    status: statusFilter,
    productType: typeFilter,
    category: categoryFilter,
    search: debouncedSearch || undefined,
    billingType: billingFilter !== "all" ? billingFilter : undefined,
    storePublished: storePublishedFilter,
    activeFilterId: pageFilterId,
    sortBy,
    sortDirection,
  }), [statusFilter, typeFilter, categoryFilter, debouncedSearch, billingFilter, storePublishedFilter, pageFilterId, sortBy, sortDirection]);

  // --- Produtos com pesquisa de mercado recente (últimos 30 dias), em blocos ---
  const { data: recentResearchIds } = useQuery({
    queryKey: ["product-recent-research", currentWorkspace?.id],
    queryFn: async () => {
      const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const { rows } = await fetchAllRows<{ id: string; product_id: string }>((withCount) =>
        (supabase as any)
          .from("product_market_research")
          .select("id, product_id", withCount ? { count: "exact" } : undefined)
          .eq("workspace_id", currentWorkspace!.id)
          .gte("research_date", since)
          .order("id", { ascending: true }),
      );
      return new Set<string>(rows.map((d) => d.product_id));
    },
    enabled: !!currentWorkspace?.id,
    staleTime: 5 * 60 * 1000,
  });

  const pendingCtx = useMemo<PendingUpdateContext>(
    () => ({ canViewCostMargin, recentResearchIds: recentResearchIds ?? null }),
    [canViewCostMargin, recentResearchIds],
  );

  // Índice leve de TODO o catálogo filtrado (resumo, indicadores, filtros calculados).
  const indexQuery = useProductCatalogIndex(listFilters);
  const catalogIndex = indexQuery.data?.rows;

  const pageQuery = useProductsPage(listFilters, currentPage, pageSize, {
    pending: pendingCtx,
    index: catalogIndex,
    indexReady: !!catalogIndex && !indexQuery.isPlaceholderData,
  });
  const isLoading = pageQuery.isLoading || (isComputedSmartFilter(pageFilterId) && indexQuery.isLoading);
  const refetch = useCallback(async () => {
    await Promise.all([pageQuery.refetch(), indexQuery.refetch()]);
  }, [pageQuery, indexQuery]);

  /** Produtos da página atual (já filtrados, ordenados e paginados no servidor). */
  const paginatedProducts = useMemo(() => pageQuery.data?.rows ?? [], [pageQuery.data]);
  /** Compatibilidade: os produtos carregados são os da página atual. */
  const products = pageQuery.data ? paginatedProducts : undefined;
  const filteredProducts = paginatedProducts;
  /** Total real de resultados (todas as páginas). */
  const totalProducts = pageQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalProducts / pageSize));
  const pageQueryKey = useMemo(
    () => ["products", currentWorkspace?.id, "page"],
    [currentWorkspace?.id],
  );

  // Produtos selecionados (podem estar noutras páginas): dados leves para as ações em massa.
  const selectedProductsQuery = useSelectedProducts(selectedIds);
  const selectedProducts = useMemo(() => {
    const byId = new Map((selectedProductsQuery.data ?? []).map((p) => [p.id, p]));
    // A página atual tem dados mais frescos depois de edições inline.
    for (const p of paginatedProducts) if (byId.has(p.id)) byId.set(p.id, p);
    return selectedIds.map((id) => byId.get(id)).filter(Boolean) as Product[];
  }, [selectedProductsQuery.data, paginatedProducts, selectedIds]);

  const { data: categories } = useProductCategories();
  const { data: workspaceTags } = useWorkspaceTags();
  const { data: productTypesConfig } = useProductTypes();
  const { data: billingTypesConfig } = useBillingTypes();

  // --- Mutations ---
  const archiveProduct = useArchiveProduct();
  const deleteProduct = useDeleteProduct();
  const deleteProductsBatch = useDeleteProductsBatch();

  /** Atualiza uma linha em todas as páginas em cache (otimista). */
  const patchCachedRows = useCallback((id: string, patch: Partial<Product>) => {
    const snapshot = queryClient.getQueriesData<{ rows: Product[]; total: number }>({ queryKey: pageQueryKey });
    for (const [key, value] of snapshot) {
      if (!value?.rows) continue;
      queryClient.setQueryData(key, { ...value, rows: value.rows.map((p) => (p.id === id ? ({ ...p, ...patch } as Product) : p)) });
    }
    return snapshot;
  }, [queryClient, pageQueryKey]);

  const restoreCachedRows = useCallback((snapshot?: Array<[readonly unknown[], unknown]>) => {
    for (const [key, value] of snapshot ?? []) queryClient.setQueryData(key, value);
  }, [queryClient]);

  // --- Optimistic toggle store_published ---
  const toggleStorePublished = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) => {
      const { error } = await supabase
        .from("products")
        .update({ store_published: published } as any)
        .eq("id", id)
        .eq("workspace_id", currentWorkspace!.id);
      if (error) throw error;
    },
    onMutate: async ({ id, published }) => {
      await queryClient.cancelQueries({ queryKey: pageQueryKey });
      return { snapshot: patchCachedRows(id, { store_published: published } as Partial<Product>) };
    },
    onError: (_err, _vars, context) => {
      restoreCachedRows(context?.snapshot);
      toast.error("Erro ao atualizar visibilidade na loja");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  // --- Optimistic inline field update (price + other editable fields) ---
  const EDITABLE_FIELDS = new Set([
    "base_price", "direct_cost", "operational_cost", "operational_cost_mode", "operational_cost_base",
    "sku", "category", "product_type",
    "total_units", "unit_duration", "validity_days",
    "tax_rate_estimate_pct", "commission_default",
  ]);

  const updateProductPrice = useMutation({
    mutationFn: async ({ id, field, value }: { id: string; field: string; value: string | number | null }) => {
      if (!EDITABLE_FIELDS.has(field)) throw new Error(`Campo não editável: ${field}`);
      const { error } = await supabase
        .from("products")
        .update({ [field]: value, updated_at: new Date().toISOString() } as any)
        .eq("id", id)
        .eq("workspace_id", currentWorkspace!.id);
      if (error) throw error;
    },
    onMutate: async ({ id, field, value }) => {
      await queryClient.cancelQueries({ queryKey: pageQueryKey });
      return { snapshot: patchCachedRows(id, { [field]: value } as Partial<Product>) };
    },
    onError: (_err, _vars, context) => {
      restoreCachedRows(context?.snapshot);
      toast.error("Erro ao atualizar campo");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onSuccess: () => {
      toast.success("Atualizado");
    },
  });

  // --- Regra única: produto pendente de atualização ---
  const isPendingUpdate = useCallback(
    (p: Product) => isPendingUpdateRule(p as unknown as ProductIndexRow, pendingCtx),
    [pendingCtx],
  );

  /**
   * Requisitos mínimos obrigatórios para um produto poder ir para a loja pública:
   * preço válido, imagem, SKU e sem bloqueio do gate AI Commerce.
   * A pesquisa de mercado e a margem são inteligência comercial — não bloqueiam a publicação.
   */
  const isStoreReady = useCallback((p: Product) => {
    const anyP = p as any;
    const hasImage =
      (p.images && p.images.length > 0) ||
      (Array.isArray(anyP.product_images) && anyP.product_images.length > 0);
    if (!p.base_price || p.base_price <= 0) return false;
    if (!hasImage) return false;
    if (!p.sku || p.sku.trim() === "") return false;
    if (anyP.ai_commerce_gate_blocked === true) return false;
    if (p.status === "archived") return false;
    return true;
  }, []);


  // --- Label helpers ---
  const getProductTypeLabel = useCallback((typeCode: string) => {
    const dynamicType = productTypesConfig?.find(t => t.code === typeCode);
    if (dynamicType) return dynamicType.label;
    if (typeCode in productTypeLabels) return productTypeLabels[typeCode as ProductType];
    return typeCode.charAt(0).toUpperCase() + typeCode.slice(1);
  }, [productTypesConfig]);

  const getBillingTypeLabel = useCallback((typeCode: string) => {
    const dynamicType = billingTypesConfig?.find(t => t.code === typeCode);
    if (dynamicType) return dynamicType.label;
    if (typeCode in billingTypeLabels) return billingTypeLabels[typeCode as BillingType];
    return typeCode.charAt(0).toUpperCase() + typeCode.slice(1);
  }, [billingTypesConfig]);

  // Repor a página só quando o utilizador muda realmente pesquisa/filtros/ordenação (não em atualizações de dados)
  const filtersKey = JSON.stringify([debouncedSearch, statusFilter, typeFilter, categoryFilter, billingFilter, storePublishedFilter, pageFilterId, sortBy, sortDirection, pageSize]);
  const prevFiltersKey = useRef(filtersKey);
  useEffect(() => {
    if (prevFiltersKey.current === filtersKey) return;
    prevFiltersKey.current = filtersKey;
    setCurrentPage(1);
  }, [filtersKey]);

  // Nunca ficar numa página inexistente — só depois de o total real estar carregado
  useEffect(() => {
    if (!pageQuery.data || pageQuery.isPlaceholderData) return;
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages, pageQuery.data, pageQuery.isPlaceholderData]);

  // Guardar página e tamanho no endereço para sobreviver a refresh
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const prev = url.search;
    if (currentPage > 1) url.searchParams.set("page", String(currentPage)); else url.searchParams.delete("page");
    if (pageSize !== 25) url.searchParams.set("pageSize", String(pageSize)); else url.searchParams.delete("pageSize");
    if (url.search !== prev) window.history.replaceState(window.history.state, "", url.toString());
  }, [currentPage, pageSize]);

  // --- Product health indicators (catálogo inteiro, filtros base) ---
  const productIndicators = useMemo<ProductIndicators>(() => {
    if (!catalogIndex) return { total: 0, noPrice: 0, noCost: 0, negativeMargin: 0, lowMargin: 0, noImage: 0, pendingUpdate: 0 };
    return computeIndicators(catalogIndex, pendingCtx, indexQuery.data?.total);
  }, [catalogIndex, pendingCtx, indexQuery.data?.total]);

  /** Linhas leves de todo o catálogo filtrado (para o resumo do catálogo). */
  const catalogSummaryProducts = useMemo(
    () => (catalogIndex ?? []) as unknown as Product[],
    [catalogIndex],
  );

  const filtersActive = statusFilter !== "active" || typeFilter !== "all" || categoryFilter !== "all" || billingFilter !== "all" || storePublishedFilter !== undefined || !!activeFilterId;

  // --- Handlers ---
  const handleFilterSelect = useCallback((filterId: string) => {
    if (activeFilterId === filterId) {
      setActiveFilterId(undefined);
      if (filterId.startsWith("type_")) setTypeFilter("all");
      else if (filterId.startsWith("status_")) setStatusFilter("active");
      else if (filterId.startsWith("cat_")) setCategoryFilter("all");
      else if (filterId.startsWith("billing_")) setBillingFilter("all");
      else if (filterId === "store_yes" || filterId === "store_no") setStorePublishedFilter(undefined);
      return;
    }
    setActiveFilterId(filterId);
    setCurrentPage(1);
    if (filterId.startsWith("type_")) setTypeFilter(filterId.replace("type_", ""));
    else if (filterId.startsWith("status_")) setStatusFilter(filterId.replace("status_", ""));
    else if (filterId.startsWith("cat_")) setCategoryFilter(filterId.replace("cat_", ""));
    else if (filterId.startsWith("billing_")) setBillingFilter(filterId.replace("billing_", ""));
    else if (filterId === "store_yes") setStorePublishedFilter(true);
    else if (filterId === "store_no") setStorePublishedFilter(false);
  }, [activeFilterId]);

  const handleClearFilters = useCallback(() => {
    setActiveFilterId(undefined);
    setStatusFilter("active");
    setTypeFilter("all");
    setCategoryFilter("all");
    setBillingFilter("all");
    setStorePublishedFilter(undefined);
    setSearchValue("");
  }, []);

  // Seleciona os artigos visíveis na página atual
  const handleSelectAll = useCallback((checked: boolean) => {
    setSelectedIds(checked ? paginatedProducts.map((p) => p.id) : []);
  }, [paginatedProducts]);

  // Seleciona TODOS os artigos que correspondem aos filtros ativos (todas as páginas, no servidor)
  const [selectingAll, setSelectingAll] = useState(false);
  const handleSelectAllFiltered = useCallback(async () => {
    if (!currentWorkspace?.id) return;
    setSelectingAll(true);
    try {
      const ids = await fetchMatchingProductIds(supabase, currentWorkspace.id, listFilters, {
        pending: pendingCtx,
        index: isComputedSmartFilter(pageFilterId) ? catalogIndex : undefined,
      });
      setSelectedIds(ids);
    } catch (e: any) {
      toast.error("Não foi possível selecionar todos os resultados: " + (e?.message ?? "erro"));
    } finally {
      setSelectingAll(false);
    }
  }, [currentWorkspace?.id, listFilters, pendingCtx, pageFilterId, catalogIndex]);

  const handleSelectOne = useCallback((id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((i) => i !== id)
    );
  }, []);

  const handleArchive = useCallback(async (product: Product) => {
    await archiveProduct.mutateAsync({
      id: product.id,
      archive: product.status === "active",
    });
  }, [archiveProduct]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteConfirmProduct) return;
    await deleteProduct.mutateAsync(deleteConfirmProduct.id);
    setDeleteConfirmProduct(null);
  }, [deleteConfirmProduct, deleteProduct]);

  const handleBulkExport = useCallback(async () => {
    if (selectedIds.length === 0 || !currentWorkspace?.id) return;
    const selected = await fetchProductsByIds<Product>(supabase, currentWorkspace.id, selectedIds, PRODUCT_SELECTION_COLUMNS);
    if (selected.length === 0) return;
    const csv = [
      ["Nome", "Tipo", "Categoria", "Preço", "Cobrança", "Estado"].join(","),
      ...selected.map((p) =>
        [
          escapeCsvField(p.name),
          escapeCsvField(getProductTypeLabel(p.product_type)),
          escapeCsvField(p.category),
          escapeCsvField(p.base_price),
          escapeCsvField(getBillingTypeLabel(p.billing_type)),
          escapeCsvField(productStatusLabels[p.status]),
        ].join(",")
      ),
    ].join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `produtos_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${selected.length} produtos exportados`);
  }, [selectedIds, currentWorkspace?.id, getProductTypeLabel, getBillingTypeLabel]);

  const handleBulkArchive = useCallback(async () => {
    if (selectedIds.length === 0 || !currentWorkspace?.id) return;
    try {
      const n = await updateProductsByIds(supabase, currentWorkspace.id, selectedIds, { status: "archived" });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setSelectedIds([]);
      toast.success(`${n} produtos arquivados`);
    } catch (e: any) {
      toast.error("Erro ao arquivar produtos: " + (e?.message ?? "erro"));
    }
  }, [selectedIds, currentWorkspace?.id, queryClient]);

  // --- Bulk publish/unpublish (em blocos, sem URLs gigantes) ---
  const handleBulkPublish = useCallback(async (published: boolean) => {
    if (selectedIds.length === 0 || !currentWorkspace?.id) return;
    try {
      const n = await updateProductsByIds(supabase, currentWorkspace.id, selectedIds, { store_published: published });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setSelectedIds([]);
      toast.success(`${n} produtos ${published ? "publicados" : "removidos"} da loja`);
    } catch {
      toast.error("Erro ao atualizar visibilidade em massa");
    }
  }, [selectedIds, currentWorkspace?.id, queryClient]);

  /**
   * Publica apenas os produtos selecionados que cumprem os requisitos mínimos da loja.
   * Os restantes ficam intactos e o utilizador é informado de quantos aguardam correção.
   */
  const handleBulkPublishReady = useCallback(async () => {
    if (selectedIds.length === 0 || !currentWorkspace?.id) return;
    const selected = await fetchProductsByIds<Product>(supabase, currentWorkspace.id, selectedIds, PRODUCT_SELECTION_COLUMNS);
    if (selected.length === 0) return;
    const ready = hydrateImages(selected).filter(isStoreReady);
    const skipped = selected.length - ready.length;
    if (ready.length === 0) {
      toast.error(
        `Nenhum dos ${selected.length} produtos selecionados está apto. Falta preço, imagem ou referência.`,
      );
      return;
    }
    try {
      await updateProductsByIds(supabase, currentWorkspace.id, ready.map((p) => p.id), { store_published: true });
    } catch {
      toast.error("Erro ao publicar os produtos aptos");
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["products"] });
    setSelectedIds([]);
    toast.success(
      skipped > 0
        ? `${ready.length} produtos publicados. ${skipped} aguardam preço, imagem ou referência.`
        : `${ready.length} produtos publicados na loja`,
    );
  }, [selectedIds, currentWorkspace?.id, isStoreReady, queryClient]);

  // --- Bulk duplicate ---
  const handleBulkDuplicate = useCallback(async () => {
    if (selectedIds.length === 0 || !currentWorkspace?.id) return;
    const selected = await fetchProductsByIds<Product>(supabase, currentWorkspace.id, selectedIds, PRODUCT_SELECTION_COLUMNS);
    if (selected.length === 0) return;
    const copies = selected.map((p) => ({
      name: `${p.name} (cópia)`,
      product_type: p.product_type,
      category: p.category,
      base_price: p.base_price,
      currency: p.currency,
      billing_type: p.billing_type,
      direct_cost: p.direct_cost,
      operational_cost: p.operational_cost,
      status: "active" as const,
      workspace_id: currentWorkspace!.id,
      created_by: user!.id,
      short_description: p.short_description,
      images: p.images,
    }));
    for (let i = 0; i < copies.length; i += 500) {
      const { error } = await supabase.from("products").insert(copies.slice(i, i + 500));
      if (error) {
        toast.error("Erro ao duplicar produtos: " + error.message);
        queryClient.invalidateQueries({ queryKey: ["products"] });
        return;
      }
    }
    queryClient.invalidateQueries({ queryKey: ["products"] });
    setSelectedIds([]);
    toast.success(`${selected.length} produtos duplicados`);
  }, [selectedIds, currentWorkspace, user, queryClient]);
  const formatCurrency = useCallback((value: number, currency = "EUR") => {
    return new Intl.NumberFormat("pt-PT", { style: "currency", currency }).format(value);
  }, []);

  // --- Keyboard shortcuts ---
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ctrl/Cmd+F → focus search
      if ((e.ctrlKey || e.metaKey) && e.key === "f" && activeTab === "products") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      // Escape → clear selection or close sidebar
      if (e.key === "Escape") {
        if (selectedIds.length > 0) {
          setSelectedIds([]);
        } else if (showFilterSidebar) {
          setShowFilterSidebar(false);
        }
      }
      // Ctrl/Cmd+A → select all on current page
      if ((e.ctrlKey || e.metaKey) && e.key === "a" && activeTab === "products") {
        const target = e.target as HTMLElement;
        if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
        e.preventDefault();
        setSelectedIds(paginatedProducts.map(p => p.id));
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [activeTab, selectedIds.length, showFilterSidebar, paginatedProducts]);

  return {
    currentWorkspace,
    products, isLoading, refetch,
    categories, workspaceTags, productTypesConfig, billingTypesConfig,
    filteredProducts, paginatedProducts, totalProducts, totalPages,
    productIndicators, catalogSummaryProducts, catalogIndexLoading: indexQuery.isLoading,
    selectedProducts, selectingAll, listFilters, pendingCtx,
    toggleStorePublished, archiveProduct, deleteProduct, deleteProductsBatch,
    updateProductPrice,
    statusFilter, typeFilter, categoryFilter, billingFilter, storeFilter,
    storePublishedFilter,
    activeFilterId, filtersActive,
    handleFilterSelect, handleClearFilters,
    setStatusFilter, setTypeFilter, setCategoryFilter, setStoreFilter,
    searchValue, setSearchValue, sortValue, setSortValue,
    currentPage, setCurrentPage, pageSize, setPageSize,
    selectedIds, setSelectedIds, handleSelectAll, handleSelectAllFiltered, handleSelectOne,
    activeTab, setActiveTab,
    showFilterSidebar, setShowFilterSidebar,
    createOpen, setCreateOpen,
    batchImportOpen, setBatchImportOpen,
    editProduct, setEditProduct,
    detailProduct, setDetailProduct,
    scannerOpen, setScannerOpen,
    scanResultOpen, setScanResultOpen,
    scannedBarcode, handleBarcodeScan, scanLoading, scanResult, resetScan,
    deleteConfirmProduct, setDeleteConfirmProduct,
    bulkDeleteOpen, setBulkDeleteOpen,
    bulkCostOpen, setBulkCostOpen,
    handleArchive, handleDeleteConfirm,
    handleBulkExport, handleBulkArchive, handleBulkPublish, handleBulkPublishReady, handleBulkDuplicate,
    isPendingUpdate, isStoreReady,
    visibleColumns, setVisibleColumns, columnOrder, setColumnOrder,
    colWidths, tableRef,
    searchInputRef,
    getProductTypeLabel, getBillingTypeLabel, formatCurrency,
  };
}
