import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { useState } from "react";
import { Link } from "@/lib/router-compat";
import { ShoppingBag, Minus, Plus, ExternalLink, Star, Check, MessageSquareText } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useStoreCart } from "@/contexts/StoreCartContext";
import { getStorePrice } from "@/hooks/useStoreTierPricing";
import { StoreProductBadges } from "@/components/store/StoreProductBadges";
import { cn } from "@/lib/utils";
import { StoreVatLabel } from "@/components/store/StoreVatLabel";
import { usePublicCategoryVisibility, type StoreProduct } from "@/hooks/useStoreProducts";
import { publicCategoryLabel } from "@/lib/store/categoryTree";
import { getStorefrontItemPath } from "@/utils/getStorefrontItemPath";

import { useStoreVariantProductIds } from "@/hooks/useProductVariants";
import { productHasStoreOptions } from "@/lib/store/productOptions";
import { useStoreAvailabilityDisplay, useStoreQuoteAboveAmount } from "@/hooks/useStoreAvailability";
import { requiresQuote } from "@/lib/store/purchaseRules";
import { useNavigate } from "@/lib/router-compat";
import { toast } from "sonner";
import { STORE_ADD_TO_CART_LABEL } from "@/lib/store/storeCartLabels";

interface StoreQuickViewModalProps {
  product: StoreProduct;
  workspaceSlug: string;
  tierPricing?: any;
  reviewStats?: Map<string, { sum: number; count: number }> | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StoreQuickViewModal({ product, workspaceSlug, tierPricing, reviewStats, open, onOpenChange }: StoreQuickViewModalProps) {
  const { addItem } = useStoreCart();
  const [quantity, setQuantity] = useState(1);
  const primaryIndex = product.primary_image_index ?? 0;
  const categoryLabel = publicCategoryLabel(product, usePublicCategoryVisibility(product.workspace_id));
  const imageUrl = product.images?.[primaryIndex] || product.images?.[0];
  // Disponibilidade do produto, senão a predefinição da loja do mesmo workspace
  const availability = useStoreAvailabilityDisplay(product)!;
  const isOutOfStock = !availability.purchasable;
  const isPriceOnRequest = !!product.price_on_request;
  const pricing = getStorePrice(product.base_price, product.id, tierPricing, product);
  const { price: effectivePrice, isDiscounted, discountLabel } = pricing;
  // Acima do valor definido pela loja, o produto vende-se por proposta, pedida na ficha.
  const quoteAboveAmount = useStoreQuoteAboveAmount(product.workspace_id);
  const quoteOnly = !isPriceOnRequest && requiresQuote(effectivePrice, quoteAboveAmount);
  const productHref = getStorefrontItemPath(workspaceSlug, product as any);

  const reviewData = reviewStats?.get(product.id);
  const reviewCount = reviewData?.count || 0;
  const reviewAvg = reviewCount > 0 ? reviewData!.sum / reviewCount : 0;

  const variantProductIds = useStoreVariantProductIds(product.workspace_id);
  const needsOptions = productHasStoreOptions(product as any) || variantProductIds.has(product.id);
  const navigate = useNavigate();

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    // Material/Tecido/Tamanho escolhem-se na ficha, antes do carrinho
    if (needsOptions) {
      onOpenChange(false);
      toast.info("Escolha as opções do produto antes de adicionar ao carrinho.");
      navigate(productHref);
      return;
    }
    addItem(
      {
        productId: product.id,
        name: product.name,
        price: effectivePrice,
        currency: product.currency,
        image: imageUrl,
        sku: product.sku || undefined,
      },
      quantity
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden">
        <div className="grid sm:grid-cols-2">
          {/* Image */}
          <div className="aspect-square bg-muted relative overflow-hidden">
            {imageUrl ? (
              <img src={imageUrl} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <ShoppingBag className="h-16 w-16 text-muted-foreground/20" />
              </div>
            )}
            <div className="absolute top-3 left-3 flex flex-col gap-1.5">
              {product.store_featured && (
                <Badge className="bg-primary/90 text-primary-foreground gap-1 shadow-md">
                  <Star className="h-3 w-3" />
                  Destaque
                </Badge>
              )}
              <StoreProductBadges
                createdAt={product.created_at}
                trackStock={product.track_stock}
                stockQuantity={product.stock_quantity}
                isDiscounted={isDiscounted}
                compact
                stockUrgency={availability.showStockUrgency}
              />
            </div>
            {isOutOfStock && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-xs">
                <Badge variant="secondary" className="text-sm font-medium px-4 py-1">{availability.label}</Badge>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="p-6 flex flex-col gap-4">
            <DialogHeader className="text-left">
              {categoryLabel && (
                <p className="text-[11px] font-semibold text-primary/70 uppercase tracking-widest">{categoryLabel}</p>
              )}
              <DialogTitle className="text-xl font-bold leading-tight">{product.name}</DialogTitle>
            </DialogHeader>

            {reviewCount > 0 && (
              <div className="flex items-center gap-1">
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className={cn("h-3.5 w-3.5", s <= Math.round(reviewAvg) ? "fill-warning text-warning" : "text-muted-foreground/30")} />
                  ))}
                </div>
                <span className="text-xs text-muted-foreground ml-1">({reviewCount})</span>
              </div>
            )}

            {isPriceOnRequest ? (
              <div className="flex items-center gap-2">
                <MessageSquareText className="h-5 w-5 text-primary" />
                <span className="text-lg font-semibold text-primary">Preço sob consulta</span>
              </div>
            ) : (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-primary">{formatStorePrice(effectivePrice)}</span>
                  <StoreVatLabel />
                  {isDiscounted && (
                    <span className="text-sm text-muted-foreground line-through">{formatStorePrice(product.base_price)}</span>
                  )}
                  {product.billing_type === "recurring" && (
                    <span className="text-xs text-muted-foreground">/mês</span>
                  )}
                </div>
                {discountLabel && (
                  <Badge variant="outline" className="text-[10px] w-fit">{discountLabel}</Badge>
                )}
              </>
            )}

            {product.short_description && (
              <p className="text-sm text-muted-foreground line-clamp-3">{product.short_description}</p>
            )}

            {product.benefits && product.benefits.length > 0 && (
              <ul className="space-y-1">
                {product.benefits.slice(0, 3).map((b, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                    <Check className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                    {b}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-auto space-y-3">
              {availability.detail && (
                <p className="text-sm font-medium text-foreground">{availability.detail}</p>
              )}
              {isPriceOnRequest || quoteOnly ? (
                <Button variant="outline" className="w-full gap-2" asChild>
                  <Link to={productHref}>
                    <ExternalLink className="h-4 w-4" />
                    {quoteOnly ? "Ver detalhes e pedir proposta" : "Ver Detalhes e Pedir Preço"}
                  </Link>
                </Button>
              ) : (
                <>
                  {/* Quantity */}
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">Qtd:</span>
                    <div className="flex items-center border rounded-lg overflow-hidden">
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none" onClick={() => setQuantity(Math.max(1, quantity - 1))}>
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                      <span className="w-10 text-center text-sm font-medium">{quantity}</span>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none" onClick={() => setQuantity(quantity + 1)}>
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <Button className="w-full gap-2" onClick={handleAddToCart} disabled={isOutOfStock}>
                    <ShoppingBag className="h-4 w-4" />
                    {STORE_ADD_TO_CART_LABEL}
                  </Button>

                  <Button variant="outline" className="w-full gap-2" asChild>
                    <Link to={productHref}>
                      <ExternalLink className="h-4 w-4" />
                      Ver Detalhes
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
