import { useEffect, useRef, useMemo } from "react";
import { POSProductSelector } from "./POSProductSelector";
import { ProposalCart, CartItem } from "./ProposalCart";
import { AIProductSuggestions } from "./AIProductSuggestions";
import { useProposalCart } from "@/hooks/useProposalItems";
import { useContactPricing } from "@/hooks/useContactPricing";
import type { Product } from "@/types/product";

interface POSProposalBuilderProps {
  opportunityTitle?: string | undefined;
  opportunityValue?: number | undefined;
  leadName?: string | undefined;
  companyName?: string | undefined;
  contactId?: string | undefined;
  onItemsChange?: ((items: CartItem[]) => void) | undefined;
  initialItems?: CartItem[] | undefined;
}

export function POSProposalBuilder({
  opportunityTitle,
  opportunityValue,
  leadName,
  companyName,
  contactId,
  onItemsChange,
  initialItems,
}: POSProposalBuilderProps) {
  const {
    items,
    addItem,
    removeItem,
    updateQuantity,
    updatePrice,
    updateDiscount,
    updateName,
    updateDescription,
    clearCart,
    getSelectedProductIds,
    setItems,
  } = useProposalCart();

  // Get contact's price tier for automatic discount application
  const { tier, discountPercentage, getProductPriceSync } = useContactPricing(contactId);

  // Usar ref para rastrear o hash dos items já inicializados
  const lastInitializedItemsRef = useRef<string | null>(null);

  // Initialize with existing items - verificar por conteúdo, não apenas flag booleana
  useEffect(() => {
    if (!initialItems || initialItems.length === 0) return;
    
    // Criar hash simples dos items para comparação
    const itemsHash = JSON.stringify(
      initialItems.map(i => ({ 
        id: i.product.id, 
        qty: i.quantity,
        price: i.priceOverride,
        discount: i.discount 
      }))
    );
    
    // Só inicializar se for diferente do que já inicializamos
    if (lastInitializedItemsRef.current !== itemsHash) {
      setItems(initialItems);
      lastInitializedItemsRef.current = itemsHash;
    }
  }, [initialItems, setItems]);

  // Sync items to parent when state changes
  useEffect(() => {
    onItemsChange?.(items);
  }, [items, onItemsChange]);

  // When adding a product, apply tier pricing if available
  const handleAddProduct = (product: Product) => {
    // If contact has a tier, apply the tier price as the override
    if (tier && discountPercentage > 0) {
      const tierPrice = getProductPriceSync(product.base_price ?? 0);
      // Add with the tier price as override
      addItem(product);
      // Then update the price to reflect the tier
      if (tierPrice !== product.base_price) {
        updatePrice(product.id, tierPrice);
      }
    } else {
      addItem(product);
    }
  };

  const handleRemoveProduct = (productId: string) => {
    removeItem(productId);
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    updateQuantity(productId, quantity);
  };

  const handleUpdatePrice = (productId: string, price: number | undefined) => {
    updatePrice(productId, price);
  };

  const handleUpdateDiscount = (productId: string, discount: number | undefined) => {
    updateDiscount(productId, discount);
  };

  const handleUpdateName = (productId: string, name: string) => {
    updateName(productId, name);
  };

  const handleUpdateDescription = (productId: string, description: string) => {
    updateDescription(productId, description);
  };

  const handleClear = () => {
    clearCart();
  };

  // Create quantities map for the selector
  const quantities = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach(item => {
      map[item.product.id] = item.quantity;
    });
    return map;
  }, [items]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full min-h-[500px]">
      {/* Product Selector - Main Area */}
      <div className="lg:col-span-7 flex flex-col min-h-0">
        <POSProductSelector
          selectedProductIds={getSelectedProductIds()}
          quantities={quantities}
          onAddProduct={handleAddProduct}
          onRemoveProduct={handleRemoveProduct}
          onUpdateQuantity={handleUpdateQuantity}
        />
      </div>

      {/* Right Column: AI Suggestions + Cart stacked */}
      <div className="lg:col-span-5 flex flex-col gap-4 min-h-0">
        <div className="shrink-0 max-h-[35%] overflow-hidden">
          <AIProductSuggestions
            opportunityTitle={opportunityTitle}
            opportunityValue={opportunityValue}
            leadName={leadName}
            companyName={companyName}
            existingProductIds={getSelectedProductIds()}
            onAddProduct={handleAddProduct}
          />
        </div>

        <div className="flex-1 min-h-0">
          <ProposalCart
            items={items}
            onUpdateQuantity={handleUpdateQuantity}
            onUpdatePrice={handleUpdatePrice}
            onUpdateDiscount={handleUpdateDiscount}
            onUpdateName={handleUpdateName}
            onUpdateDescription={handleUpdateDescription}
            onRemoveItem={handleRemoveProduct}
            onClear={handleClear}
            tierName={tier?.name}
            tierColor={tier?.color}
            discountPercentage={discountPercentage}
          />
        </div>
      </div>
    </div>
  );
}

