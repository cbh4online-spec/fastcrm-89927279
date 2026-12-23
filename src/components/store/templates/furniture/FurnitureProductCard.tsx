/**
 * Cartão de produto do template «Casa & Mobiliário».
 * Mostra só dados da ficha: imagens, nome, categoria (se visível na loja), preço
 * (mesmo cálculo do cartão clássico, com IVA/tarifa B2B), «Preço sob consulta» e
 * a disponibilidade do produto (Esgotado, Indisponível, Por encomenda). Não mostra avaliações, dimensões nem condições comerciais.
 * Descontos só com `showPromo` (faixa «Promoções»), e só de promoções ativas, com a referência Omnibus
 * (preço mais baixo dos últimos 30 dias, senão o preço anterior), como no cartão clássico.
 */
import { useState } from "react";
import { StoreCardImage } from "@/components/store/StoreCardImage";
import { Link } from "@/lib/router-compat";
import { Package } from "lucide-react";
import {
  getStorePrice,
  type StoreTierPricing,
} from "@/hooks/useStoreTierPricing";
import {
  usePublicCategoryVisibility,
  type StoreProduct,
} from "@/hooks/useStoreProducts";
import { publicCategoryLabel } from "@/lib/store/categoryTree";
import { getStorefrontItemPath } from "@/utils/getStorefrontItemPath";
import { StoreVatLabel } from "@/components/store/StoreVatLabel";
import { useStoreAvailabilityDisplay } from "@/hooks/useStoreAvailability";
import { formatStorePrice } from "@/lib/store/formatStorePrice";

const eur = new Intl.NumberFormat("pt-PT", {
  style: "currency",
  currency: "EUR",
});

export function formatFurniturePrice(
  value: number,
  currency?: string | null,
): string {
  if (!currency || currency.toUpperCase() === "EUR") return eur.format(value);
  try {
    return new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency,
    }).format(value);
  } catch {
    return eur.format(value);
  }
}

export function FurnitureProductCard({
  product,
  workspaceSlug,
  tierPricing,
  showPromo = false,
}: {
  product: StoreProduct;
  workspaceSlug: string;
  tierPricing?: StoreTierPricing | null | undefined;
  /** Mostra o desconto de uma promoção ativa (só na faixa «Promoções»). */
  showPromo?: boolean | undefined;
}) {
  const href = getStorefrontItemPath(workspaceSlug, product as never);
  const categoryLabel = publicCategoryLabel(
    product,
    usePublicCategoryVisibility(product.workspace_id),
  );
  const primary = product.primary_image_index ?? 0;
  const image = product.images?.[primary] || product.images?.[0];
  const second =
    (product.images?.length ?? 0) > 1
      ? product.images.find((_, i) => i !== primary)
      : undefined;
  // A segunda fotografia só se pede quando o rato passa pelo cartão.
  const [wasHovered, setWasHovered] = useState(false);
  const [secondReady, setSecondReady] = useState(false);
  const onRequest = !!product.price_on_request;
  // Disponibilidade por produto (Em stock / Por encomenda / Indisponível)
  // Disponibilidade do produto, senão a predefinição da loja do mesmo workspace
  const availability = useStoreAvailabilityDisplay(product)!;
  const outOfStock = !availability.purchasable;
  // Mesmo preço do cartão clássico (IVA do artigo, tarifa B2B), sem mostrar o «antes».
  const pricing = getStorePrice(
    product.base_price,
    product.id,
    tierPricing,
    product as never,
  );
  const { price } = pricing;
  const promo =
    showPromo &&
    pricing.isPromo &&
    pricing.lowestPrice30d &&
    pricing.lowestPrice30d > price
      ? pricing
      : null;

  return (
    <Link
      to={href}
      onMouseEnter={() => setWasHovered(true)}
      className="group block rounded-xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
        {image ? (
          <>
            <StoreCardImage
              src={image}
              alt={product.name}
              loading="lazy"
              className={`h-full w-full object-cover transition-opacity duration-300 ${secondReady ? "group-hover:opacity-0" : ""}`}
            />
            {second && wasHovered && (
              <img
                src={second}
                onLoad={() => setSecondReady(true)}
                alt=""
                aria-hidden="true"
                className={`absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 ${secondReady ? "group-hover:opacity-100" : ""}`}
              />
            )}
          </>
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            aria-hidden="true"
          >
            <Package className="h-10 w-10 text-muted-foreground/50" />
          </div>
        )}
        {outOfStock && (
          <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium">
            {availability.label}
          </span>
        )}
        {(availability.madeToOrder ||
          availability.level === "quick_delivery") && (
          <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium">
            {availability.label}
          </span>
        )}
      </div>
      <div className="mt-2 space-y-0.5">
        {categoryLabel && (
          <p className="text-xs text-muted-foreground">{categoryLabel}</p>
        )}
        <h3 className="line-clamp-2 text-sm font-medium leading-snug group-hover:underline">
          {product.name}
        </h3>
        {onRequest ? (
          <p className="text-sm text-muted-foreground">Preço sob consulta</p>
        ) : (
          <p className="flex items-baseline gap-1.5">
            <span className="text-base font-semibold">
              {formatFurniturePrice(price, product.currency)}
            </span>
            {promo && (
              <>
                <span className="text-sm text-muted-foreground line-through">
                  {formatStorePrice(promo.lowestPrice30d!)}
                </span>
                {(promo.savingsPercent ?? 0) > 0 && (
                  <span className="rounded bg-destructive/10 px-1.5 text-xs font-semibold text-destructive">
                    -{promo.savingsPercent}%
                  </span>
                )}
              </>
            )}
            <StoreVatLabel />
          </p>
        )}
        {promo && !onRequest && (
          <p className="text-[11px] text-muted-foreground">
            Preço mais baixo nos últimos 30 dias:{" "}
            {formatStorePrice(promo.lowestPrice30d!)}
          </p>
        )}
      </div>
    </Link>
  );
}
