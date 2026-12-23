import { StoreCardImage } from "@/components/store/StoreCardImage";
import { publicStoreProducts } from "@/lib/store/publicStoreProducts";
import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { useState, useCallback } from "react";
import { Link } from "@/lib/router-compat";
import { MessageSquareText } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ShoppingBag,
  Star,
  Package,
  Heart,
  Eye,
  TrendingUp,
  Flame,
  GitCompareArrows,
  User,
  Zap,
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useStoreCart } from "@/contexts/StoreCartContext";
import { getStorePrice } from "@/hooks/useStoreTierPricing";
import { StoreProductBadges } from "@/components/store/StoreProductBadges";
import { StoreVatLabel } from "@/components/store/StoreVatLabel";
import { StorePromoBadge } from "@/components/store/StorePromoBadge";
import { StoreProductConditionBadge } from "@/components/store/StoreProductConditionBadge";
import { StoreQuickViewModal } from "@/components/store/StoreQuickViewModal";
import { useToggleWishlist } from "@/hooks/useStoreReviewsWishlist";
import { useStoreCompare } from "@/contexts/StoreCompareContext";
import { StoreQuickBuyButton } from "@/components/store/StoreQuickBuyButton";
import {
  usePublicCategoryVisibility,
  type StoreProduct,
} from "@/hooks/useStoreProducts";
import { publicCategoryLabel } from "@/lib/store/categoryTree";
import { getStorefrontItemPath } from "@/utils/getStorefrontItemPath";
import { StoreStockLevel } from "@/components/store/StoreStockLevel";
import {
  useStoreAvailabilityDefault,
  useStoreAvailabilityDisplay,
  useStoreQuoteAboveAmount,
} from "@/hooks/useStoreAvailability";
import {
  requiresQuote,
  STORE_REQUEST_QUOTE_LABEL,
} from "@/lib/store/purchaseRules";
import { useStoreVariantProductIds } from "@/hooks/useProductVariants";
import { productHasStoreOptions } from "@/lib/store/productOptions";
import { useNavigate } from "@/lib/router-compat";
import { toast } from "sonner";
import { STORE_ADD_TO_CART_LABEL } from "@/lib/store/storeCartLabels";

interface StoreProductCardProps {
  product: StoreProduct;
  workspaceSlug: string;
  workspaceId?: string | undefined;
  wishlistProductIds?: string[] | undefined;
  tierPricing?:
    | {
        tier: import("@/types/pricing-tier").ClientPriceTier | null;
        tierPrices: Map<string, number>;
        isB2B: boolean;
      }
    | null
    | undefined;
  index?: number | undefined;
  reviewStats?: Map<string, { sum: number; count: number }> | undefined;
  salesCounts?: Map<string, number> | undefined;
}

export function StoreProductCard({
  product,
  workspaceSlug,
  workspaceId,
  wishlistProductIds = [],
  tierPricing,
  index = 0,
  reviewStats,
  salesCounts,
}: StoreProductCardProps) {
  const { addItem } = useStoreCart();
  const toggleWishlist = useToggleWishlist();
  const queryClient = useQueryClient();
  const {
    addItem: addToCompare,
    removeItem: removeFromCompare,
    isInCompare,
    isFull: compareFull,
  } = useStoreCompare();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [wasHovered, setWasHovered] = useState(false);
  const [secondReady, setSecondReady] = useState(false);
  const isC2CListing = Boolean((product as any)._isC2C);
  const productHref = getStorefrontItemPath(workspaceSlug, product as any);
  const productWorkspaceId = product.workspace_id || workspaceId;
  // Categoria oculta da loja online (ou por baixo de uma oculta) não aparece no cartão
  const categoryLabel = publicCategoryLabel(
    product,
    usePublicCategoryVisibility(productWorkspaceId),
  );

  // Prefetch product data on hover for instant PDP navigation
  const handleMouseEnter = useCallback(() => {
    setIsHovered(true);
    setWasHovered(true);

    if (isC2CListing) return;

    queryClient.prefetchQuery({
      queryKey: ["store-product", product.id, productWorkspaceId || ""],
      queryFn: async () => {
        let query = (publicStoreProducts() as any)
          .select("*")
          .eq("id", product.id)
          .eq("store_published", true)
          .eq("status", "active");

        if (productWorkspaceId) {
          query = query.eq("workspace_id", productWorkspaceId);
        }

        const { data } = await query.maybeSingle();
        return data;
      },
      staleTime: 30_000,
    });
  }, [isC2CListing, product.id, productWorkspaceId, queryClient]);
  const inCompare = isInCompare(product.id);
  const isInWishlist = wishlistProductIds.includes(product.id);
  const primaryIndex = product.primary_image_index ?? 0;
  const imageUrl = product.images?.[primaryIndex] || product.images?.[0];
  const secondImageUrl =
    product.images?.length > 1
      ? product.images?.find((_, i) => i !== primaryIndex)
      : null;
  // Disponibilidade por produto (Em stock / Por encomenda / Indisponível)
  // Disponibilidade do produto, senão a predefinição da loja do mesmo workspace
  const storeAvailabilityDefault = useStoreAvailabilityDefault(
    product.workspace_id,
  );
  const availability = useStoreAvailabilityDisplay(product)!;
  const isOutOfStock = !availability.purchasable;
  const isPriceOnRequest = !!product.price_on_request;
  const pricing = getStorePrice(
    product.base_price,
    product.id,
    tierPricing,
    product,
  );
  const { price: effectivePrice, isDiscounted, discountLabel } = pricing;

  // Popular badge (>25 sales)
  const soldCount = salesCounts?.get(product.id) || 0;
  const isPopular = soldCount > 25;

  // Stock urgency
  const showStockBar =
    availability.showStockUrgency &&
    product.track_stock &&
    product.stock_quantity != null &&
    product.stock_quantity > 0 &&
    product.stock_quantity < 20;
  const stockPercent = showStockBar
    ? Math.min((product.stock_quantity! / 20) * 100, 100)
    : 0;

  // Savings percentage
  const savingsPercent =
    pricing.isPromo && pricing.savingsPercent
      ? pricing.savingsPercent
      : isDiscounted
        ? Math.round(
            ((product.base_price - effectivePrice) / product.base_price) * 100,
          )
        : 0;

  // Review stats
  const reviewData = reviewStats?.get(product.id);
  const reviewCount = reviewData?.count || 0;
  const reviewAvg = reviewCount > 0 ? reviewData!.sum / reviewCount : 0;

  const soldLabel =
    soldCount >= 500
      ? "500+"
      : soldCount >= 100
        ? "100+"
        : soldCount >= 50
          ? "50+"
          : soldCount >= 10
            ? `${soldCount}+`
            : null;

  const canAddToCart = !isPriceOnRequest && availability.purchasable;
  // Acima do valor definido pela loja, o produto vende-se por proposta, pedida na ficha.
  const quoteAboveAmount = useStoreQuoteAboveAmount(product.workspace_id);
  const quoteOnly =
    !isPriceOnRequest && requiresQuote(effectivePrice, quoteAboveAmount);

  const navigate = useNavigate();
  const variantProductIds = useStoreVariantProductIds(product.workspace_id);
  const needsOptions =
    productHasStoreOptions(product as any) || variantProductIds.has(product.id);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canAddToCart) return;
    if (quoteOnly) {
      toast.info(
        "Este produto é vendido por proposta. Peça-a na ficha do produto.",
      );
      navigate(productHref);
      return;
    }
    // Material/Tecido/Tamanho escolhem-se na ficha, antes do carrinho
    if (needsOptions) {
      toast.info(
        "Escolha as opções do produto antes de adicionar ao carrinho.",
      );
      navigate(productHref);
      return;
    }
    addItem({
      productId: product.id,
      name: product.name,
      price: effectivePrice,
      currency: product.currency,
      image: imageUrl,
      sku: product.sku || undefined,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05, ease: "easeOut" }}
    >
      <Link to={productHref} className="group block h-full">
        <div
          className="relative overflow-hidden rounded-2xl border bg-card h-full flex flex-col transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1.5 hover:border-primary/20"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Image with crossfade on hover */}
          <div className="relative aspect-square overflow-hidden bg-muted">
            {imageUrl ? (
              <div className="relative h-full w-full">
                <StoreCardImage
                  src={imageUrl}
                  alt={product.name}
                  width={400}
                  height={400}
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-110",
                    isHovered && secondReady ? "opacity-0" : "opacity-100",
                  )}
                  loading="lazy"
                  decoding="async"
                />
                {/* Só depois de passar o rato: senão cada cartão descarregava duas fotografias. */}
                {secondImageUrl && wasHovered && (
                  <img
                    src={secondImageUrl}
                    onLoad={() => setSecondReady(true)}
                    alt={product.name}
                    width={400}
                    height={400}
                    className={cn(
                      "absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-110",
                      isHovered && secondReady ? "opacity-100" : "opacity-0",
                    )}
                    decoding="async"
                  />
                )}
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted to-muted/50">
                <Package className="h-16 w-16 text-muted-foreground/20" />
              </div>
            )}

            {/* Gradient overlay on hover */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

            <div className="absolute top-3 left-3 flex flex-col gap-1.5">
              {product.store_featured && (
                <Badge className="bg-primary/90 text-primary-foreground gap-1 shadow-md text-[10px] sm:text-xs px-1.5 sm:px-2.5 py-0.5">
                  <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  <span className="hidden sm:inline">Destaque</span>
                  <span className="sm:hidden">★</span>
                </Badge>
              )}
              <StoreProductBadges
                createdAt={product.created_at}
                trackStock={product.track_stock}
                stockQuantity={product.stock_quantity}
                isDiscounted={isDiscounted && !pricing.isPromo}
                compact
                stockUrgency={availability.showStockUrgency}
              />
              {pricing.isPromo && pricing.lowestPrice30d && (
                <StorePromoBadge
                  promoLabel={pricing.promoLabel}
                  promoEndAt={pricing.promoEndAt}
                  savingsPercent={savingsPercent}
                  lowestPrice30d={pricing.lowestPrice30d}
                  compact
                />
              )}
              <StoreProductConditionBadge
                condition={(product as any).product_condition}
                compact
              />
            </div>

            {/* Popular badge or sold count */}
            <div className="absolute top-3 right-3 flex flex-col gap-1.5">
              {isPopular && (
                <Badge className="text-[9px] sm:text-[10px] bg-amber-500/90 text-white border-0 gap-0.5 sm:gap-1 shadow-md backdrop-blur-xs px-1.5 sm:px-2.5">
                  <TrendingUp className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  <span className="hidden sm:inline">Escolha Popular</span>
                  <span className="sm:hidden">Popular</span>
                </Badge>
              )}
              {!isPopular && soldLabel && (
                <Badge
                  variant="secondary"
                  className="text-[10px] bg-background/90 backdrop-blur-xs shadow-xs"
                >
                  {soldLabel} vendidos
                </Badge>
              )}
            </div>

            {isOutOfStock && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-xs">
                <Badge
                  variant="secondary"
                  className="text-sm font-medium px-4 py-1"
                >
                  {availability.label}
                </Badge>
              </div>
            )}

            {/* Quick actions — always visible on mobile, hover on desktop */}
            <div className="absolute bottom-3 right-3 flex flex-col gap-2 sm:opacity-0 sm:translate-y-3 transition-all duration-300 sm:group-hover:opacity-100 sm:group-hover:translate-y-0">
              {/* Compare — desktop only */}
              <Button
                size="icon"
                variant="secondary"
                className={cn(
                  "hidden sm:flex h-9 w-9 rounded-full shadow-lg backdrop-blur-xs bg-background/80 hover:bg-background transition-transform duration-200 active:scale-90",
                  inCompare &&
                    "bg-primary text-primary-foreground hover:bg-primary/90",
                )}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (inCompare) {
                    removeFromCompare(product.id);
                  } else {
                    addToCompare(product);
                  }
                }}
                disabled={!inCompare && compareFull}
              >
                <GitCompareArrows className="h-4 w-4" />
              </Button>
              {/* Quick View — desktop only */}
              <Button
                size="icon"
                variant="secondary"
                className="hidden sm:flex h-9 w-9 rounded-full shadow-lg backdrop-blur-xs bg-background/80 hover:bg-background transition-transform duration-200 active:scale-90"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setQuickViewOpen(true);
                }}
              >
                <Eye className="h-4 w-4" />
              </Button>
              {/* Wishlist — always visible */}
              {workspaceId && (
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-9 w-9 rounded-full shadow-lg backdrop-blur-xs bg-background/80 hover:bg-background transition-transform duration-200 active:scale-90"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleWishlist.mutate({
                      productId: product.id,
                      workspaceId,
                      isInWishlist,
                    });
                  }}
                >
                  <Heart
                    className={cn(
                      "h-4 w-4 transition-colors",
                      isInWishlist && "fill-destructive text-destructive",
                    )}
                  />
                </Button>
              )}
              {/* Botão único de compra (o atalho «Comprar agora» foi retirado para uniformizar) */}
              {!isPriceOnRequest && (
                <>
                  {/* Cart — always visible */}
                  <Button
                    size="icon"
                    className="h-10 w-10 rounded-full shadow-lg transition-transform duration-200 active:scale-90"
                    onClick={handleAddToCart}
                    disabled={!canAddToCart}
                    aria-label={
                      quoteOnly
                        ? STORE_REQUEST_QUOTE_LABEL
                        : STORE_ADD_TO_CART_LABEL
                    }
                    title={
                      quoteOnly
                        ? STORE_REQUEST_QUOTE_LABEL
                        : STORE_ADD_TO_CART_LABEL
                    }
                  >
                    {quoteOnly ? (
                      <MessageSquareText className="h-4 w-4" />
                    ) : (
                      <ShoppingBag className="h-4 w-4" />
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="p-3 sm:p-4 flex flex-col flex-1 gap-1.5">
            {/* Seller badge for C2C */}
            {(product as any)._isC2C && (product as any)._sellerName && (
              <Link
                to={`/store/${workspaceSlug}/seller/${(product as any)._sellerSlug || (product as any)._sellerId}`}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-primary/80 hover:text-primary transition-colors w-fit"
                onClick={(e) => e.stopPropagation()}
              >
                <User className="h-3 w-3" />
                Vendido por {(product as any)._sellerName}
              </Link>
            )}
            {categoryLabel && (
              <p className="hidden sm:block text-[10px] sm:text-[11px] font-semibold text-primary/70 uppercase tracking-wider sm:tracking-widest line-clamp-1 overflow-hidden text-ellipsis">
                {categoryLabel}
              </p>
            )}
            <h3 className="text-sm sm:text-base font-semibold text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors duration-200">
              {product.name}
            </h3>
            {(product.matched_reference || product.sku) && (
              <p className="text-[11px] font-mono text-muted-foreground truncate">
                Ref. {product.matched_reference || product.sku}
              </p>
            )}

            <StoreStockLevel
              product={product}
              storeDefault={storeAvailabilityDefault}
              className="mt-0.5"
            />

            {/* Stars + review count */}
            {reviewCount > 0 && (
              <div className="flex items-center gap-1">
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={cn(
                        "h-3 w-3",
                        s <= Math.round(reviewAvg)
                          ? "fill-warning text-warning"
                          : "text-muted-foreground/30",
                      )}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-muted-foreground">
                  ({reviewCount})
                </span>
              </div>
            )}

            {product.short_description && (
              <p className="hidden sm:block text-sm text-muted-foreground line-clamp-2 mt-auto">
                {product.short_description}
              </p>
            )}
            {isPriceOnRequest ? (
              <div className="flex items-center gap-2 pt-2 mt-auto">
                <MessageSquareText className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-primary">
                  Preço sob consulta
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-baseline gap-2 pt-2 mt-auto">
                  <span className="text-base sm:text-lg font-bold text-primary">
                    {formatStorePrice(effectivePrice)}
                  </span>
                  <StoreVatLabel />
                  {isDiscounted && !pricing.isPromo && (
                    <>
                      <span className="text-sm text-muted-foreground line-through">
                        {formatStorePrice(product.base_price)}
                      </span>
                      {savingsPercent > 0 && (
                        <Badge className="text-[10px] px-1.5 py-0 bg-destructive/10 text-destructive border-0">
                          <Flame className="h-2.5 w-2.5 mr-0.5" />-
                          {savingsPercent}%
                        </Badge>
                      )}
                    </>
                  )}
                  {pricing.isPromo && pricing.lowestPrice30d && (
                    <span className="text-sm text-muted-foreground line-through">
                      {formatStorePrice(pricing.lowestPrice30d)}
                    </span>
                  )}
                  {pricing.isPromo && savingsPercent > 0 && (
                    <Badge className="text-[10px] px-1.5 py-0 bg-destructive/10 text-destructive border-0">
                      <Flame className="h-2.5 w-2.5 mr-0.5" />-{savingsPercent}%
                    </Badge>
                  )}
                  {product.billing_type === "recurring" && (
                    <span className="text-xs text-muted-foreground">/mês</span>
                  )}
                </div>
                {pricing.isPromo && pricing.lowestPrice30d && (
                  <p className="text-[9px] text-muted-foreground mt-0.5">
                    Preço mais baixo últimos 30 dias:{" "}
                    {formatStorePrice(pricing.lowestPrice30d)}
                  </p>
                )}
                {discountLabel && !pricing.isPromo && (
                  <Badge
                    variant="outline"
                    className="text-[10px] px-1.5 py-0 mt-1 w-fit"
                    style={{
                      borderColor: tierPricing?.tier?.color || undefined,
                      color: tierPricing?.tier?.color || undefined,
                    }}
                  >
                    {discountLabel}
                  </Badge>
                )}
              </>
            )}

            {/* Stock urgency bar */}
            {showStockBar && (
              <div className="mt-2">
                <div className="flex items-center gap-1.5 mb-1">
                  <Flame className="h-3 w-3 text-destructive" />
                  <span className="text-[11px] font-medium text-destructive">
                    Quase a esgotar — restam {product.stock_quantity}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-destructive to-orange-400 transition-all duration-500"
                    style={{ width: `${stockPercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </Link>

      {/* Quick View Modal */}
      <StoreQuickViewModal
        product={product}
        workspaceSlug={workspaceSlug}
        tierPricing={tierPricing}
        reviewStats={reviewStats}
        open={quickViewOpen}
        onOpenChange={setQuickViewOpen}
      />
    </motion.div>
  );
}
