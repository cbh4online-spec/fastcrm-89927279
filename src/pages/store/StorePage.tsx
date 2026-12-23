import { useState, useMemo, useEffect, useRef } from "react";
import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "@/lib/router-compat";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreCartDrawer } from "@/components/store/StoreCartDrawer";
import { StoreCouponBanner } from "@/components/store/sections/StoreCouponBanner";
import { StoreCommunityBanner } from "@/components/store/StoreCommunity";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreCookieConsent } from "@/components/store/StoreCookieConsent";
import { StoreAIAdvisor } from "@/components/store/StoreAIAdvisor";
import { StoreVisitorTracker } from "@/components/store/StoreVisitorTracker";
import { StoreCompareBar } from "@/components/store/StoreCompareBar";
import { StoreCompareModal } from "@/components/store/StoreCompareModal";
import { StoreCompareProvider } from "@/contexts/StoreCompareContext";
import { StoreVatProvider } from "@/contexts/StoreVatContext";
import {
  countActiveFilters,
  type StoreFilters,
} from "@/components/store/StoreFilterSidebar";
import {
  applyClientFilters,
  applyClientSort,
  isServerSort,
} from "@/lib/store/catalogClientFilters";
import {
  readCategoryParam,
  storeCategoryHref,
  withCategoryParam,
} from "@/lib/store/categoryUrlParam";
import { shouldShowCategoryCards } from "@/lib/store/storefrontSections";

import { StoreCategoryLinksProvider } from "@/components/store/StoreCategoryLinks";
import { StoreSeoHead } from "@/components/store/storefront/StoreSeoHead";
import { StoreHeroSections } from "@/components/store/storefront/StoreHeroSections";
import { StoreCatalogSection } from "@/components/store/storefront/StoreCatalogSection";
import { StoreExitIntentPopup } from "@/components/store/StoreExitIntentPopup";
import {
  exitPopupAppliesTo,
  parseProductPageConfig,
} from "@/lib/store/productPageConfig";
import { StorePersonalizedSection } from "@/components/store/StorePersonalizedSection";
import {
  useStoreProducts,
  useStoreCategories,
  useStoreCategorySlugs,
  useInfiniteStoreProducts,
  useStoreBrandFacets,
  useStoreAttributeFacets,
  ATTRIBUTE_FACETS_MAX_PRODUCTS,
} from "@/hooks/useStoreProducts";
import {
  brandKey,
  expandBrandVariants,
  type BrandFacet,
} from "@/lib/store/brandFacets";
import {
  buildAttributeFacets,
  countAttributeFacets,
  countFacetValues,
} from "@/lib/store/attributeFacets";
import { storeCategoryPath } from "@/lib/store/storeCategoryPath";
import {
  parseStoreListPage,
  STORE_LIST_PAGE_PARAM,
  STORE_LIST_PAGE_SIZE,
  storeListPageCount,
  storeListPageUrl,
} from "@/lib/store/storeListPage";
import { readStoreBoot } from "@/lib/store/storeBoot";
import { findMenuCategory } from "@/lib/store/categoryTree";
import { useStoreTierPricing } from "@/hooks/useStoreTierPricing";
import { usePublicStoreSettings } from "@/hooks/useStoreSettings";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";
import {
  useBatchReviewStats,
  useProductSalesCount,
} from "@/hooks/useProductSalesCount";
import { trackSearch } from "@/lib/ecommerceTracking";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { useC2CStorefrontProducts } from "@/hooks/useC2CStorefrontProducts";
import { StoreShareButtons } from "@/components/store/StoreShareButtons";
import { getShareUrl } from "@/utils/getShareUrl";
import { useStoreCategoryContent } from "@/hooks/store/useStoreCategoryContent";
import { StoreCategoryContent } from "@/components/store/storefront/StoreCategoryContent";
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

/** Filtros e pesquisa que passam da página inicial para a página da categoria (são rotas diferentes). */
interface CarriedState {
  storeFilters?: Omit<StoreFilters, "categoryId"> | undefined;
  storeSearch?: string | undefined;
}

export default function StorePage() {
  const { workspaceSlug, categorySlug } = useParams<{
    workspaceSlug: string;
    categorySlug?: string;
  }>();
  const navigate = useNavigate();
  const carried = useLocation().state as CarriedState | null;
  const {
    workspaceId: wsId,
    slug: wsSlug,
    isLoading: isResolving,
    notFound: storeNotFound,
  } = useResolveStoreWorkspace(workspaceSlug);
  const categorySlugs = useStoreCategorySlugs(wsId);
  const [searchParams] = useSearchParams();
  const queryParam = searchParams.get("q") || "";
  const [search, setSearch] = useState(
    queryParam || carried?.storeSearch || "",
  );
  const [otherFilters, setOtherFilters] = useState<
    Omit<StoreFilters, "categoryId">
  >(carried?.storeFilters ?? {});
  // A categoria vive no endereço (/categoria/<nome>) — fonte única, suporta links diretos e voltar/avançar.
  // Os endereços antigos (?category=<id>) são reencaminhados mais abaixo.
  const slugCategoryId = useMemo(() => {
    if (!categorySlug) return undefined;
    if (!categorySlugs) {
      // Enquanto as categorias não chegam, vale a que veio no HTML desta página.
      const booted = readStoreBoot()?.category;
      return booted?.slug === categorySlug ? booted.id : undefined;
    }
    for (const [id, slug] of categorySlugs)
      if (slug === categorySlug) return id;
    return undefined;
  }, [categorySlug, categorySlugs]);
  const urlCategoryId = categorySlug
    ? slugCategoryId
    : readCategoryParam(searchParams);
  /** Página de categoria ainda sem saber qual é: não pede o catálogo inteiro entretanto. */
  const categoryPending = !!categorySlug && !slugCategoryId;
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
      const query = withCategoryParam(searchParams, undefined).toString();
      navigate(
        categoryId
          ? storeCategoryHref(wsSlug, categorySlugs, searchParams, categoryId)
          : `/store/${encodeURIComponent(wsSlug)}${query ? `?${query}` : ""}`,
        {
          state: {
            storeFilters: { ...rest, brands: undefined, attributes: undefined },
            storeSearch: search,
          } satisfies CarriedState,
        },
      );
    }
  };

  // Mantém a pesquisa sincronizada com o endereço (?q=)
  const lastQuery = useRef(queryParam);
  useEffect(() => {
    if (lastQuery.current === queryParam) return;
    lastQuery.current = queryParam;
    setSearch(queryParam);
  }, [queryParam]);

  useEffect(() => trackSearch(search), [search]);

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
  const { data: attributeData, isLoading: attributeFacetsLoading } =
    useStoreAttributeFacets(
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

  // Página da lista no endereço (/categoria/x?page=2). Com pesquisa, filtros ou outra ordem começa sempre do início.
  const isPlainList =
    !!categorySlug &&
    !search &&
    !filters.sortBy &&
    countActiveFilters(filters) <= 1;
  const listPage = isPlainList
    ? parseStoreListPage(searchParams.get(STORE_LIST_PAGE_PARAM))
    : 1;

  const {
    data: infiniteData,
    isLoading,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteStoreProducts({
    workspaceId: categoryPending ? undefined : wsId,
    categoryId: filters.categoryId,
    search,
    sortBy: isServerSort(filters.sortBy) ? filters.sortBy : undefined,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    brands: brandVariants,
    attributes: filters.attributes,
    startAt: (listPage - 1) * STORE_LIST_PAGE_SIZE,
  });

  const allStoreProducts = useMemo(
    () => infiniteData?.pages.flatMap((p) => p.items) ?? [],
    [infiniteData],
  );

  // Texto da categoria no fim da lista: nessas páginas os produtos seguintes abrem no botão
  // «Carregar mais», senão o carregamento automático empurrava sempre o texto para baixo.
  const { data: categoryContent, isLoading: categoryContentLoading } =
    useStoreCategoryContent(wsId, selectedCategory?.id);
  const showCategoryContent = !!categoryContent && !search && listPage === 1;
  const sentinelRef = useInfiniteScroll({
    hasNextPage:
      !!hasNextPage && !showCategoryContent && !categoryContentLoading,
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

  const listPages = storeListPageCount(infiniteData?.pages[0]?.total ?? 0);
  const listPageHref = (page: number) =>
    isPlainList && page >= 1 && page <= listPages
      ? storeListPageUrl(storeCategoryPath(wsSlug, categorySlug!), page)
      : undefined;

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
  const { layout: furnitureLayout, isLoading: roomsLoading } =
    useFurnitureLayout(templateConfig, isFurniture ? wsId : undefined);
  const showRoomsNav =
    isFurniture &&
    templateConfig.sections.some((s) => s.id === "rooms_nav" && s.visible);

  // Categoria que não existe ou deixou de estar visível: volta à página inicial da loja.
  if (categoryPending && (categorySlugs || storeNotFound)) {
    return <Navigate to={`/store/${encodeURIComponent(wsSlug)}`} replace />;
  }
  // Página da lista que já não existe (a categoria encolheu): volta à primeira.
  if (infiniteData && listPage > listPages) {
    return <Navigate to={listPageHref(1)!} replace />;
  }
  // Endereço antigo (?category=<id>) de uma categoria com endereço próprio.
  if (!categorySlug && urlCategoryId && categorySlugs?.has(urlCategoryId)) {
    return (
      <Navigate
        to={storeCategoryHref(
          wsSlug,
          categorySlugs,
          searchParams,
          urlCategoryId,
        )}
        replace
      />
    );
  }

  if (
    isResolving ||
    categoryPending ||
    (wsId && storefrontTemplate.isLoading)
  ) {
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
        <StoreCategoryLinksProvider wsSlug={wsSlug} slugs={categorySlugs}>
          {/* Enquanto a categoria não é conhecida fica o <head> que veio no HTML: nunca o canonical da página inicial. */}
          {(!categorySlug || selectedCategory) && (
            <StoreSeoHead
              storeName={storeName}
              wsSlug={wsSlug}
              storeSettings={storeSettings}
              products={allProducts}
              homeTitle={pageConfig.seo_home_title}
              category={
                selectedCategory && categorySlugs?.has(selectedCategory.id)
                  ? {
                      name: selectedCategory.name,
                      description: selectedCategory.description,
                      path: storeCategoryPath(
                        wsSlug,
                        categorySlugs.get(selectedCategory.id)!,
                      ),
                      page: listPage,
                      subcategories: (selectedCategory.children ?? []).map(
                        (c) => c.name,
                      ),
                    }
                  : undefined
              }
            />
          )}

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

            {showRoomsNav && furnitureLayout && (
              <FurnitureRoomNav
                rooms={furnitureLayout.rooms}
                selectedCategoryId={filters.categoryId}
                label={
                  templateDef.wording === "rooms" ? "Divisões" : "Categorias"
                }
              />
            )}
            {/* Guarda a altura da faixa: chega depois dos produtos e empurrava a página para baixo. */}
            {showRoomsNav && !furnitureLayout && roomsLoading && (
              <div
                aria-hidden="true"
                className="h-[47px] border-b bg-background"
              />
            )}

            {/* Com slides, nenhum título da página inicial diz o que é a loja: fica para leitores de ecrã e Google. */}
            {showHero && isFurniture && templateConfig.slides.length > 0 && (
              <h1 className="sr-only">
                {pageConfig.seo_home_title || storeName}
              </h1>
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
                afterHero={<StoreCommunityBanner workspaceId={wsId} />}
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
            {showHero && !isFurniture && (
              <StoreCommunityBanner workspaceId={wsId} />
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
              previousPageHref={
                listPage > 1 ? listPageHref(listPage - 1) : undefined
              }
              nextPageHref={listPageHref(listPage + 1)}
            />

            {showCategoryContent && selectedCategory && (
              <StoreCategoryContent
                content={categoryContent}
                categoryName={selectedCategory.name}
              />
            )}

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
        </StoreCategoryLinksProvider>
      </StoreCompareProvider>
    </StoreVatProvider>
  );
}
