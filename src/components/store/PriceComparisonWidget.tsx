import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { Link } from "@/lib/router-compat";
import { usePriceComparison, useExternalPrices } from "@/hooks/usePriceComparison";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, BarChart3 } from "lucide-react";
import { StoreVatLabel } from "@/components/store/StoreVatLabel";
import { prepareCompetitorRefs } from "@/lib/pricing/competitorDisplay";

interface PriceComparisonWidgetProps {
  productId: string;
  productName: string;
  currentPrice: number;
  category: string | undefined;
  workspaceId: string;
  workspaceSlug: string;
  currency?: string | undefined;
}

export function PriceComparisonWidget({
  productId,
  productName,
  currentPrice,
  category,
  workspaceId,
  workspaceSlug,
  currency = "EUR",
}: PriceComparisonWidgetProps) {
  const { data: internalProducts = [] } = usePriceComparison(productId, category, workspaceId);
  const { data: externalPrices = [] } = useExternalPrices(productId);

  const {
    refs: competitorRefs,
    cheapestVisible,
    lastFetchedAt,
  } = prepareCompetitorRefs(externalPrices, currentPrice, { max: 4 });

  if (internalProducts.length === 0 && competitorRefs.length === 0) return null;

  const savings = cheapestVisible !== null ? cheapestVisible - currentPrice : null;
  const savingsPct =
    savings !== null && cheapestVisible ? Math.round((savings / cheapestVisible) * 100) : null;
  const updatedLabel = lastFetchedAt
    ? new Date(lastFetchedAt).toLocaleDateString("pt-PT", { day: "2-digit", month: "short" })
    : null;


  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <BarChart3 className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold">Comparar Preços</h3>
        {competitorRefs.length > 0 && (
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
            Melhor preço
          </Badge>
        )}
      </div>

      {/* Internal comparison */}
      {internalProducts.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium">Na nossa loja</p>
          <div className="space-y-1.5">
            {internalProducts.slice(0, 4).map((p) => {
              const isCheaper = p.base_price < currentPrice;
              const primaryIdx = 0;
              return (
                <Link
                  key={p.id}
                  to={`/store/${workspaceSlug}/product/${(p as any).store_slug || p.id}`}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-muted shrink-0">
                    {p.images?.[primaryIdx] ? (
                      <img src={p.images[primaryIdx]} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs truncate">{p.name}</p>
                  </div>
                  <span className={`text-sm font-bold ${isCheaper ? "text-green-600" : "text-foreground"}`}>
                    {formatStorePrice(p.base_price)} <StoreVatLabel />
                  </span>
                  {isCheaper && (
                    <Badge variant="secondary" className="text-[10px] px-1 py-0">
                      -{Math.round(((currentPrice - p.base_price) / currentPrice) * 100)}%
                    </Badge>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* External prices — uma loja por linha, apenas acima do nosso preço */}
      {competitorRefs.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium">Noutras lojas</p>
          <div className="space-y-1.5">
            {competitorRefs.map((ep) => (
              <a
                key={ep.id}
                href={ep.url ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{ep.storeLabel}</p>
                </div>
                <span className="text-sm font-bold text-foreground">{formatStorePrice(ep.price)}</span>
                <ExternalLink className="h-3 w-3 text-muted-foreground" />
              </a>
            ))}
          </div>
          {savings !== null && savings > 0 && (
            <p className="text-xs text-green-600 font-medium">
              Poupa {formatStorePrice(savings)}
              {savingsPct ? ` (${savingsPct}%)` : ""} face à loja mais barata listada
            </p>
          )}
          {updatedLabel && (
            <p className="text-[11px] text-muted-foreground">Atualizado a {updatedLabel}</p>
          )}
        </div>
      )}
    </div>
  );
}
