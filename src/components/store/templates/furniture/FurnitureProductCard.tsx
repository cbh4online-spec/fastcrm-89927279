/**
 * Cartão de produto do template «Casa & Mobiliário».
 * Mostra só dados da ficha: imagens, nome, categoria (se visível na loja), preço
 * (mesmo cálculo do cartão clássico, com IVA/tarifa B2B), «Preço sob consulta» e
 * a disponibilidade do produto (Esgotado, Indisponível, Por encomenda). Não mostra avaliações, dimensões, descontos nem condições comerciais.
 */
import { Link } from "@/lib/router-compat";
import { Package } from "lucide-react";
import { getStorePrice, type StoreTierPricing } from "@/hooks/useStoreTierPricing";
import { usePublicCategoryVisibility, type StoreProduct } from "@/hooks/useStoreProducts";
import { publicCategoryLabel } from "@/lib/store/categoryTree";
import { getStorefrontItemPath } from "@/utils/getStorefrontItemPath";
import { StoreVatLabel } from "@/components/store/StoreVatLabel";
import { useStoreAvailabilityDisplay } from "@/hooks/useStoreAvailability";

const eur = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });

export function formatFurniturePrice(value: number, currency?: string | null): string {
  if (!currency || currency.toUpperCase() === "EUR") return eur.format(value);
  try {
    return new Intl.NumberFormat("pt-PT", { style: "currency", currency }).format(value);
  } catch {
    return eur.format(value);
  }
}

export function FurnitureProductCard({
  product,
  workspaceSlug,
  tierPricing,
}: {
  product: StoreProduct;
  workspaceSlug: string;
  tierPricing?: StoreTierPricing | null | undefined;
}) {
  const href = getStorefrontItemPath(workspaceSlug, product as never);
  const categoryLabel = publicCategoryLabel(product, usePublicCategoryVisibility(product.workspace_id));
  const primary = product.primary_image_index ?? 0;
  const image = product.images?.[primary] || product.images?.[0];
  const second = (product.images?.length ?? 0) > 1 ? product.images.find((_, i) => i !== primary) : undefined;
  const onRequest = !!product.price_on_request;
  // Disponibilidade por produto (Em stock / Por encomenda / Indisponível)
  // Disponibilidade do produto, senão a predefinição da loja do mesmo workspace
  const availability = useStoreAvailabilityDisplay(product)!;
  const outOfStock = !availability.purchasable;
  // Mesmo preço do cartão clássico (IVA do artigo, tarifa B2B), sem mostrar o «antes».
  const { price } = getStorePrice(product.base_price, product.id, tierPricing, product as never);

  return (
    <Link
      to={href}
      className="group block rounded-xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
        {image ? (
          <>
            <img
              src={image}
              alt={product.name}
              loading="lazy"
              className={`h-full w-full object-cover transition-opacity duration-300 ${second ? "group-hover:opacity-0" : ""}`}
            />
            {second && (
              <img
                src={second}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
            <Package className="h-10 w-10 text-muted-foreground/50" />
          </div>
        )}
        {outOfStock && (
          <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium">{availability.label}</span>
        )}
        {(availability.madeToOrder || availability.level === "quick_delivery") && (
          <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium">{availability.label}</span>
        )}
      </div>
      <div className="mt-2 space-y-0.5">
        {categoryLabel && <p className="text-xs text-muted-foreground">{categoryLabel}</p>}
        <h3 className="line-clamp-2 text-sm font-medium leading-snug group-hover:underline">{product.name}</h3>
        {onRequest ? (
          <p className="text-sm text-muted-foreground">Preço sob consulta</p>
        ) : (
          <p className="flex items-baseline gap-1.5">
            <span className="text-base font-semibold">{formatFurniturePrice(price, product.currency)}</span>
            <StoreVatLabel />
          </p>
        )}
      </div>
    </Link>
  );
}
