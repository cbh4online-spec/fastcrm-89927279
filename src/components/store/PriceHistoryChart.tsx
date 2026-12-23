import { lazy, Suspense, useMemo } from "react";
import { ErrorBoundary } from "react-error-boundary";
import {
  usePriceHistory,
  type PriceHistoryPoint,
} from "@/hooks/usePriceComparison";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { formatEuro, validPriceHistory } from "@/lib/store/priceHistory";

// A biblioteca de gráficos pesa mais do que o resto da ficha e quase nenhum produto tem histórico para mostrar.
const PriceHistoryArea = lazy(() => import("./PriceHistoryArea"));

interface PriceHistoryChartProps {
  productId: string;
  currentPrice: number;
  currency?: string | undefined;
}

export function PriceHistoryChart({
  productId,
  currentPrice,
  currency = "EUR",
}: PriceHistoryChartProps) {
  const { data: rawHistory = [], isLoading } = usePriceHistory(productId);
  const history = useMemo(() => validPriceHistory(rawHistory), [rawHistory]);

  const chartData = useMemo(() => {
    return history.map((h) => ({
      date: format(new Date(h.recorded_at), "d MMM", { locale: pt }),
      price: Number(h.price),
      fullDate: format(new Date(h.recorded_at), "d MMM yyyy", { locale: pt }),
    }));
  }, [history]);

  const { lowestPrice, highestPrice, trend } = useMemo(() => {
    if (history.length === 0)
      return {
        lowestPrice: currentPrice,
        highestPrice: currentPrice,
        trend: "stable" as const,
      };
    const prices = history.map((h) => Number(h.price));
    const lowest = Math.min(...prices);
    const highest = Math.max(...prices);
    const lastPrice = prices[prices.length - 1];
    const prevPrice = prices.length > 1 ? prices[prices.length - 2] : lastPrice;
    const trend =
      lastPrice! < prevPrice!
        ? "down"
        : lastPrice! > prevPrice!
          ? "up"
          : "stable";
    return { lowestPrice: lowest, highestPrice: highest, trend };
  }, [history, currentPrice]);

  if (isLoading || history.length < 2) return null;

  const isAtLowest = currentPrice <= lowestPrice;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Histórico de Preço</h3>
        <div className="flex items-center gap-2">
          {isAtLowest && (
            <Badge variant="default" className="text-[10px] bg-primary">
              Preço mais baixo!
            </Badge>
          )}
          {trend === "down" && (
            <TrendingDown className="h-4 w-4 text-primary" />
          )}
          {trend === "up" && (
            <TrendingUp className="h-4 w-4 text-destructive" />
          )}
          {trend === "stable" && (
            <Minus className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </div>

      <div className="h-[120px] w-full">
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <PriceHistoryArea data={chartData} currency={currency} />
          </Suspense>
        </ErrorBoundary>
      </div>

      <div className="flex justify-between text-[11px] text-muted-foreground">
        <span>Mín: {formatEuro(lowestPrice, currency)}</span>
        <span>Máx: {formatEuro(highestPrice, currency)}</span>
      </div>
    </div>
  );
}
