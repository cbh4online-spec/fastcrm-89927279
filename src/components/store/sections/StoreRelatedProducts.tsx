import { StoreCardImage } from "@/components/store/StoreCardImage";
import { publicStoreProducts } from "@/lib/store/publicStoreProducts";
import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@/lib/router-compat";
import { Package } from "lucide-react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { StoreVatLabel } from "@/components/store/StoreVatLabel";
import {
  classifyRelationIntent,
  rankRelationOffers,
  type RelationIntent,
  type RelationOffer,
} from "@/lib/ai-commerce/relationIntent";

interface StoreRelatedProductsProps {
  productId: string;
  categoryId: string | null;
  workspaceId: string;
  workspaceSlug: string;
  /** Preço do produto principal — usado para ordenar up-sell vs down-sell. */
  sourcePrice?: number | null | undefined;
  /** Produto principal disponível? Se não, prioriza alternativas (nunca perder a venda). */
  sourceAvailable?: boolean | undefined;
}

export function StoreRelatedProducts({ productId, categoryId, workspaceId, workspaceSlug, sourcePrice = null, sourceAvailable = true }: StoreRelatedProductsProps) {
  const { data: products } = useQuery({
    queryKey: ["store-related", productId, categoryId, sourceAvailable],
    queryFn: async () => {
      // First try: get "related" relations from product_relations
      const { data: relations } = await supabase
        .from("product_relations")
        .select("target_product_id, relation_type, commercial_intent")
        .eq("source_product_id", productId)
        .in("relation_type", ["related", "alternative", "upgrade"])
        .eq("is_active", true)
        .order("sort_order")
        .limit(8);

      if (relations && relations.length > 0) {
        const targetIds = relations.map((r: any) => r.target_product_id);
        const { data: prods } = await publicStoreProducts()
          .select("id, store_slug, name, base_price, images, primary_image_index, category, stock_status")
          .in("id", targetIds)
          .eq("store_published", true)
          .eq("status", "active");

        if (prods && prods.length > 0) {
          type StoreProduct = (typeof prods)[number];
          const byId = new Map(prods.map((p) => [p.id, p]));
          const offers = relations
            .map((r: any) => {
              const product = byId.get(r.target_product_id);
              if (!product) return null;
              return {
                relationType: r.relation_type,
                intent: (r.commercial_intent ||
                  classifyRelationIntent(
                    r.relation_type,
                    sourcePrice,
                    product.base_price ?? null,
                  )) as RelationIntent,
                target: {
                  id: product.id,
                  name: product.name,
                  price: product.base_price ?? null,
                  status: "active",
                  stockStatus: product.stock_status ?? null,
                  storePublished: true,
                },
                payload: product,
              };
            })
            .filter(Boolean) as RelationOffer<StoreProduct>[];

          const ranked = rankRelationOffers<StoreProduct>(offers, {
            sourcePrice,
            sourceAvailable,
            limit: 8,
          });
          const ordered = sourceAvailable
            ? [...ranked.upsell, ...ranked.downsell]
            : [...ranked.downsell, ...ranked.upsell];
          const unique: StoreProduct[] = [];
          for (const offer of ordered) {
            if (!unique.some((p) => p.id === offer.payload.id)) unique.push(offer.payload);
          }
          if (unique.length > 0) return unique.slice(0, 8);
        }
      }

      // Fallback: same category
      if (!categoryId) return [];
      const { data } = await publicStoreProducts()
        .select("id, store_slug, name, base_price, images, primary_image_index, category")
        .eq("workspace_id", workspaceId)
        .eq("store_category_id", categoryId)
        .eq("store_published", true)
        .eq("status", "active")
        .neq("id", productId)
        .order("store_sort_order", { ascending: true })
        .limit(8);
      return data || [];
    },
    staleTime: 60_000,
  });

  if (!products?.length) return null;

  return (
    <div className="mt-12">
      <h2 className="text-xl font-semibold mb-6">
        {sourceAvailable ? "Clientes também viram" : "Alternativas disponíveis agora"}
      </h2>
      <ScrollArea className="w-full">
        <div className="flex gap-4 pb-4">
          {products.map((p) => {
            const imgIdx = p.primary_image_index ?? 0;
            const img = p.images?.[imgIdx] || p.images?.[0];
            return (
              <Link
                key={p.id}
                to={`/store/${workspaceSlug}/product/${(p as any).store_slug || p.id}`}
                className="shrink-0 w-40 group"
              >
                <div className="h-40 w-40 rounded-lg overflow-hidden bg-muted border transition-shadow group-hover:shadow-md">
                  {img ? (
                    <StoreCardImage src={img} alt={p.name} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center">
                      <Package className="h-10 w-10 text-muted-foreground/20" />
                    </div>
                  )}
                </div>
                <div className="mt-2 space-y-0.5">
                  <p className="text-sm font-medium line-clamp-2 group-hover:text-primary transition-colors">{p.name}</p>
                  <p className="text-sm font-bold text-primary">{formatStorePrice(p.base_price)} <StoreVatLabel /></p>
                </div>
              </Link>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
}
