import { StoreCardImage } from "@/components/store/StoreCardImage";
import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { Package } from "lucide-react";
import { StoreVatLabel } from "@/components/store/StoreVatLabel";

interface StoreCheaperAlternativesProps {
  productId: string;
  categoryId: string | null;
  workspaceId: string;
  workspaceSlug: string;
  currentPrice: number;
  /** Versão compacta em lista, para usar dentro do painel de compra. */
  compact?: boolean | undefined;
}

/** Alternativas mais baratas da mesma categoria (partilhado com o painel de compra). */
export function useStoreCheaperAlternatives(params: {
  productId: string;
  categoryId: string | null;
  workspaceId: string;
  currentPrice: number;
}) {
  const { productId, categoryId, workspaceId, currentPrice } = params;
  return useQuery({
    queryKey: ["store-cheaper-alternatives", productId, categoryId, currentPrice],
    enabled: !!categoryId && !!workspaceId && currentPrice > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("public_store_products")
        .select("id, store_slug, name, base_price, currency, images, primary_image_index")
        .eq("workspace_id", workspaceId)
        .eq("store_category_id", categoryId)
        .eq("store_published", true)
        .eq("status", "active")
        .neq("id", productId)
        .neq("stock_status", "out_of_stock")
        .lt("base_price", currentPrice)
        .order("base_price", { ascending: false })
        .limit(3);
      if (error) throw error;
      return (data || []) as any[];
    },
  });
}

/**
 * Alternativas mais baratas da mesma categoria (down-sell).
 * Evita perder a venda quando o preço é o obstáculo.
 */
export function StoreCheaperAlternatives({
  productId,
  categoryId,
  workspaceId,
  workspaceSlug,
  currentPrice,
  compact = false,
}: StoreCheaperAlternativesProps) {
  const { data: items = [] } = useStoreCheaperAlternatives({
    productId,
    categoryId,
    workspaceId,
    currentPrice,
  });



  if (!items.length) return null;

  if (compact) {
    return (
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">
          Se o orçamento é apertado, estas opções da mesma categoria custam menos.
        </p>
        {items.map((p: any) => {
          const idx = p.primary_image_index ?? 0;
          const img = p.images?.[idx] || p.images?.[0];
          const saving = currentPrice - p.base_price;
          const pct = currentPrice > 0 ? Math.round((saving / currentPrice) * 100) : 0;
          return (
            <Link
              key={p.id}
              to={`/store/${workspaceSlug}/product/${(p as any).store_slug || p.id}`}
              className="flex items-center gap-3 rounded-xl border p-2 transition-colors hover:bg-muted/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border bg-muted">
                {img ? (
                  <StoreCardImage src={img} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <Package className="m-2 h-6 w-6 text-muted-foreground/40" aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs font-medium">{p.name}</span>
              <span className="text-right">
                <span className="block text-sm font-semibold">{formatStorePrice(Number(p.base_price))}</span>
                {pct > 0 && <span className="block text-[10px] text-destructive">-{pct}%</span>}
              </span>
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <section className="mt-12" aria-labelledby="alternatives-heading">
      <h2 id="alternatives-heading" className="mb-2 text-xl font-semibold">
        Alternativas mais acessíveis
      </h2>
      <p className="mb-6 text-sm text-muted-foreground">
        Opções da mesma categoria com preço mais baixo.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        {items.map((p: any) => {
          const idx = p.primary_image_index ?? 0;
          const img = p.images?.[idx] || p.images?.[0];
          const saving = currentPrice - p.base_price;
          return (
            <Link
              key={p.id}
              to={`/store/${workspaceSlug}/product/${(p as any).store_slug || p.id}`}
              className="group rounded-2xl border p-3 transition-colors hover:bg-muted/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            >
              <div className="mb-3 aspect-square overflow-hidden rounded-xl bg-muted">
                {img ? (
                  <StoreCardImage
                    src={img}
                    alt={p.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Package className="h-8 w-8 text-muted-foreground/30" aria-hidden="true" />
                  </div>
                )}
              </div>
              <p className="line-clamp-2 text-sm font-medium">{p.name}</p>
              <p className="mt-1 text-sm font-semibold text-primary">
                {formatStorePrice(Number(p.base_price))} <StoreVatLabel />
              </p>
              <p className="text-xs text-muted-foreground">Menos {formatStorePrice(saving)}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
