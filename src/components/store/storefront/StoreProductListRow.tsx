import { StoreCardImage } from "@/components/store/StoreCardImage";
import { Link, useNavigate } from "@/lib/router-compat";
import { toast } from "sonner";
import { useStoreVariantProductIds } from "@/hooks/useProductVariants";
import { productHasStoreOptions } from "@/lib/store/productOptions";
import { useStoreAvailabilityDisplay, useStoreQuoteAboveAmount } from "@/hooks/useStoreAvailability";
import { requiresQuote, STORE_REQUEST_QUOTE_LABEL } from "@/lib/store/purchaseRules";
import { motion } from "framer-motion";
import { MessageSquareText, Package, ShoppingBag, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useStoreCart } from "@/contexts/StoreCartContext";
import { getStorePrice } from "@/hooks/useStoreTierPricing";
import { getStorefrontItemPath } from "@/utils/getStorefrontItemPath";
import { StoreVatLabel } from "@/components/store/StoreVatLabel";
import { STORE_ADD_TO_CART_LABEL } from "@/lib/store/storeCartLabels";

interface StoreProductListRowProps {
  product: any;
  workspaceSlug: string;
  tierPricing?: any;
  reviewStats?: Map<string, { sum: number; count: number }> | undefined;
  salesCounts?: Map<string, number> | undefined;
  index?: number | undefined;
}

const eur = (v: number) => new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v || 0);

export function StoreProductListRow({
  product,
  workspaceSlug,
  tierPricing,
  reviewStats,
  salesCounts,
  index = 0,
}: StoreProductListRowProps) {
  const { addItem } = useStoreCart();
  const href = getStorefrontItemPath(workspaceSlug, product);
  const imageUrl = product.images?.[product.primary_image_index ?? 0] || product.images?.[0];
  // Disponibilidade do produto, senão a predefinição da loja do mesmo workspace
  const availability = useStoreAvailabilityDisplay(product)!;
  const isOutOfStock = !availability.purchasable;
  const isPriceOnRequest = !!product.price_on_request;
  const { price, isDiscounted } = getStorePrice(product.base_price, product.id, tierPricing, product);
  // Acima do valor definido pela loja, o produto vende-se por proposta, pedida na ficha.
  const quoteAboveAmount = useStoreQuoteAboveAmount(product.workspace_id);
  const quoteOnly = !isPriceOnRequest && requiresQuote(price, quoteAboveAmount);
  const stats = reviewStats?.get(product.id);
  const rating = stats && stats.count > 0 ? stats.sum / stats.count : null;
  const sold = salesCounts?.get(product.id) || 0;
  const navigate = useNavigate();
  const variantProductIds = useStoreVariantProductIds(product.workspace_id);
  const needsOptions = productHasStoreOptions(product) || variantProductIds.has(product.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.02, 0.2) }}
      className="flex gap-4 rounded-2xl border bg-card p-3 sm:p-4 transition-colors hover:border-foreground/20"
    >
      <Link to={href} className="shrink-0">
        <div className="h-24 w-24 sm:h-32 sm:w-32 overflow-hidden rounded-xl bg-muted flex items-center justify-center">
          {imageUrl ? (
            <StoreCardImage src={imageUrl} alt={product.name} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <Package className="h-8 w-8 text-muted-foreground/40" />
          )}
        </div>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div className="min-w-0">
          <Link to={href} className="block">
            <h3 className="truncate text-sm sm:text-base font-medium text-foreground hover:text-primary transition-colors">
              {product.name}
            </h3>
          </Link>
          {product.short_description && (
            <p className="mt-1 line-clamp-2 text-xs sm:text-sm text-muted-foreground">{product.short_description}</p>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            {(product.matched_reference || product.sku) && (
              <span className="font-mono">Ref. {product.matched_reference || product.sku}</span>
            )}
            {rating !== null && (
              <span className="inline-flex items-center gap-0.5">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {rating.toFixed(1)}
              </span>
            )}
            {sold > 0 && <span>{sold} vendidos</span>}
            {isOutOfStock && <Badge variant="secondary" className="text-[10px]">{availability.label}</Badge>}
            {(availability.madeToOrder || availability.level === "quick_delivery") && <Badge variant="outline" className="text-[10px]">{availability.label}</Badge>}
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            {isPriceOnRequest ? (
              <span className="text-sm font-semibold text-foreground">Preço sob consulta</span>
            ) : (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold text-foreground">{eur(price)}</span>
                  {isDiscounted && product.compare_at_price && (
                    <span className="text-xs text-muted-foreground line-through">{eur(product.compare_at_price)}</span>
                  )}
                </div>
                <StoreVatLabel />
              </>
            )}
          </div>

          {!isPriceOnRequest && !isOutOfStock && (
            <Button
              size="sm"
              className="gap-1.5 rounded-full"
              onClick={() => {
                if (quoteOnly) {
                  toast.info("Este produto é vendido por proposta. Peça-a na ficha do produto.");
                  navigate(href);
                  return;
                }
                // Material/Tecido/Tamanho escolhem-se na ficha, antes do carrinho
                if (needsOptions) {
                  toast.info("Escolha as opções do produto antes de adicionar ao carrinho.");
                  navigate(href);
                  return;
                }
                addItem({
                  productId: product.id,
                  name: product.name,
                  price,
                  currency: product.currency || "EUR",
                  image: imageUrl,
                  sku: product.sku || undefined,
                });
              }}
            >
              {quoteOnly ? <MessageSquareText className="h-3.5 w-3.5" /> : <ShoppingBag className="h-3.5 w-3.5" />}
              {quoteOnly ? STORE_REQUEST_QUOTE_LABEL : STORE_ADD_TO_CART_LABEL}
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
