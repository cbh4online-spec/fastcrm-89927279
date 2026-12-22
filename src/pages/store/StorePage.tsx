import { useState, useMemo, useEffect } from "react";
import { useParams, useSearchParams } from "@/lib/router-compat";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreCartDrawer } from "@/components/store/StoreCartDrawer";
import { StoreCouponBanner } from "@/components/store/sections/StoreCouponBanner";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreCookieConsent } from "@/components/store/StoreCookieConsent";
import { StoreAIAdvisor } from "@/components/store/StoreAIAdvisor";
import { StoreVisitorTracker } from "@/components/store/StoreVisitorTracker";
import { StoreCompareBar } from "@/components/store/StoreCompareBar";
import { StoreCompareModal } from "@/components/store/StoreCompareModal";
import { StoreCompareProvider } from "@/contexts/StoreCompareContext";
import { StoreVatProvider } from "@/contexts/StoreVatContext";
import { countActiveFilters, type StoreFilters } from "@/components/store/StoreFilterSidebar";
import {
  applyClientFilters,
  applyClientSort,
  isServerSort,
} from "@/lib/store/catalogClientFilters";
import { readCategoryParam, withCategoryParam } from "@/lib/store/categoryUrlParam";
import { shouldShowCategoryCards } from "@/lib/store/storefrontSections";

import { StoreSeoHead } from "@/components/store/storefront/StoreSeoHead";
import { StoreHeroSections } from "@/components/store/storefront/StoreHeroSections";
import { StoreCatalogSection } from "@/components/store/storefront/StoreCatalogSection";
import { StoreExitIntentPopup } from "@/components/store/StoreExitIntentPopup";
import { exitPopupAppliesTo, parseProductPageConfig } from "@/lib/store/productPageConfig";
import { StorePersonalizedSection } from "@/components/store/StorePersonalizedSection";
import {
  useStoreProducts,
  useStoreCategories,
  useInfiniteStoreProducts,
  useStoreBrandFacets,
  useStoreAttributeFacets,
  ATTRIBUTE_FACETS_MAX_PRODUCTS,
} from "@/hooks/useStoreProducts";
import { brandKey, expandBrandVariants, type BrandFacet } from "@/lib/store/brandFacets";
import {
  buildAttributeFacets,
  countAttributeFacets,
  countFacetValues,
} from "@/lib/store/attributeFacets";
import { findMenuCategory } from "@/lib/store/categoryTree";
import { useStoreTierPricing } from "@/hooks/useStoreTierPricing";
import { usePublicStoreSettings } from "@/hooks/useStoreSettings";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";
import { useBatchReviewStats, useProductSalesCount } from "@/hooks/useProductSalesCount";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { useC2CStorefrontProducts } from "@/hooks/useC2CStorefrontProducts";
import { StoreShareButtons } from "@/components/store/StoreShareButtons";
import { getShareUrl } from "@/utils/getShareUrl";
import { Loader2 } from "lucide-react";
import { Helmet } from "react-helmet-async";
import {
  getTemplate,
  readPreviewRequest,
} from "@/lib/store/templates/storeTemplates";
import { useStorefrontTemplate } from "@/hooks/store/useStoreTemplate";
import {
  FurnitureBenefitsBar,
  FurnitureHome,
  FurnitureRoomNav,
  useFurnitureLayout,
} from "@/components/store/templates/furniture/FurnitureStorefront";

const NO_BRAND_FACETS: BrandFacet[] = [];

export default function StorePage() {
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get("q") || "";
  const [search, setSearch] = useState(queryParam);
  const [otherFilters, setOtherFilters] = useState<
    Omit<StoreFilters, "categoryId">
  >({});
  // A categoria vive no endereço (?category=) — fonte única, suporta links diretos e voltar/avançar
  const urlCategoryId = readCategoryParam(searchParams);
  const filters = useMemo<StoreFilters>(
    () => ({ ...otherFilters, categoryId: urlCategoryId }),
    [otherFilters, urlCategoryId],
  );
  const setFilters = (
    update: StoreFilters | ((f: StoreFilters) => StoreFilters),
  ) => {
    const next = typeof update === "function" ? update(filters) : update;
    const { categoryId, ...rest } = next;
    const categoryChanged = (categoryId || undefined) !== urlCategoryId;
    // Marcas e características dependem da categoria: ao mudar de categoria recomeçam,
    // para não ficar um filtro escolhido que já não aparece na lista (e zero resultados).
    setOtherFilters(
      categoryChanged
        ? { ...rest, brands: undefined, attributes: undefined }
        : rest,
    );
    if (categoryChanged) {
      setSearchParams((prev) => withCategoryParam(prev, categoryId), {
        replace: false,
      });
    }
  };

  // Mantém a pesquisa sincronizada com o endereço (?q=)
  useEffect(() => {
    setSearch(queryParam);
  }, [queryParam]);

  const {
    workspaceId: wsId,
    slug: wsSlug,
    isLoading: isResolving,
  } = useResolveStoreWorkspace(workspaceSlug);

  const { data: storeSettings } = usePublicStoreSettings(wsId);
  // Definições por loja (store_settings.product_page_config): pop-up promocional e tipo de cada filtro
  const pageConfig = useMemo(
    () => parseProductPageConfig((storeSettings as any)?.product_page_config),
    [storeSettings],
  );
  const { data: categories = [] } = useStoreCategories(wsId);
  const { data: categoryBrandFacets = NO_BRAND_FACETS } = useStoreBrandFacets(
    wsId,
    filters.categoryId,
  );
  const selectedCategory = useMemo(
    () => findMenuCategory(categories, filters.categoryId)?.category,
    [categories, filters.categoryId],
  );
  const { data: attributeData, isLoading: attributeFacetsLoading } = useStoreAttributeFacets(
    wsId,
    filters.categoryId,
    selectedCategory?.product_count,
  );
  // Contagens dependentes: cada filtro conta os produtos que cumprem os outros filtros
  // escolhidos (características, marca e preço), em memória, sem novos pedidos.
  // Características da categoria com o tipo escolhido pela loja (caixas, barra ou escondida).
  const baseAttributeFacets = useMemo(
    () =>
      attributeData
        ? buildAttributeFacets(
            attributeData.source,
            pageConfig.attribute_filter_modes,
          )
        : [],
    [attributeData, pageConfig.attribute_filter_modes],
  );
  const { attributeFacets, brandFacets } = useMemo(() => {
    if (!attributeData)
      return { attributeFacets: [], brandFacets: categoryBrandFacets };
    const selection = {
      attributes: filters.attributes,
      brands: filters.brands,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
    };
    const counts = countFacetValues(attributeData.rows, selection);
    return {
      attributeFacets: countAttributeFacets(
        baseAttributeFacets,
        attributeData.rows,
        selection,
        counts,
      ),
      brandFacets: categoryBrandFacets.map((b) => ({
        ...b,
        count: counts.brands.get(brandKey(b.value)) || 0,
      })),
    };
  }, [
    attributeData,
    baseAttributeFacets,
    categoryBrandFacets,
    filters.attributes,
    filters.brands,
    filters.minPrice,
    filters.maxPrice,
  ]);
  const attributeHint =
    selectedCategory &&
    (selectedCategory.product_count ?? 0) > ATTRIBUTE_FACETS_MAX_PRODUCTS &&
    selectedCategory.children?.length
      ? "Escolha uma subcategoria para ver filtros por características (resolução, lente, cor…)."
      : null;
  const brandVariants = useMemo(
    () => expandBrandVariants(filters.brands, categoryBrandFacets),
    [filters.brands, categoryBrandFacets],
  );

  const {
    data: infiniteData,
    isLoading,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteStoreProducts({
    workspaceId: wsId,
    categoryId: filters.categoryId,
    search,
    sortBy: isServerSort(filters.sortBy) ? filters.sortBy : undefined,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    brands: brandVariants,
    attributes: filters.attributes,
  });

  const allStoreProducts = useMemo(
    () => infiniteData?.pages.flatMap((p) => p.items) ?? [],
    [infiniteData],
  );

  const sentinelRef = useInfiniteScroll({
    hasNextPage: !!hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  });

  const { data: featuredProducts = [] } = useStoreProducts({
    workspaceId: wsId,
    featured: true,
  });
  const { data: tierPricing } = useStoreTierPricing(wsId);
  const { items: recentlyViewed } = useRecentlyViewed(wsId || "");
  const { data: reviewStats } = useBatchReviewStats(wsId);
  const { data: salesCounts } = useProductSalesCount(wsId);

  // C2C
  const c2cEnabled = storeSettings?.c2c_enabled ?? false;
  const mappedC2CProducts = useC2CStorefrontProducts(wsId, c2cEnabled);

  const allProducts = useMemo(
    () => [...allStoreProducts, ...mappedC2CProducts] as any[],
    [allStoreProducts, mappedC2CProducts],
  );

  const catalogTotal =
    (infiniteData?.pages[0]?.total ?? 0) + mappedC2CProducts.length;

  // Filtros e ordenações não cobertos pela consulta ao servidor
  const products = useMemo(() => {
    const ctx = { reviewStats, salesCounts };
    return applyClientSort(
      applyClientFilters(allProducts, filters, ctx),
      filters.sortBy,
      ctx,
    );
  }, [allProducts, filters, reviewStats, salesCounts]);

  const storeName = storeSettings?.store_name || "Loja";
  const activeFilterCount = countActiveFilters(filters);
  const showHero = !search && activeFilterCount === 0;
  const isFiltering = !!search || activeFilterCount > 0;
  const dealProducts = featuredProducts.filter(
    (p) => p.stock_status !== "out_of_stock",
  );

  // Template da loja (Templates da loja): publicado, ou rascunho em pré-visualização (membros).
  const previewRequest = useMemo(
    () => readPreviewRequest(searchParams),
    [searchParams],
  );
  const storefrontTemplate = useStorefrontTemplate(wsId, previewRequest);
  const templateConfig = storefrontTemplate.config;
  // Templates com secções (Casa & Mobiliário, Tecnologia & Segurança, Promoções primeiro, Essencial).
  const templateDef = getTemplate(templateConfig.template);
  const isFurniture = templateDef.sections.length > 0;
  const isPreview = storefrontTemplate.isPreview;
  const { layout: furnitureLayout } = useFurnitureLayout(
    templateConfig,
    isFurniture ? wsId : undefined,
  );

  if (isResolving || (wsId && storefrontTemplate.isLoading)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <StoreVatProvider
      pricesIncludeVat={storeSettings?.prices_include_vat ?? true}
      vatRate={storeSettings?.vat_rate ?? 23}
      isB2B={tierPricing?.isB2B ?? false}
    >
      <StoreCompareProvider>
        <>
          <StoreSeoHead
            storeName={storeName}
            wsSlug={wsSlug}
            storeSettings={storeSettings}
            products={allProducts}
          />

          <div className="min-h-screen bg-background">
            {isPreview && (
              <>
                <Helmet>
                  <meta name="robots" content="noindex, nofollow" />
                </Helmet>
                <div
                  role="status"
                  className="bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-950 sm:text-sm"
                >
                  Pré-visualização do rascunho: os clientes continuam a ver a
                  versão publicada.
                </div>
              </>
            )}
            {!isPreview && (
              <StoreVisitorTracker
                workspaceId={wsId}
                currentPage={`/store/${wsSlug}`}
              />
            )}
            {isFurniture && (
              <FurnitureBenefitsBar
                config={templateConfig}
                primaryColor={storeSettings?.primary_color}
              />
            )}
            <StoreCouponBanner workspaceId={wsId} />

            <StoreHeader
              storeName={storeName}
              logoUrl={storeSettings?.logo_url || undefined}
              onSearch={setSearch}
              workspaceSlug={wsSlug}
              categories={categories}
              onSelectCategory={(id) =>
                setFilters((f) => ({ ...f, categoryId: id }))
              }
              products={allProducts}
            />
            <StoreCartDrawer workspaceSlug={wsSlug} />

            {isFurniture &&
              furnitureLayout &&
              templateConfig.sections.some(
                (s) => s.id === "rooms_nav" && s.visible,
              ) && (
                <FurnitureRoomNav
                  rooms={furnitureLayout.rooms}
                  selectedCategoryId={filters.categoryId}
                  label={
                    templateDef.wording === "rooms" ? "Divisões" : "Categorias"
                  }
                />
              )}

            {showHero && isFurniture && wsId && (
              <FurnitureHome
                config={templateConfig}
                layout={furnitureLayout}
                workspaceId={wsId}
                wsSlug={wsSlug}
                storeName={storeName}
                storeDescription={storeSettings?.store_description}
                bannerUrl={storeSettings?.banner_url}
                primaryColor={storeSettings?.primary_color}
                featuredProducts={featuredProducts}
                tierPricing={tierPricing}
                salesCounts={salesCounts}
                brandFacets={brandFacets}
                onSelectBrand={(brand) => {
                  setFilters((f) => ({ ...f, brands: [brand] }));
                  document
                    .getElementById("catalogo")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              />
            )}

            {showHero && !isFurniture && (
              <StoreHeroSections
                categories={categories}
                featuredProducts={featuredProducts}
                dealProducts={dealProducts}
                allProducts={allProducts}
                salesCounts={salesCounts}
                tierPricing={tierPricing}
                wsSlug={wsSlug}
                storeName={storeName}
                storeDescription={storeSettings?.store_description}
                bannerUrl={storeSettings?.banner_url}
                filters={filters}
                onFilterChange={setFilters}
                showCategoryCards={shouldShowCategoryCards(storeSettings)}
              />
            )}

            <div id="catalogo" className="scroll-mt-4" />
            <StoreCatalogSection
              products={products}
              allProducts={allProducts}
              categories={categories}
              filters={filters}
              onFiltersChange={setFilters}
              search={search}
              onClearSearch={() => setSearch("")}
              storeName={storeName}
              brandFacets={brandFacets}
              attributeFacets={attributeFacets}
              attributeHint={attributeHint}
              attributeFacetsLoading={attributeFacetsLoading}
              totalCount={catalogTotal}

              isLoading={isLoading}
              isFiltering={isFiltering}
              showHero={showHero}
              wsSlug={wsSlug}
              wsId={wsId}
              tierPricing={tierPricing}
              reviewStats={reviewStats}
              salesCounts={salesCounts}
              recentlyViewed={recentlyViewed}
              sentinelRef={sentinelRef as never}
              hasNextPage={!!hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              fetchNextPage={fetchNextPage}
            />

            {/* Personalized Recommendations */}
            {showHero && recentlyViewed.length > 0 && (
              <div className="container mx-auto px-4">
                <StorePersonalizedSection
                  recentlyViewed={recentlyViewed}
                  allProducts={allProducts}
                  workspaceSlug={wsSlug}
                  workspaceId={wsId}
                  tierPricing={tierPricing}
                  reviewStats={reviewStats}
                  salesCounts={salesCounts}
                />
              </div>
            )}

            {/* Share Buttons */}
            <div className="container mx-auto px-4 py-4 flex justify-end">
              <StoreShareButtons
                url={getShareUrl("store", wsSlug)}
                title={storeName}
                description={storeSettings?.store_description || undefined}
                image={
                  storeSettings?.banner_url ||
                  storeSettings?.logo_url ||
                  undefined
                }
              />
            </div>

            <StoreFooter
              workspaceSlug={wsSlug}
              storeName={storeName}
              categories={categories}
              footerText={storeSettings?.footer_text}
              pricesIncludeVat={storeSettings?.prices_include_vat ?? true}
              vatRate={storeSettings?.vat_rate ?? 23}
            />

            {allProducts.length > 0 && (
              <StoreAIAdvisor
                workspaceId={(allProducts[0] as any).workspace_id}
                workspaceSlug={wsSlug}
              />
            )}
            <StoreCompareBar />
            <StoreCompareModal
              workspaceSlug={wsSlug}
              tierPricing={tierPricing}
              reviewStats={reviewStats}
            />

            {/* Pop-up promocional: só nas lojas que o ativam, com as condições definidas por cada loja */}
            {!isPreview &&
              wsId &&
              exitPopupAppliesTo(pageConfig.exit_popup, "home") && (
                <StoreExitIntentPopup
                  storeKey={wsId}
                  config={pageConfig.exit_popup}
                />
              )}
            <StoreCookieConsent storeSlug={wsSlug} />
          </div>
        </>
      </StoreCompareProvider>
    </StoreVatProvider>
  );
}
