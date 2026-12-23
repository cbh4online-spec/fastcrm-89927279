import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { Wrench } from "lucide-react";
import type { StoreAssemblyOffer } from "./useCheckoutPricing";

export const ASSEMBLY_ON_REQUEST_LABEL = "Montagem sob orçamento";

interface Props {
  offers: StoreAssemblyOffer[];
  selectedIds: string[];
  onToggle: (productId: string, checked: boolean) => void;
}

/**
 * Montagem opcional, escolhida produto a produto. Só aparece quando a loja tem um método de
 * montagem ativo. Sem preço definido (ficha ou categoria) mostra «Montagem sob orçamento» e não
 * pode ser escolhida: nunca se cobra 0 € nem um valor inventado. O servidor recalcula o preço.
 */
export function CheckoutAssemblySection({ offers, selectedIds, onToggle }: Props) {
  if (offers.length === 0) return null;
  const details = [...new Set(offers.map((o) => o.details).filter((d): d is string => !!d))];
  return (
    <div className="space-y-3" data-testid="checkout-assembly">
      <h3 className="text-sm font-semibold flex items-center gap-2">
        <Wrench className="h-4 w-4 text-primary" aria-hidden="true" />
        Montagem (opcional)
      </h3>
      <ul className="space-y-2">
        {offers.map((o) => {
          const priced = typeof o.unitPrice === "number" && o.unitPrice > 0;
          const id = `assembly-${o.productId}`;
          return (
            <li key={o.productId} className="rounded-lg border p-3">
              {priced ? (
                <label htmlFor={id} className="flex items-start gap-2 cursor-pointer">
                  <input
                    id={id}
                    type="checkbox"
                    className="accent-primary mt-1 h-4 w-4"
                    checked={selectedIds.includes(o.productId)}
                    onChange={(e) => onToggle(o.productId, e.target.checked)}
                    data-testid="checkout-assembly-option"
                  />
                  <span className="flex-1 text-sm">
                    Montagem de «{o.name}»
                    {o.quantity > 1 ? ` (${o.quantity} un. × ${formatStorePrice(o.unitPrice as number)})` : ""}
                  </span>
                  <span className="text-sm font-medium">{formatStorePrice((o.unitPrice as number) * o.quantity)}</span>
                </label>
              ) : (
                <div className="flex items-start justify-between gap-2 text-sm" data-testid="checkout-assembly-on-request">
                  <span>Montagem de «{o.name}»</span>
                  <span className="text-muted-foreground">{ASSEMBLY_ON_REQUEST_LABEL}</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {offers.some((o) => o.onRequest) && (
        <p className="text-xs text-muted-foreground">
          Para a montagem sob orçamento, contacte a loja depois da encomenda. Não é cobrada agora.
        </p>
      )}
      {details.map((d) => (
        <p key={d} className="text-xs text-muted-foreground whitespace-pre-line">{d}</p>
      ))}
    </div>
  );
}
