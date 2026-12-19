import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { motion, AnimatePresence } from "framer-motion";
import { useScrolledPast } from "@/hooks/store/useScrolledPast";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STORE_ADD_TO_CART_LABEL } from "@/lib/store/storeCartLabels";

interface StoreMobileConversionBarProps {
  product: {
    id: string;
    name: string;
    price: number;
    currency: string;
    image?: string | undefined;
    sku?: string | undefined;
  };
  workspaceSlug?: string | undefined;
  isOutOfStock: boolean;
  triggerRef: React.RefObject<HTMLElement>;
  /** Mesma ação do botão principal da ficha (valida as escolhas obrigatórias). */
  onAddToCart: () => void;
}

export function StoreMobileConversionBar({
  product,
  isOutOfStock,
  triggerRef,
  onAddToCart,
}: StoreMobileConversionBarProps) {
  // Só aparece depois de o botão principal ter saído do ecrã por cima.
  const visible = useScrolledPast(triggerRef);

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToCart();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 80 }}
          animate={{ y: 0 }}
          exit={{ y: 80 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="fixed bottom-0 left-0 right-0 z-50 lg:hidden border-t bg-background/95 backdrop-blur-lg shadow-[0_-4px_20px_rgba(0,0,0,0.1)]"
        >
          <div className="safe-area-bottom px-4 py-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground truncate">{product.name}</p>
              <p className="text-lg font-bold text-primary">{formatStorePrice(product.price)}</p>
            </div>
            <Button
              size="lg"
              className="gap-2 h-12 px-6 rounded-xl font-semibold text-base shadow-lg shadow-primary/20"
              onClick={handleAdd}
              disabled={isOutOfStock}
            >
              <ShoppingBag className="h-4 w-4" />
              {STORE_ADD_TO_CART_LABEL}
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
