import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { motion, AnimatePresence } from "framer-motion";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Minus, Plus, Trash2, ShoppingBag, Package } from "lucide-react";
import { useStoreCart } from "@/contexts/StoreCartContext";
import { useStoreVat } from "@/contexts/StoreVatContext";
import { useNavigate } from "@/lib/router-compat";
import { StoreCartUpsell } from "@/components/store/StoreCartUpsell";
import { StoreCartComplements } from "@/components/store/StoreCartComplements";
import { StoreCartStockGuard } from "@/components/store/StoreCartStockGuard";
import { StoreCartOptionsGuard } from "@/components/store/StoreCartOptionsGuard";
import { lineIdOf } from "@/stores/useStoreCartStore";
import { formatStoreOptions } from "@/lib/store/productOptions";
import { lineDeliveryDetail, useStoreCartOffers } from "@/hooks/useStoreCartOffers";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { toast } from "sonner";
import { StorePaymentMarks } from "@/components/store/StorePaymentMarks";
import { usePublicStoreSettings } from "@/hooks/useStoreSettings";

interface StoreCartDrawerProps {
  workspaceSlug: string;
}

export function StoreCartDrawer({ workspaceSlug }: StoreCartDrawerProps) {
  const { items, isOpen, setIsOpen, removeItem, updateQuantity, subtotal, totalItems } = useStoreCart();
  const { isB2B, vatRate } = useStoreVat();
  const navigate = useNavigate();
  const { workspaceId } = useResolveStoreWorkspace(workspaceSlug);
  const { complements, unavailable, optionIssues, deliveryDetails, hasBlockingIssue, isLoading, isChecking, isError, refetch } = useStoreCartOffers(
    workspaceId,
    items,
    { enabled: isOpen },
  );

  const stockPending = !workspaceId || isChecking;
  const handleCheckout = () => {
    if (stockPending) {
      toast.info("A confirmar o stock disponível…");
      return;
    }
    if (isError) {
      toast.error("Não foi possível confirmar o stock. Tente novamente.");
      return;
    }
    if (hasBlockingIssue) {
      toast.error(
        optionIssues.length > 0
          ? optionIssues[0]!.message
          : "Há artigos indisponíveis no carrinho. Escolha uma alternativa para continuar.",
      );
      return;
    }
    setIsOpen(false);
    navigate(`/store/${workspaceSlug}/checkout`);
  };

  const { data: storeSettings } = usePublicStoreSettings(workspaceId || "");
  const paymentMethods = storeSettings?.payment_methods;

  const vatAmount = isB2B ? subtotal * (vatRate / 100) : 0;
  const totalWithVat = isB2B ? subtotal + vatAmount : subtotal;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetContent className="flex flex-col w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            Carrinho ({totalItems})
          </SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-3">
            <ShoppingBag className="h-16 w-16 opacity-20" />
            <p>O carrinho está vazio</p>
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Continuar a comprar
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto space-y-3 py-4">
              <AnimatePresence mode="popLayout">
                {items.map((item) => (
                  <motion.div
                    key={lineIdOf(item)}
                    layout
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="flex gap-3"
                  >
                    <div className="h-20 w-20 rounded-xl overflow-hidden bg-muted shrink-0">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center">
                          <Package className="h-8 w-8 text-muted-foreground/30" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm line-clamp-2">{item.name}</h4>
                      {item.options && item.options.length > 0 && (
                        <p className="text-xs text-muted-foreground mt-0.5">{formatStoreOptions(item.options)}</p>
                      )}
                      {(() => {
                        const detail = lineDeliveryDetail(item, deliveryDetails);
                        return detail ? <p className="text-xs font-medium text-primary mt-0.5">{detail}</p> : null;
                      })()}
                      <p className="text-sm font-semibold text-primary mt-1">
                        {formatStorePrice(item.price * item.quantity)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <div className="flex items-center border rounded-lg overflow-hidden">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 rounded-none"
                            onClick={() => updateQuantity(lineIdOf(item), item.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="text-sm font-medium w-6 text-center">
                            {item.quantity}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 rounded-none"
                            onClick={() => updateQuantity(lineIdOf(item), item.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 ml-auto text-muted-foreground hover:text-destructive transition-colors"
                          onClick={() => removeItem(lineIdOf(item))}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <div className="border-t pt-4 space-y-4">
              {isError && (
                <div role="alert" className="flex items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs">
                  <span>Não foi possível confirmar o stock dos artigos.</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => void refetch()}>
                    Tentar novamente
                  </Button>
                </div>
              )}
              <StoreCartOptionsGuard
                issues={optionIssues}
                workspaceSlug={workspaceSlug}
                onNavigate={() => setIsOpen(false)}
              />
              <StoreCartStockGuard unavailable={unavailable} onResolved={() => void refetch()} />
              {complements.length > 0 || isLoading ? (
                <StoreCartComplements complements={complements} isLoading={isLoading} />
              ) : (
                <StoreCartUpsell workspaceSlug={workspaceSlug} />
              )}
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">
                  Subtotal {isB2B ? "(s/ IVA)" : ""}
                </span>
                <span className="text-lg font-bold">{formatStorePrice(subtotal)}</span>
              </div>
              {isB2B && (
                <>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">IVA ({vatRate}%)</span>
                    <span>{formatStorePrice(vatAmount)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground font-medium">Total c/ IVA</span>
                    <span className="text-xl font-bold">{formatStorePrice(totalWithVat)}</span>
                  </div>
                </>
              )}
              {!isB2B && (
                <p className="text-xs text-muted-foreground">
                  Preços com IVA incluído. Portes calculados no checkout
                </p>
              )}
              <Button
                className="w-full rounded-xl h-12 text-base transition-transform duration-200 active:scale-[0.98]"
                size="lg"
                onClick={handleCheckout}
                disabled={stockPending || isError || hasBlockingIssue}
                aria-busy={stockPending}
              >
                {stockPending ? "A confirmar stock…" : "Finalizar Compra"}
              </Button>
              <StorePaymentMarks
                paymentMethods={paymentMethods}
                className="justify-center"
              />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
