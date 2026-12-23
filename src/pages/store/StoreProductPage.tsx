import { formatStorePrice } from "@/lib/store/formatStorePrice";
import {
  useParams,
  Link,
  useNavigate,
  useSearchParams,
} from "@/lib/router-compat";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { ProductSeoHead } from "@/components/store/storefront/ProductSeoHead";
import { AICommerceProductExtras } from "@/components/ai-commerce/AICommerceProductExtras";
import { trackCommerceEvent } from "@/lib/ai-commerce/tracking";
import { StoreProductDescription } from "@/components/store/StoreProductDescription";
import { StoreProductTags } from "@/components/store/StoreProductTags";
import { StoreProductHighlights } from "@/components/store/StoreProductHighlights";
import {
  StoreProductAIContext,
  StoreProductAIFaq,
} from "@/components/store/sections/StoreProductAIContent";
import { useStoreProductAICommerce } from "@/hooks/useStoreProductAICommerce";
import { resolveStoreProductContent } from "@/lib/store/productContent";
import { humanizeSpecKey, filterValidSpecs } from "@/utils/specLabels";
import {
  readAdditionalSpecKeys,
  splitAdditionalSpecs,
} from "@/lib/products/supplierAttributes";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreProductViewTracker } from "@/components/store/StoreProductViewTracker";
import { StoreVisitorTracker } from "@/components/store/StoreVisitorTracker";
import { StoreCartDrawer } from "@/components/store/StoreCartDrawer";
import { StoreImageZoom } from "@/components/store/StoreImageZoom";
import { StoreStickyAddToCart } from "@/components/store/StoreStickyAddToCart";
import { StoreMobileConversionBar } from "@/components/store/StoreMobileConversionBar";
import { StoreOfferCountdown } from "@/components/store/StoreOfferCountdown";
import { StoreAddToCartAnimation } from "@/components/store/StoreAddToCartAnimation";
import { StoreCommunityInvite } from "@/components/store/StoreCommunity";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreCookieConsent } from "@/components/store/StoreCookieConsent";
import { PriceHistoryChart } from "@/components/store/PriceHistoryChart";
import { PriceComparisonWidget } from "@/components/store/PriceComparisonWidget";
import { StoreRecentlyViewed } from "@/components/store/sections/StoreRecentlyViewed";
import { StoreLoyaltyWidget } from "@/components/store/StoreLoyaltyWidget";
import { StoreShareButtons } from "@/components/store/StoreShareButtons";
import { getShareUrl } from "@/utils/getShareUrl";
import {
  useStoreProduct,
  usePublicCategoryVisibility,
  useStoreCategorySlugs,
  useStoreCategoryTree,
} from "@/hooks/useStoreProducts";
import { getPublicBaseUrl } from "@/utils/getPublicDomain";
import {
  categoryTrail,
  storeCategoryPath,
} from "@/lib/store/storeCategoryPath";
import { storeCategoryHref } from "@/lib/store/categoryUrlParam";
import { publicCategoryLabel } from "@/lib/store/categoryTree";
import { useStoreCart } from "@/contexts/StoreCartContext";
import {
  useStoreTierPricing,
  getStorePrice,
} from "@/hooks/useStoreTierPricing";
import { StoreProductBadges } from "@/components/store/StoreProductBadges";
import { isEmptyHousingSku, housingBaseSku } from "@/lib/store/emptyHousing";
import { StoreStockLevel } from "@/components/store/StoreStockLevel";
import { StoreProductConditionBadge } from "@/components/store/StoreProductConditionBadge";
import { StoreOfferDialog } from "@/components/store/StoreOfferDialog";
import { StorePurchasePanel } from "@/components/store/purchase/StorePurchasePanel";
import {
  StoreProductOptionsPicker,
  type OptionSelection,
} from "@/components/store/purchase/StoreProductOptionsPicker";
import {
  describeOptionProblem,
  formatOptionDelta,
  parseStoreOptions,
  roundMoney,
  validateStoreOptionSelection,
  withOptionAvailability,
} from "@/lib/store/productOptions";
import {
  useStoreAvailabilityDefault,
  useStoreAvailabilityDisplay,
} from "@/hooks/useStoreAvailability";
import { toast } from "sonner";

import { StorePriceRequestDialog } from "@/components/store/StorePriceRequestDialog";
import { StoreProductAlertWidget } from "@/components/store/StoreProductAlertWidget";
import { StoreBoughtTogether } from "@/components/store/sections/StoreBoughtTogether";
import { StoreAIAccessories } from "@/components/store/sections/StoreAIAccessories";
import { StoreRelatedProducts } from "@/components/store/sections/StoreRelatedProducts";
import { StoreCompatibleProducts } from "@/components/store/sections/StoreCompatibleProducts";
import { StoreProductRelationGroups } from "@/components/store/sections/StoreProductRelationGroups";
import { useStoreProductRelations } from "@/hooks/store/useStoreProductRelations";
import {
  StoreProductDocuments,
  useStoreProductDocuments,
} from "@/components/store/sections/StoreProductDocuments";
import { StoreProductTabs } from "@/components/store/sections/StoreProductTabs";
import { readPreviewRequest } from "@/lib/store/templates/storeTemplates";
import { useStorefrontTemplate } from "@/hooks/store/useStoreTemplate";
import { resolveProductHighlights } from "@/lib/store/productHighlights";
import { cleanPackageContents } from "@/lib/store/productTabs";
import {
  StoreKlarnaNote,
  StorePaymentMarks,
} from "@/components/store/StorePaymentMarks";
import { isRecurringBilling } from "@/lib/store/storeKlarna";
import { StoreTrustStrip } from "@/components/store/StoreTrustStrip";
import { StoreDecisionNudge } from "@/components/store/StoreDecisionNudge";
import { StoreProductSections } from "@/components/store/sections/StoreProductSections";
import { StoreProductBundles } from "@/components/store/sections/StoreProductBundles";
import { StoreProductQA } from "@/components/store/sections/StoreProductQA";
import { StoreCheaperAlternatives } from "@/components/store/sections/StoreCheaperAlternatives";
import {
  exitPopupAppliesTo,
  parseProductPageConfig,
} from "@/lib/store/productPageConfig";
import { StoreExitIntentPopup } from "@/components/store/StoreExitIntentPopup";

import { StoreAIAdvisor } from "@/components/store/StoreAIAdvisor";
import { StoreWhatsAppButton } from "@/components/store/StoreWhatsAppButton";
import { StoreReviewsSection } from "@/components/store/StoreReviewsSection";
import {
  useStoreReviewStats,
  useStoreWishlist,
  useToggleWishlist,
} from "@/hooks/useStoreReviewsWishlist";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";
import { useProductSalesCount } from "@/hooks/useProductSalesCount";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { usePublicStoreSettings } from "@/hooks/useStoreSettings";
import { StoreVatProvider } from "@/contexts/StoreVatContext";
import { StoreVatLabel } from "@/components/store/StoreVatLabel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ShoppingBag,
  ArrowLeft,
  Check,
  Package,
  Minus,
  Plus,
  Truck,
  Shield,
  Heart,
  Star,
  Play,
  Eye,
  RotateCcw,
  Lock,
  MessageSquareText,
  Tag,
  Scale,
  Monitor,
  Volume2,
  Zap,
  HardDrive,
  Wifi,
  Thermometer,
  Aperture,
  FileCode,
  Moon,
  Sun,
  Puzzle,
  Ruler,
  Palette,
  Clock,
  Cpu,
  Battery,
  Info,
  type LucideIcon,
} from "lucide-react";
import { useState, useRef, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { usePublicProductVariants } from "@/hooks/useProductVariants";
import {
  VARIANT_GROUP_ID,
  selectedVariant,
  variantAxes,
  variantChoices,
  withVariantOptions,
} from "@/lib/store/productVariants";
import { StoreVariantPicker } from "@/components/store/purchase/StoreVariantPicker";
import { trackViewItem, trackAddToCart } from "@/lib/ecommerceTracking";
import { parseOfferPageConfig } from "@/components/store/offer-page/offerPageTypes";
import { StoreSmartOfferPage } from "@/components/store/offer-page/StoreSmartOfferPage";
import { STORE_ADD_TO_CART_LABEL } from "@/lib/store/storeCartLabels";
import {
  isNonPhysicalProduct,
  requiresQuote,
  STORE_REQUEST_QUOTE_LABEL,
} from "@/lib/store/purchaseRules";

// Spec icon mapping
const SPEC_ICON_MAP: Record<string, LucideIcon> = {
  brand: Tag,
  marca: Tag,
  fabricante: Tag,
  weight: Scale,
  peso: Scale,
  massa: Scale,
  resolution: Monitor,
  resolução: Monitor,
  resolucao: Monitor,
  audio: Volume2,
  som: Volume2,
  power: Zap,
  potência: Zap,
  potencia: Zap,
  voltagem: Zap,
  sensor: Eye,
  storage: HardDrive,
  armazenamento: HardDrive,
  memória: HardDrive,
  memoria: HardDrive,
  connectivity: Wifi,
  conectividade: Wifi,
  wifi: Wifi,
  bluetooth: Wifi,
  protection: Shield,
  proteção: Shield,
  protecao: Shield,
  ip: Shield,
  temperature: Thermometer,
  temperatura: Thermometer,
  lens: Aperture,
  lente: Aperture,
  abertura: Aperture,
  compression: FileCode,
  compressão: FileCode,
  codec: FileCode,
  nightvision: Moon,
  visãonoturna: Moon,
  infravermelho: Moon,
  ir: Moon,
  wdr: Sun,
  hdr: Sun,
  compatibility: Puzzle,
  compatibilidade: Puzzle,
  dimensions: Ruler,
  dimensões: Ruler,
  tamanho: Ruler,
  size: Ruler,
  color: Palette,
  cor: Palette,
  speed: Clock,
  velocidade: Clock,
  fps: Clock,
  processor: Cpu,
  processador: Cpu,
  chipset: Cpu,
  battery: Battery,
  bateria: Battery,
  autonomia: Battery,
};

function getSpecIcon(key: string): LucideIcon {
  const normalized = key.toLowerCase().replace(/[^a-záàâãéèêíïóôõúç]/g, "");
  for (const [mapKey, icon] of Object.entries(SPEC_ICON_MAP)) {
    if (normalized.includes(mapKey)) return icon;
  }
  return Info;
}

// Add-to-cart animation trigger counter

function useRecentViewers(productId: string | undefined) {
  return useQuery({
    queryKey: ["store-recent-viewers", productId],
    queryFn: async () => {
      if (!productId) return 0;
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count, error } = await supabase
        .from("store_page_views" as any)
        .select("*", { count: "exact", head: true })
        .eq("product_id", productId)
        .gte("created_at", since);
      if (error) return 0;
      return count || 0;
    },
    enabled: !!productId,
    staleTime: 60_000,
  });
}

/** Specs section — zebra table for >6 specs, cards for ≤6 */
function StoreProductSpecs({
  specs,
  title = "Especificações",
}: {
  specs: Record<string, string>;
  title?: string | undefined;
}) {
  const [expanded, setExpanded] = useState(false);
  const entries = Object.entries(specs);
  const useTable = entries.length > 6;
  const visible = expanded ? entries : entries.slice(0, 8);

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4">{title}</h2>
      {useTable ? (
        <div className="rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <tbody>
              {visible.map(([key, value], i) => {
                const SpecIcon = getSpecIcon(key);
                return (
                  <tr
                    key={key}
                    className={cn(i % 2 === 0 ? "bg-muted/30" : "bg-card")}
                  >
                    <td className="px-4 py-2.5 font-medium text-muted-foreground whitespace-nowrap w-[40%]">
                      <span className="flex items-center gap-2">
                        <SpecIcon className="h-3.5 w-3.5 text-primary shrink-0" />
                        {humanizeSpecKey(key)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-foreground">{value}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {entries.length > 8 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="w-full py-2.5 text-sm font-medium text-primary hover:bg-muted/50 transition-colors border-t"
            >
              {expanded
                ? "Mostrar menos"
                : `Ver todas as ${entries.length} especificações`}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {entries.map(([key, value]) => {
            const SpecIcon = getSpecIcon(key);
            return (
              <div
                key={key}
                className="group flex items-start gap-3 rounded-xl border bg-card p-4 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className="shrink-0 flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary/15 to-primary/5 text-primary group-hover:from-primary/25 group-hover:to-primary/10 transition-colors">
                  <SpecIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0 text-left">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground truncate">
                    {humanizeSpecKey(key)}
                  </p>
                  <p className="text-sm font-semibold text-foreground mt-0.5 break-words">
                    {value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function StoreProductPage() {
  const { workspaceSlug, productId } = useParams<{
    workspaceSlug: string;
    productId: string;
  }>();
  const navigate = useNavigate();
  const {
    workspaceId: resolvedWsId,
    slug: wsSlug,
    isLoading: isResolving,
    notFound: workspaceNotFound,
    error: workspaceError,
  } = useResolveStoreWorkspace(workspaceSlug);
  const {
    data: product,
    isLoading: isProductLoading,
    error: productError,
  } = useStoreProduct(productId, resolvedWsId);
  // Categoria só aparece (caminho, etiqueta, SEO) se estiver visível na loja online
  const categoryVisibility = usePublicCategoryVisibility(
    (product as any)?.workspace_id || resolvedWsId,
  );
  const categorySlugs = useStoreCategorySlugs(resolvedWsId);
  const categoryTree = useStoreCategoryTree(resolvedWsId);
  // Só as categorias com endereço (visíveis na loja), como no HTML antes do JavaScript.
  const productCategoryTrail = useMemo(() => {
    const id = product?.store_category_id;
    if (!id || !categorySlugs || !categoryTree) return [];
    return categoryTrail(categoryTree, id)
      .filter((c) => categorySlugs.has(c.id) && c.name)
      .map((c) => ({
        name: c.name!,
        url: `${getPublicBaseUrl()}${storeCategoryPath(wsSlug, categorySlugs.get(c.id)!)}`,
      }));
  }, [product?.store_category_id, categorySlugs, categoryTree, wsSlug]);
  const categoryLabel = product
    ? publicCategoryLabel(product as any, categoryVisibility)
    : null;
  const productSlug = (product as any)?.store_slug || product?.id;
  // Arrumação da página de produto (Templates da loja): publicada, ou o rascunho em pré-visualização (membros).
  const [searchParams] = useSearchParams();
  const previewRequest = useMemo(
    () => readPreviewRequest(searchParams),
    [searchParams],
  );
  const storefrontTemplate = useStorefrontTemplate(
    resolvedWsId,
    previewRequest,
  );
  const useTabsLayout = storefrontTemplate.config.productLayout === "tabs";
  const { data: productDocuments = [] } = useStoreProductDocuments(product?.id);
  // Conteúdo estruturado do AI Commerce (preenche lacunas da ficha)
  const { data: aiContent } = useStoreProductAICommerce(product?.id);

  // URLs antigos com UUID passam a redirecionar para o slug (SEO + partilha legível)
  useEffect(() => {
    if (!product || !wsSlug) return;
    const slug = (product as any).store_slug;
    if (slug && productId !== slug) {
      // Mantém a pesquisa e o separador pedido (#tab=…) ao trocar o identificador pelo endereço legível.
      navigate(
        `/store/${wsSlug}/product/${slug}${window.location.search}${window.location.hash}`,
        { replace: true },
      );
    }
  }, [product?.id, (product as any)?.store_slug, wsSlug, productId]);
  const { addItem } = useStoreCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [cartAnimTrigger, setCartAnimTrigger] = useState(0);
  const { data: tierPricing } = useStoreTierPricing(resolvedWsId);
  const { data: storeSettings } = usePublicStoreSettings(resolvedWsId || "");
  const pageConfig = parseProductPageConfig(
    (storeSettings as any)?.product_page_config,
  );
  // Escolhas do produto (Material, Tecido, Tamanho) configuradas na ficha — products.metadata.store_options
  const productMetadata = (product as any)?.metadata;
  const configuredOptionGroups = useMemo(
    () => parseStoreOptions(productMetadata),
    [productMetadata],
  );
  // Variantes ativas da ficha: mais uma escolha obrigatória, com o preço e o stock de cada uma
  const { data: productVariants, isLoading: variantsLoading } =
    usePublicProductVariants(product?.id);
  const [optionSelection, setOptionSelection] = useState<OptionSelection>({});
  const [showOptionErrors, setShowOptionErrors] = useState(false);
  const optionsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setOptionSelection({});
    setShowOptionErrors(false);
  }, [product?.id]);
  const storeName = storeSettings?.store_name || "Loja";
  // Disponibilidade por produto (Em stock / Por encomenda / Indisponível) — products.metadata.store_availability
  const storeAvailabilityDefault = useStoreAvailabilityDefault(
    (product as any)?.workspace_id,
  );
  const optionGroups = useMemo(
    () =>
      product
        ? parseStoreOptions(
            withVariantOptions(
              product as any,
              productVariants,
              storeAvailabilityDefault,
            ).metadata,
          )
        : [],
    [product, productVariants, storeAvailabilityDefault],
  );
  // Variantes com atributos (Cor, Tamanho): uma escolha por atributo em vez de uma lista de nomes
  const variantGroup = optionGroups.find((g) => g.id === VARIANT_GROUP_ID);
  const axes = useMemo(
    () => (productVariants ? variantAxes(productVariants) : null),
    [productVariants],
  );
  const splitVariants = !!variantGroup && !!axes;
  // Escolha atual: acréscimo ao preço e disponibilidade própria do valor escolhido (o servidor recalcula no checkout)
  const optionCheck = useMemo(
    () => validateStoreOptionSelection(optionGroups, optionSelection),
    [optionGroups, optionSelection],
  );
  const availabilityFacts = useMemo(
    () =>
      product
        ? withOptionAvailability(product as any, optionCheck.availability)
        : null,
    [product, optionCheck.availability],
  );
  const availability = useStoreAvailabilityDisplay(availabilityFacts as any);
  // Disponibilidade do produto sem escolhas: decide se as escolhas podem ser feitas
  const productAvailability = useStoreAvailabilityDisplay(product as any);
  const choicesBlocked =
    !productAvailability?.purchasable &&
    !optionGroups.some((g) =>
      g.values.some(
        (v) => v.availability && v.availability.mode !== "unavailable",
      ),
    );
  const isOutOfStock = !availability?.purchasable;
  const isPriceOnRequest = !!product?.price_on_request;
  const pricing = product
    ? getStorePrice(product.base_price, product.id, tierPricing, product)
    : null;
  // Licenças e produtos digitais não têm entrega física; acima do valor da loja vende-se por proposta.
  const noPhysicalDelivery = isNonPhysicalProduct(product?.product_type);
  const quoteOnly =
    !isPriceOnRequest &&
    !!product &&
    requiresQuote(
      pricing?.price ?? product.base_price,
      pageConfig.quote_above_amount,
    );
  const optionsDelta = optionCheck.priceDelta;
  /** Preço unitário mostrado e posto no carrinho: preço da loja + acréscimos das escolhas. */
  const unitPrice = product
    ? roundMoney((pricing?.price ?? product.base_price) + optionsDelta)
    : 0;
  const { average: reviewAvg, count: reviewCount } = useStoreReviewStats(
    product?.id,
  );
  const { data: wishlist = [] } = useStoreWishlist(
    (product as any)?.workspace_id,
  );
  const toggleWishlist = useToggleWishlist();
  const isInWishlist = product
    ? wishlist.some((w) => w.product_id === product.id)
    : false;
  const { items: recentlyViewed, addItem: addRecentlyViewed } =
    useRecentlyViewed((product as any)?.workspace_id || "");
  const { data: salesCounts } = useProductSalesCount(
    (product as any)?.workspace_id,
  );
  const { data: recentViewers = 0 } = useRecentViewers(product?.id);

  // Relações comerciais aprovadas no back-office — fonte principal da ficha pública.
  const relations = useStoreProductRelations({
    productId: product?.id,
    workspaceId: (product as any)?.workspace_id,
    sourcePrice: product ? (pricing?.price ?? product.base_price) : null,
  });

  const addToCartRef = useRef<HTMLButtonElement>(null);

  // Track recently viewed + product_view analytics
  useEffect(() => {
    if (!product) return;
    const primaryIndex = product.primary_image_index ?? 0;
    addRecentlyViewed({
      id: product.id,
      name: product.name,
      price: pricing?.price ?? product.base_price,
      image: product.images?.[primaryIndex] || product.images?.[0],
    });
    trackEvent("product_view", {
      workspaceSlug: wsSlug,
      productId: product.id,
      productName: product.name,
      price: pricing?.price ?? product.base_price,
      currency: product.currency,
    });
    // GA4 + Meta Pixel standard e-commerce event
    trackViewItem({
      item_id: product.id,
      item_name: product.name,
      price: pricing?.price ?? product.base_price,
      quantity: 1,
      currency: product.currency,
      item_brand: product.brand?.trim() || undefined,
      item_category: (product as any).category?.name || undefined,
      sku: product.sku || undefined,
    });
  }, [product?.id]);

  const soldCount = product ? salesCounts?.get(product.id) || 0 : 0;
  const soldLabel =
    soldCount >= 500
      ? "500+ vendidos"
      : soldCount >= 100
        ? "100+ vendidos"
        : soldCount >= 50
          ? "50+ vendidos"
          : soldCount >= 10
            ? `${soldCount}+ vendidos`
            : null;

  const handleAddToCart = () => {
    if (!product || isOutOfStock) return;
    if (variantsLoading) {
      toast.info(
        "A carregar as opções do produto. Tente de novo dentro de momentos.",
      );
      return;
    }
    const validation = validateStoreOptionSelection(
      optionGroups,
      optionSelection,
    );
    if (!validation.ok) {
      setShowOptionErrors(true);
      toast.error(
        describeOptionProblem(product.name, validation) ||
          "Escolha as opções do produto",
      );
      optionsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }
    const primaryIndex = product.primary_image_index ?? 0;
    addItem(
      {
        productId: product.id,
        name: product.name,
        price: unitPrice,
        currency: product.currency,
        image: product.images?.[primaryIndex] || product.images?.[0],
        sku:
          selectedVariant(productVariants, validation.options)?.sku ||
          product.sku ||
          undefined,
        catalogSku: product.sku || null,
        options: validation.options.length > 0 ? validation.options : undefined,
        madeToOrderLeadTime:
          !noPhysicalDelivery && availability?.madeToOrder
            ? (availability.leadTime ?? undefined)
            : undefined,
        availabilityDetail: !noPhysicalDelivery
          ? (availability?.detail ?? undefined)
          : undefined,
      },
      quantity,
    );
    setCartAnimTrigger((c) => c + 1);
    void trackCommerceEvent({
      workspaceId: (product as any).workspace_id,
      eventType: "add_to_cart",
      productId: product.id,
      value: unitPrice * quantity,
      currency: product.currency,
    });
  };

  if (
    isResolving ||
    isProductLoading ||
    (!!resolvedWsId && storefrontTemplate.isLoading)
  ) {
    return (
      <div className="min-h-screen bg-background">
        <StoreHeader workspaceSlug={wsSlug} />
        <div className="container mx-auto px-4 py-8">
          <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
            <Skeleton className="aspect-square w-full rounded-2xl" />
            <div className="space-y-4">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-10 w-2/3" />
              <Skeleton className="h-8 w-1/4" />
              <Skeleton className="h-32 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (workspaceNotFound || workspaceError) {
    return (
      <div className="min-h-screen bg-background">
        <StoreHeader workspaceSlug={wsSlug} />
        <main className="container mx-auto px-4 py-20 text-center">
          <Package className="mx-auto mb-4 h-16 w-16 text-muted-foreground/30" />
          <h1 className="text-xl font-semibold">Loja não encontrada</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Confirme o endereço e tente novamente.
          </p>
        </main>
      </div>
    );
  }

  if (!product || productError) {
    return (
      <div className="min-h-screen bg-background">
        <StoreHeader workspaceSlug={wsSlug} />
        <div className="container mx-auto px-4 py-20 text-center">
          <Package className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
          <h2 className="text-xl font-semibold mb-2">Produto não encontrado</h2>
          <Link to={`/store/${wsSlug}`}>
            <Button variant="outline" className="mt-4 gap-2">
              <ArrowLeft className="h-4 w-4" />
              Voltar à Loja
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Smart Offer Page — new engine (backoffice-configurable via products.metadata.offer_page).
  // Produtos com opções configuradas usam sempre a ficha normal; as variantes escolhem-se também na página de oferta.
  const offerConfig = parseOfferPageConfig((product as any).metadata);
  if (offerConfig && configuredOptionGroups.length === 0) {
    return (
      <>
        <StoreSmartOfferPage
          config={offerConfig}
          product={product}
          workspaceSlug={wsSlug}
        />
        <StoreWhatsAppButton
          workspaceId={resolvedWsId || undefined}
          product={{ name: product.name, sku: product.sku }}
        />
      </>
    );
  }

  const images = product.images?.length ? product.images : [];
  const rawSpecs = product.specifications || {};
  // Atributos desconhecidos do fornecedor ficam numa secção própria («Especificações adicionais»)
  const { main: specs, additional: additionalSpecs } = splitAdditionalSpecs(
    filterValidSpecs(rawSpecs),
    readAdditionalSpecKeys((product as { metadata?: unknown }).metadata),
  );
  const hasVideo = !!product.demo_video_url;
  const primaryIndex = product.primary_image_index ?? 0;
  const currentImage = images[selectedImage];
  const storeContent = resolveStoreProductContent(product, aiContent);
  // Modo «Técnico (separadores)»: pontos-chave junto ao título, com os mesmos textos de «Sobre este produto».
  const keyPoints = useTabsLayout
    ? resolveProductHighlights({
        benefits: storeContent.highlights,
        shortDescription: storeContent.shortDescription,
        specs,
      })
    : [];
  // A descrição curta já aparece por baixo: não a repetir como ponto único.
  const showKeyPoints =
    keyPoints.length > 0 &&
    !(
      keyPoints.length === 1 &&
      keyPoints[0] === (product.short_description || "").trim()
    );
  const packageContents = cleanPackageContents(
    (product as { package_contents?: unknown }).package_contents,
  );

  return (
    <StoreVatProvider
      pricesIncludeVat={storeSettings?.prices_include_vat ?? true}
      vatRate={storeSettings?.vat_rate ?? 23}
      isB2B={tierPricing?.isB2B ?? false}
    >
      <>
        <ProductSeoHead
          product={{ ...product, category: categoryLabel }}
          aiSeo={{
            title: (product as any).seo_title,
            seoDescription: (product as any).seo_description,
            description: aiContent?.ai_short_description,
            schemaType: (product as any).schema_type,
            canonicalUrl: (product as any).canonical_url,
          }}
          storeName={storeName}
          wsSlug={wsSlug}
          pricing={pricing}
          reviewAvg={reviewAvg}
          reviewCount={reviewCount}
          images={images}
          primaryIndex={primaryIndex}
          isOutOfStock={isOutOfStock}
          availabilityLevel={availability?.level}
          faq={storeContent.faq}
          categoryTrail={productCategoryTrail}
        />

        <div
          className="min-h-screen bg-background"
          data-product-layout={useTabsLayout ? "tabs" : "stacked"}
        >
          {storefrontTemplate.isPreview && (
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
          <StoreHeader workspaceSlug={wsSlug} />
          <StoreCartDrawer workspaceSlug={wsSlug} />
          <StoreProductViewTracker
            productId={product.id}
            workspaceId={(product as any).workspace_id}
          />
          <AICommerceProductExtras
            productId={product.id}
            workspaceId={(product as any).workspace_id}
          />
          <StoreVisitorTracker
            workspaceId={(product as any).workspace_id}
            currentPage={`/store/${wsSlug}/product/${productSlug}`}
            productId={product.id}
          />

          {/* Sticky Add to Cart bar — hidden for price on request */}
          {!isPriceOnRequest && !quoteOnly && (
            <StoreStickyAddToCart
              name={product.name}
              price={pricing?.price ?? product.base_price}
              currency={product.currency}
              image={images[primaryIndex] || images[0]}
              isOutOfStock={isOutOfStock}
              onAddToCart={handleAddToCart}
              triggerRef={addToCartRef as React.RefObject<HTMLElement>}
            />
          )}

          <div className="container mx-auto px-4 py-6 pb-28 md:pb-6">
            {/* Breadcrumb */}
            <motion.nav
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 text-sm text-muted-foreground mb-6 overflow-x-auto whitespace-nowrap scrollbar-hide"
            >
              <Link
                to={`/store/${wsSlug}`}
                className="hover:text-foreground transition-colors"
              >
                Loja
              </Link>
              <span>/</span>
              {categoryLabel && (
                <>
                  {product.store_category_id ? (
                    <Link
                      to={storeCategoryHref(
                        wsSlug,
                        categorySlugs,
                        new URLSearchParams(),
                        product.store_category_id,
                      )}
                      className="hover:text-foreground transition-colors"
                    >
                      {categoryLabel}
                    </Link>
                  ) : (
                    <span>{categoryLabel}</span>
                  )}
                  <span>/</span>
                </>
              )}
              <span className="text-foreground font-medium truncate">
                {product.name}
              </span>
            </motion.nav>

            {/* 3-Zone Layout: Gallery | Info | Buy Box */}
            <div className="grid grid-cols-1 items-start md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(360px,400px)] gap-6 lg:gap-8">
              {/* ZONE 1: Gallery with vertical thumbnails */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5 }}
                className="min-w-0"
              >
                <div
                  className={cn(
                    "flex flex-col gap-3",
                    !useTabsLayout && "lg:flex-row-reverse",
                  )}
                >
                  {/* Main image */}
                  <div className="flex-1">
                    {showVideo && hasVideo ? (
                      <div className="aspect-square rounded-2xl overflow-hidden bg-black">
                        <video
                          src={product.demo_video_url!}
                          controls
                          autoPlay
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ) : currentImage ? (
                      <StoreImageZoom src={currentImage} alt={product.name} />
                    ) : (
                      <div className="aspect-square rounded-2xl bg-muted border flex items-center justify-center">
                        <Package className="h-24 w-24 text-muted-foreground/20" />
                      </div>
                    )}
                    {/* Counter */}
                    {images.length > 1 && (
                      <p className="text-xs text-muted-foreground text-center mt-2">
                        {selectedImage + 1} de {images.length}
                      </p>
                    )}
                  </div>

                  {/* Thumbnails — vertical on lg, horizontal on mobile */}
                  {(images.length > 1 || hasVideo) && (
                    <div
                      className={cn(
                        "flex gap-2 overflow-x-auto pb-1",
                        // Modo separadores: miniaturas por baixo da imagem também em computador
                        !useTabsLayout &&
                          "lg:flex-col lg:overflow-y-auto lg:max-h-[500px] lg:pb-0 lg:pr-1",
                      )}
                    >
                      {hasVideo && (
                        <button
                          onClick={() => {
                            setShowVideo(true);
                          }}
                          className={cn(
                            "h-16 w-16 lg:h-14 lg:w-14 rounded-xl overflow-hidden border-2 shrink-0 transition-all duration-200 relative",
                            showVideo
                              ? "border-primary ring-2 ring-primary/20"
                              : "border-transparent hover:border-muted-foreground/30 opacity-70 hover:opacity-100",
                          )}
                        >
                          {images[0] && (
                            <img
                              src={images[0]}
                              alt=""
                              className="h-full w-full object-cover"
                              loading="lazy"
                              width={56}
                              height={56}
                            />
                          )}
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <Play className="h-5 w-5 text-white fill-white" />
                          </div>
                        </button>
                      )}
                      {images.map((img, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            setSelectedImage(i);
                            setShowVideo(false);
                          }}
                          className={cn(
                            "h-16 w-16 lg:h-14 lg:w-14 rounded-xl overflow-hidden border-2 shrink-0 transition-all duration-200",
                            !showVideo && selectedImage === i
                              ? "border-primary ring-2 ring-primary/20"
                              : "border-transparent hover:border-muted-foreground/30 opacity-70 hover:opacity-100",
                          )}
                        >
                          <img
                            src={img}
                            alt=""
                            className="h-full w-full object-cover"
                            loading="lazy"
                            width={56}
                            height={56}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>

              {/* ZONE 2: Product Info */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="min-w-0 space-y-5"
              >
                <div>
                  {categoryLabel && (
                    <p className="text-sm font-semibold text-primary/70 uppercase tracking-widest mb-2">
                      {categoryLabel}
                    </p>
                  )}
                  <h1 className="text-2xl lg:text-3xl font-bold text-foreground tracking-tight">
                    {product.name}
                  </h1>
                  {product.brand?.trim() && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Marca: {product.brand.trim()}
                    </p>
                  )}
                  {product.sku && (
                    <p className="text-xs text-muted-foreground mt-1">
                      SKU: {product.sku}
                    </p>
                  )}
                  {isEmptyHousingSku(product.sku) && (
                    <div
                      role="note"
                      className="mt-3 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm text-foreground"
                    >
                      <strong>Caixa vazia.</strong> Este artigo é apenas a caixa
                      (carcaça), sem o equipamento eletrónico. Referência do
                      equipamento: {housingBaseSku(product.sku!)}.
                    </div>
                  )}

                  {useTabsLayout && showKeyPoints && (
                    <ul
                      className="mt-4 space-y-1.5"
                      data-testid="store-product-key-points"
                      aria-label="Pontos-chave"
                    >
                      {keyPoints.map((point, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <Check
                            className="h-4 w-4 text-primary mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="min-w-0 break-words text-foreground">
                            {point}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Stars + review count + social proof */}
                  <div className="flex flex-wrap items-center gap-3 mt-3">
                    {reviewCount > 0 && (
                      <div className="flex items-center gap-1">
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={cn(
                                "h-4 w-4",
                                s <= Math.round(reviewAvg)
                                  ? "fill-yellow-400 text-yellow-400"
                                  : "text-muted-foreground/30",
                              )}
                            />
                          ))}
                        </div>
                        <span className="text-sm text-muted-foreground ml-1">
                          ({reviewCount})
                        </span>
                      </div>
                    )}
                    {soldLabel && (
                      <Badge variant="secondary" className="text-xs">
                        {soldLabel}
                      </Badge>
                    )}
                  </div>

                  {/* Recent viewers */}
                  {recentViewers > 2 && (
                    <div className="flex items-center gap-1.5 mt-3 text-sm text-muted-foreground">
                      <Eye className="h-4 w-4 text-primary" />
                      <span>
                        {recentViewers} pessoas viram este produto recentemente
                      </span>
                    </div>
                  )}
                </div>

                {/* Price — visible on mobile/tablet, hidden on lg (shown in Buy Box) */}
                {isPriceOnRequest ? (
                  <div className="xl:hidden flex items-center gap-2">
                    <MessageSquareText className="h-5 w-5 text-primary" />
                    <span className="text-lg font-semibold text-primary">
                      Preço sob consulta
                    </span>
                  </div>
                ) : (
                  <div className="xl:hidden">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-primary">
                        {formatStorePrice(unitPrice)}
                      </span>
                      <StoreVatLabel />
                      {pricing?.isDiscounted && !pricing?.isPromo && (
                        <span className="text-lg text-muted-foreground line-through">
                          {formatStorePrice(product.base_price)}
                        </span>
                      )}
                      {pricing?.isPromo && pricing.lowestPrice30d && (
                        <span className="text-lg text-muted-foreground line-through">
                          {formatStorePrice(pricing.lowestPrice30d)}
                        </span>
                      )}
                      {pricing?.isPromo &&
                        (pricing.savingsPercent ?? 0) > 0 && (
                          <Badge className="bg-destructive/10 text-destructive border-0">
                            -{pricing.savingsPercent}%
                          </Badge>
                        )}
                      {product.billing_type === "recurring" && (
                        <span className="text-muted-foreground">/mês</span>
                      )}
                    </div>
                    {optionsDelta !== 0 && (
                      <p
                        className="text-xs text-muted-foreground mt-1"
                        data-testid="store-product-options-delta"
                      >
                        Inclui{" "}
                        {formatOptionDelta(optionsDelta, product.currency)} das
                        opções escolhidas
                      </p>
                    )}
                    {pricing?.isPromo && pricing.lowestPrice30d && (
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Preço mais baixo nos últimos 30 dias:{" "}
                        {formatStorePrice(pricing.lowestPrice30d)}
                      </p>
                    )}
                    {pricing?.discountLabel && !pricing?.isPromo && (
                      <Badge
                        variant="outline"
                        className="mt-1"
                        style={{
                          borderColor: tierPricing?.tier?.color || undefined,
                          color: tierPricing?.tier?.color || undefined,
                        }}
                      >
                        {pricing.discountLabel}
                      </Badge>
                    )}
                  </div>
                )}

                {product.short_description && (
                  <p className="text-muted-foreground leading-relaxed">
                    {product.short_description}
                  </p>
                )}

                {!useTabsLayout &&
                  product.benefits &&
                  product.benefits.length > 0 && (
                    <ul className="space-y-1.5">
                      {product.benefits.slice(0, 5).map((b, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                          <span className="text-muted-foreground">{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                <StoreStockLevel
                  product={product as any}
                  storeDefault={storeAvailabilityDefault}
                />

                <StoreProductBadges
                  createdAt={product.created_at}
                  trackStock={product.track_stock}
                  stockQuantity={product.stock_quantity}
                  isDiscounted={pricing?.isDiscounted}
                  isFeatured={product.store_featured}
                  compact={false}
                  stockUrgency={availability?.showStockUrgency ?? true}
                />
                <StoreProductConditionBadge
                  condition={(product as any).product_condition}
                  compact={false}
                />

                {/* Loyalty Points */}
                <StoreLoyaltyWidget
                  workspaceId={wsSlug}
                  workspaceSlug={wsSlug}
                  productPrice={pricing?.price ?? product.base_price}
                />

                <Separator />

                <StoreShareButtons
                  url={getShareUrl("product", `${wsSlug}/${product.id}`)}
                  title={product.name}
                  description={product.short_description || undefined}
                  image={images[primaryIndex] || images[0]}
                />
              </motion.div>

              {/* ZONE 3: Buy Box (sticky on desktop) */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="md:col-span-2 xl:col-span-1 xl:col-start-3 xl:row-start-1 xl:row-span-2 min-w-0"
              >
                <div className="@container/buybox xl:sticky xl:top-24 space-y-4 border rounded-2xl p-4 sm:p-5 bg-card shadow-xs">
                  {/* Price in Buy Box (desktop only) */}
                  {isPriceOnRequest ? (
                    <div className="hidden xl:flex items-center gap-2">
                      <MessageSquareText className="h-5 w-5 text-primary" />
                      <span className="text-xl font-semibold text-primary">
                        Preço sob consulta
                      </span>
                    </div>
                  ) : (
                    <div className="hidden xl:block">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span
                          className="text-3xl font-bold text-primary break-words"
                          data-testid="store-product-unit-price"
                        >
                          {formatStorePrice(unitPrice)}
                        </span>
                        <StoreVatLabel />
                        {pricing?.isDiscounted && !pricing?.isPromo && (
                          <span className="text-lg text-muted-foreground line-through">
                            {formatStorePrice(product.base_price)}
                          </span>
                        )}
                        {pricing?.isPromo && pricing.lowestPrice30d && (
                          <span className="text-lg text-muted-foreground line-through">
                            {formatStorePrice(pricing.lowestPrice30d)}
                          </span>
                        )}
                        {pricing?.isPromo &&
                          (pricing.savingsPercent ?? 0) > 0 && (
                            <Badge className="bg-destructive/10 text-destructive border-0">
                              -{pricing.savingsPercent}%
                            </Badge>
                          )}
                        {product.billing_type === "recurring" && (
                          <span className="text-muted-foreground">/mês</span>
                        )}
                      </div>
                      {optionsDelta !== 0 && (
                        <p
                          className="text-xs text-muted-foreground mt-1"
                          data-testid="store-product-options-delta"
                        >
                          Inclui{" "}
                          {formatOptionDelta(optionsDelta, product.currency)}{" "}
                          das opções escolhidas
                        </p>
                      )}
                      {pricing?.isPromo && pricing.lowestPrice30d && (
                        <p className="text-[10px] text-muted-foreground mt-1">
                          Preço mais baixo nos últimos 30 dias:{" "}
                          {formatStorePrice(pricing.lowestPrice30d)}
                        </p>
                      )}
                      {pricing?.discountLabel && !pricing?.isPromo && (
                        <Badge
                          variant="outline"
                          className="mt-1"
                          style={{
                            borderColor: tierPricing?.tier?.color || undefined,
                            color: tierPricing?.tier?.color || undefined,
                          }}
                        >
                          {pricing.discountLabel}
                        </Badge>
                      )}
                    </div>
                  )}

                  {/* Urgency Countdown for time-limited offers */}
                  {!isPriceOnRequest &&
                    pricing?.isDiscounted &&
                    ((product as any).offer_ends_at || pricing?.promoEndAt) && (
                      <StoreOfferCountdown
                        endsAt={
                          (product as any).offer_ends_at || pricing.promoEndAt
                        }
                      />
                    )}

                  {/* Stock status */}
                  {!isPriceOnRequest &&
                    (isOutOfStock ? (
                      <Badge variant="secondary">
                        {availability?.label ?? "Esgotado"}
                      </Badge>
                    ) : availability?.madeToOrder ? (
                      <Badge
                        variant="outline"
                        className="border-primary/30 bg-primary/5 text-primary"
                      >
                        <Clock className="h-3 w-3 mr-1" />
                        {availability.label}
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-green-600 border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/30 dark:text-green-400"
                      >
                        <Check className="h-3 w-3 mr-1" />
                        {availability?.label ?? "Em stock"}
                      </Badge>
                    ))}

                  {/* Aviso único de decisão (stock baixo, fim de promoção ou vendas) */}
                  {!isPriceOnRequest && pageConfig.decision_nudge_enabled && (
                    <StoreDecisionNudge
                      trackStock={product.track_stock}
                      stockQuantity={product.stock_quantity}
                      isOutOfStock={isOutOfStock}
                      stockUrgency={availability?.showStockUrgency ?? true}
                      promoEndsAt={
                        (product as any).offer_ends_at ||
                        pricing?.promoEndAt ||
                        null
                      }
                      soldLabel={soldLabel}
                    />
                  )}

                  {/* Prazo: do produto ou da loja; sem prazo configurado mostra «prazo a confirmar» (nunca uma data calculada) */}
                  {!isPriceOnRequest &&
                    !noPhysicalDelivery &&
                    availability?.detail && (
                      <div className="flex items-center gap-2 text-sm bg-muted/50 rounded-xl p-3">
                        <Truck className="h-4 w-4 text-primary shrink-0" />
                        <span className="text-muted-foreground">
                          <span
                            className="font-semibold text-foreground"
                            data-testid="store-product-lead-time"
                          >
                            {availability.detail}
                          </span>
                        </span>
                      </div>
                    )}

                  {/* Junto ao preço, antes do botão de compra */}
                  {!isPriceOnRequest && !quoteOnly && !isOutOfStock && (
                    <StoreKlarnaNote
                      paymentMethods={storeSettings?.payment_methods}
                      purchase={{
                        total: unitPrice * quantity,
                        currency: product.currency,
                        recurring: isRecurringBilling(product.billing_type),
                      }}
                    />
                  )}

                  {/* Quantity + Add to Cart OR Price Request */}
                  <div className="space-y-3">
                    {isPriceOnRequest || quoteOnly ? (
                      <>
                        <StorePriceRequestDialog
                          productId={product.id}
                          productName={product.name}
                          workspaceId={(product as any).workspace_id}
                          {...(quoteOnly
                            ? {
                                trigger: (
                                  <Button
                                    className="w-full h-12 gap-2 rounded-xl text-base"
                                    data-testid="store-request-quote"
                                  >
                                    <MessageSquareText
                                      className="h-5 w-5"
                                      aria-hidden="true"
                                    />
                                    {STORE_REQUEST_QUOTE_LABEL}
                                  </Button>
                                ),
                              }
                            : {})}
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-9 w-9 rounded-xl"
                          onClick={() =>
                            product &&
                            toggleWishlist.mutate({
                              productId: product.id,
                              workspaceId: (product as any).workspace_id,
                              isInWishlist,
                            })
                          }
                        >
                          <Heart
                            className={cn(
                              "h-4 w-4 transition-colors",
                              isInWishlist &&
                                "fill-destructive text-destructive",
                            )}
                          />
                        </Button>
                      </>
                    ) : (
                      <>
                        {optionGroups.length > 0 && (
                          <div ref={optionsRef} className="space-y-4">
                            {splitVariants && (
                              <StoreVariantPicker
                                key={product.id}
                                axes={axes}
                                variants={productVariants!}
                                group={variantGroup}
                                value={
                                  variantChoices(productVariants!).find(
                                    (c) =>
                                      c.label ===
                                      optionSelection[VARIANT_GROUP_ID],
                                  )?.variant.id
                                }
                                onChange={(id) =>
                                  setOptionSelection((prev) => ({
                                    ...prev,
                                    [VARIANT_GROUP_ID]: variantChoices(
                                      productVariants!,
                                    ).find((c) => c.variant.id === id)?.label,
                                  }))
                                }
                                showErrors={showOptionErrors}
                                disabled={choicesBlocked}
                                currency={product.currency}
                              />
                            )}
                            <StoreProductOptionsPicker
                              groups={
                                splitVariants
                                  ? optionGroups.filter(
                                      (g) => g.id !== VARIANT_GROUP_ID,
                                    )
                                  : optionGroups
                              }
                              value={optionSelection}
                              onChange={setOptionSelection}
                              showErrors={showOptionErrors}
                              disabled={choicesBlocked}
                              currency={product.currency}
                            />
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                          <span className="text-sm font-medium">Qtd:</span>
                          <div className="flex items-center border rounded-xl overflow-hidden">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 rounded-none"
                              onClick={() =>
                                setQuantity(Math.max(1, quantity - 1))
                              }
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="w-10 text-center font-medium text-sm">
                              {quantity}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 rounded-none"
                              onClick={() => setQuantity(quantity + 1)}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>

                          <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-xl ml-auto"
                            onClick={() =>
                              product &&
                              toggleWishlist.mutate({
                                productId: product.id,
                                workspaceId: (product as any).workspace_id,
                                isInWishlist,
                              })
                            }
                          >
                            <Heart
                              className={cn(
                                "h-4 w-4 transition-colors",
                                isInWishlist &&
                                  "fill-destructive text-destructive",
                              )}
                            />
                          </Button>
                        </div>

                        <StorePurchasePanel
                          productId={product.id}
                          productName={product.name}
                          workspaceId={(product as any).workspace_id}
                          workspaceSlug={wsSlug}
                          categoryId={product.store_category_id}
                          price={pricing?.price ?? product.base_price}
                          disabled={isOutOfStock}
                          onAddToCart={handleAddToCart}
                          config={pageConfig}
                          storeName={storeName}
                          contactEmail={storeSettings?.notification_email}
                          directBullets={[
                            noPhysicalDelivery ? null : availability?.detail,
                            pageConfig.trust_returns_text,
                            "Pagamento seguro",
                          ].filter((b): b is string => !!b)}
                          currentProduct={{
                            id: product.id,
                            name: product.name,
                            base_price: pricing?.price ?? product.base_price,
                            currency: product.currency,
                            images: (product.images as string[] | null) ?? null,
                            primary_image_index:
                              product.primary_image_index ?? 0,
                            sku: product.sku || null,
                            quantity: quantity,
                          }}
                          offerSlot={
                            <StoreOfferDialog
                              productId={product.id}
                              productName={product.name}
                              originalPrice={
                                pricing?.price ?? product.base_price
                              }
                              currency={product.currency}
                              workspaceId={(product as any).workspace_id}
                            />
                          }
                        />

                        {/* Botão único de compra quando o painel de decisão (que já tem o seu) está desligado */}
                        {!pageConfig.purchase_modes_enabled && (
                          <Button
                            className="w-full h-12 gap-2 rounded-xl text-base"
                            onClick={handleAddToCart}
                            disabled={isOutOfStock}
                          >
                            <ShoppingBag
                              className="h-5 w-5"
                              aria-hidden="true"
                            />
                            {STORE_ADD_TO_CART_LABEL}
                          </Button>
                        )}

                        <span
                          ref={addToCartRef}
                          aria-hidden="true"
                          className="block h-0"
                        />

                        <StoreProductAlertWidget
                          productId={product.id}
                          workspaceId={(product as any).workspace_id}
                          productName={product.name}
                          currentPrice={pricing?.price ?? product.base_price}
                          isOutOfStock={isOutOfStock}
                        />
                      </>
                    )}
                  </div>

                  {/* Trust signals — compact inline */}
                  <Separator />
                  <StorePaymentMarks
                    paymentMethods={storeSettings?.payment_methods}
                  />
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Truck className="h-3.5 w-3.5 text-primary" />
                      <span>
                        {/* O prazo aparece na linha de disponibilidade (produto ou loja); aqui só os portes */}
                        {noPhysicalDelivery
                          ? "Entrega digital, sem portes"
                          : "Portes calculados no checkout"}
                      </span>
                    </div>
                    <div className="h-3 w-px bg-border" />
                    <div className="flex items-center gap-1">
                      <RotateCcw className="h-3.5 w-3.5 text-primary" />
                      <span>Devolução</span>
                    </div>
                    <div className="h-3 w-px bg-border" />
                    <div className="flex items-center gap-1">
                      <Lock className="h-3.5 w-3.5 text-primary" />
                      <span>Seguro</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Details Section — flui por baixo da galeria/informação, ao lado da buy box */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="min-w-0 space-y-8 md:col-span-2 xl:col-span-2 xl:col-start-1 xl:row-start-2"
              >
                {useTabsLayout ? (
                  <StoreProductTabs
                    content={storeContent}
                    specs={specs}
                    additionalSpecs={additionalSpecs}
                    packageContents={packageContents}
                    documents={productDocuments}
                  />
                ) : (
                  <>
                    {/* 1. Highlights */}
                    <StoreProductHighlights
                      benefits={storeContent.highlights}
                      shortDescription={storeContent.shortDescription}
                      specs={specs}
                    />

                    {/* 2. Description with Read More */}
                    {storeContent.longDescription && (
                      <StoreProductDescription
                        description={storeContent.longDescription}
                      />
                    )}

                    {/* 2b. Contexto estruturado do AI Commerce */}
                    <StoreProductAIContext content={storeContent} />

                    {/* 3. Specifications — humanized */}
                    {Object.keys(specs).length > 0 && (
                      <StoreProductSpecs specs={specs} />
                    )}
                    {Object.keys(additionalSpecs).length > 0 && (
                      <StoreProductSpecs
                        specs={additionalSpecs}
                        title="Especificações adicionais"
                      />
                    )}
                  </>
                )}

                {/* 4. Secções estruturadas publicadas (com âncoras) */}
                {pageConfig.sections_enabled && (
                  <StoreProductSections productId={product.id} />
                )}

                {/* 4b. Perguntas frequentes (AI Commerce) — no modo separadores vivem em «Descrição» */}
                {!useTabsLayout && <StoreProductAIFaq content={storeContent} />}

                {/* 4c. Etiquetas do produto: cada uma abre a pesquisa da loja */}
                <StoreProductTags productId={product.id} storeSlug={wsSlug} />

                {/* 5. Faixa de confiança */}
                {pageConfig.trust_enabled && (
                  <StoreTrustStrip
                    workspaceId={(product as any).workspace_id}
                    config={
                      noPhysicalDelivery
                        ? {
                            ...pageConfig,
                            trust_delivery: false,
                            trust_free_shipping: false,
                          }
                        : pageConfig
                    }
                  />
                )}

                {/* 6. Convite para a comunidade, fora da caixa de compra */}
                <StoreCommunityInvite
                  workspaceId={
                    (product as { workspace_id?: string }).workspace_id
                  }
                  location="product_page"
                />
              </motion.div>
            </div>

            {/* Price Comparison & History */}
            <div className="mt-12 grid md:grid-cols-2 gap-8 empty:hidden [&:has(>div:empty:only-child)]:hidden">
              <div className="min-w-0 border rounded-xl p-5 empty:hidden empty:border-0 empty:p-0">
                <PriceComparisonWidget
                  productId={product.id}
                  productName={product.name}
                  currentPrice={pricing?.price ?? product.base_price}
                  category={product.category || undefined}
                  workspaceId={(product as any).workspace_id}
                  workspaceSlug={wsSlug}
                  currency={product.currency}
                />
              </div>
              <div className="min-w-0 border rounded-xl p-5 empty:hidden empty:border-0 empty:p-0">
                <PriceHistoryChart
                  productId={product.id}
                  currentPrice={pricing?.price ?? product.base_price}
                  currency={product.currency}
                />
              </div>
            </div>

            {/* Product Documents — no modo separadores vivem no separador «Documentos» */}
            {!useTabsLayout && <StoreProductDocuments productId={product.id} />}

            {/* Reviews */}
            <StoreReviewsSection
              productId={product.id}
              workspaceId={(product as any).workspace_id}
            />

            {/* Relações comerciais aprovadas (acessórios, upgrades e alternativas) */}
            <StoreProductRelationGroups
              workspaceSlug={wsSlug}
              essentials={relations.essentials}
              upgrades={relations.upgrades}
              alternatives={relations.alternatives}
              sourceAvailable={!isOutOfStock}
            />

            {/* Cross-sell em conjunto («Total do bundle») — desligado com os packs nas definições da loja */}
            {pageConfig.bundles_enabled && (
              <StoreBoughtTogether
                productId={product.id}
                categoryId={product.store_category_id}
                workspaceId={(product as any).workspace_id}
                currentPrice={pricing?.price ?? product.base_price}
                currency={product.currency}
              />
            )}

            {/* Sugestões automáticas — apenas quando a ficha ainda não tem relações validadas */}
            {!relations.hasRelations && (
              <>
                <StoreCompatibleProducts
                  productId={product.id}
                  workspaceId={(product as any).workspace_id}
                  workspaceSlug={wsSlug}
                />
                <StoreAIAccessories
                  productId={product.id}
                  workspaceId={(product as any).workspace_id}
                  workspaceSlug={wsSlug}
                  name={product.name}
                  category={product.category}
                  subcategory={(product as any).subcategory}
                  price={pricing?.price ?? product.base_price}
                />
              </>
            )}

            {/* Packs e alternativas agora vivem no painel de decisão da buy box */}

            {/* Perguntas e respostas */}
            {pageConfig.qa_enabled && (
              <StoreProductQA
                productId={product.id}
                workspaceId={(product as any).workspace_id}
                allowQuestions={pageConfig.qa_allow_questions}
              />
            )}

            {/* Relacionados por categoria — só se a ficha não tiver relações validadas */}
            {!relations.hasRelations && (
              <StoreRelatedProducts
                productId={product.id}
                categoryId={product.store_category_id}
                workspaceId={(product as any).workspace_id}
                workspaceSlug={wsSlug}
                sourcePrice={pricing?.price ?? product.base_price}
                sourceAvailable={!isOutOfStock}
              />
            )}

            {/* Recently Viewed */}
            <StoreRecentlyViewed
              items={recentlyViewed}
              workspaceSlug={wsSlug}
              currentProductId={product.id}
            />
          </div>

          <StoreFooter
            workspaceSlug={wsSlug}
            storeName={storeName}
            pricesIncludeVat={storeSettings?.prices_include_vat ?? true}
            vatRate={storeSettings?.vat_rate ?? 23}
          />

          {/* AI Advisor */}
          <StoreAIAdvisor
            workspaceId={(product as any).workspace_id}
            workspaceSlug={wsSlug}
            productContext={{
              name: product.name,
              category: product.category || undefined,
            }}
          />

          <StoreWhatsAppButton
            workspaceId={resolvedWsId || undefined}
            product={{ name: product.name, sku: product.sku }}
          />

          {/* Mobile Conversion Bar — hidden for price on request */}
          {!isPriceOnRequest && !quoteOnly && (
            <StoreMobileConversionBar
              product={{
                id: product.id,
                name: product.name,
                price: pricing?.price ?? product.base_price,
                currency: product.currency,
                image: images[primaryIndex] || images[0],
                sku: product.sku || undefined,
              }}
              workspaceSlug={wsSlug}
              isOutOfStock={isOutOfStock}
              triggerRef={addToCartRef as React.RefObject<HTMLElement>}
              onAddToCart={handleAddToCart}
            />
          )}

          {/* Add to Cart Animation */}
          <StoreAddToCartAnimation trigger={cartAnimTrigger} />
          {resolvedWsId &&
            exitPopupAppliesTo(pageConfig.exit_popup, "product") && (
              <StoreExitIntentPopup
                storeKey={resolvedWsId}
                config={pageConfig.exit_popup}
              />
            )}
          <StoreCookieConsent storeSlug={wsSlug} />
        </div>
      </>
    </StoreVatProvider>
  );
}
