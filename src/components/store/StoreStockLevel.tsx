import { cn } from "@/lib/utils";
import {
  storeAvailabilityDisplay,
  type AvailabilityFacts,
  type StoreAvailabilityDefault,
  type AvailabilityLevel,
} from "@/lib/store/storeAvailability";

interface StoreStockLevelProps {
  /**
   * Factos do produto: metadata (ou store_availability da lista), stock_status,
   * track_stock, stock_quantity, stock_reserved. A disponibilidade é por produto
   * (Em stock / Por encomenda / Indisponível) — ver src/lib/store/storeAvailability.ts.
   */
  product: AvailabilityFacts;
  /** Predefinição da loja do produto (useStoreAvailabilityDefault); sem ela, só a definição do produto. */
  storeDefault?: StoreAvailabilityDefault | undefined;
  /** Mostrar a legenda ao lado dos blocos */
  showLabel?: boolean | undefined;
  className?: string | undefined;
}

const FILLED: Record<AvailabilityLevel, number> = {
  in_stock: 3,
  made_to_order: 3,
  quick_delivery: 3,
  low_stock: 2,
  out_of_stock: 0,
  unavailable: 0,
};

export function StoreStockLevel({ product, storeDefault, showLabel = true, className }: StoreStockLevelProps) {
  const display = storeAvailabilityDisplay(product, storeDefault);
  const { level, label } = display;
  const filled = FILLED[level];
  const tone =
    level === "in_stock" || level === "quick_delivery" ? "success" : level === "low_stock" ? "warning" : level === "made_to_order" ? "primary" : "muted";

  return (
    <div
      className={cn("flex items-center gap-2", className)}
      role="img"
      aria-label={label}
      title={display.detail ?? label}
      data-availability={level}
    >
      <div className="flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn(
              "h-3 w-4 rounded-[2px] border",
              i < filled
                ? tone === "success"
                  ? "bg-success border-success"
                  : tone === "warning"
                    ? "bg-warning border-warning"
                    : "bg-primary border-primary"
                : "bg-muted border-border",
            )}
          />
        ))}
      </div>
      {showLabel && (
        <span
          className={cn(
            "text-[11px] font-medium",
            tone === "success"
              ? "text-success"
              : tone === "warning"
                ? "text-warning"
                : tone === "primary"
                  ? "text-primary"
                  : "text-muted-foreground",
          )}
        >
          {label}
        </span>
      )}
    </div>
  );
}
