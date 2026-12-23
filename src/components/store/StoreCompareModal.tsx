import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useStoreCompare } from "@/contexts/StoreCompareContext";
import { Star, Check, X, Package, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreCart } from "@/contexts/StoreCartContext";
import { Link, useNavigate } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getStorefrontItemPath } from "@/utils/getStorefrontItemPath";
import { availabilitySummary, storeAvailabilityDisplay } from "@/lib/store/storeAvailability";
import { useStoreAvailabilityDefault } from "@/hooks/useStoreAvailability";
import { useStoreVariantProductIds } from "@/hooks/useProductVariants";
import { productHasStoreOptions } from "@/lib/store/productOptions";
import { usePublicCategoryVisibility } from "@/hooks/useStoreProducts";
import { publicCategoryLabel } from "@/lib/store/categoryTree";
import { STORE_ADD_TO_CART_LABEL } from "@/lib/store/storeCartLabels";

interface StoreCompareModalProps {
  workspaceSlug: string;
  tierPricing?: any;
  reviewStats?: Map<string, { sum: number; count: number }> | undefined;
}

export function StoreCompareModal({ workspaceSlug, tierPricing, reviewStats }: StoreCompareModalProps) {
  const { items, removeItem, isOpen, setIsOpen } = useStoreCompare();
  const categoryVisibility = usePublicCategoryVisibility((items[0] as any)?.workspace_id);
  const { addItem: addToCart } = useStoreCart();
  const navigate = useNavigate();
  // A comparação é sempre dentro da mesma loja (workspace)
  const storeDefault = useStoreAvailabilityDefault(items[0]?.workspace_id);
  const variantProductIds = useStoreVariantProductIds(items[0]?.workspace_id);

  // Fetch spec attributes for all compared products
  const productIds = items.map(p => p.id);
  const { data: specAttrs } = useQuery({
    queryKey: ["compare-specs", productIds],
    queryFn: async () => {
      if (productIds.length === 0) return [];
      const { data } = await supabase
        .from("product_spec_attributes" as any)
        .select("product_id, spec_key, spec_value, unit, spec_group")
        .in("product_id", productIds)
        .order("spec_group")
        .order("display_order");
      return (data || []) as any[];
    },
    enabled: isOpen && productIds.length >= 2,
  });

  if (items.length < 2) return null;

  // Build comparison rows from legacy specs JSON
  const allSpecKeys = new Set<string>();
  items.forEach((p) => {
    if (p.specifications) {
      Object.keys(p.specifications).forEach((k) => allSpecKeys.add(k));
    }
  });

  // Build rows from product_spec_attributes
  const specAttrKeys = new Set<string>();
  const specAttrGroups = new Map<string, Set<string>>();
  (specAttrs || []).forEach((s: any) => {
    specAttrKeys.add(s.spec_key);
    if (!specAttrGroups.has(s.spec_group || "Geral")) {
      specAttrGroups.set(s.spec_group || "Geral", new Set());
    }
    specAttrGroups.get(s.spec_group || "Geral")!.add(s.spec_key);
  });

  // Merge: base rows + legacy specs + structured specs
  const comparisonRows: { label: string; values: (string | null)[]; group?: string | undefined }[] = [
    {
      label: "Preço",
      values: items.map((p) => `${formatStorePrice(p.base_price)}`),
    },
    {
      label: "Categoria",
      values: items.map((p) => publicCategoryLabel(p as any, categoryVisibility) || "—"),
    },
    {
      label: "Tipo",
      values: items.map((p) => p.billing_type === "recurring" ? "Subscrição" : "Compra única"),
    },
    {
      label: "Disponibilidade",
      values: items.map((p) => {
        const d = storeAvailabilityDisplay(p, storeDefault);
        // Estado + prazo do produto ou da loja (ou «prazo a confirmar»); nunca um prazo calculado
        return availabilitySummary(d);
      }
      ),
    },
  ];

  // Add legacy spec rows (from JSON field)
  Array.from(allSpecKeys).forEach((key) => {
    if (!specAttrKeys.has(key)) {
      comparisonRows.push({
        label: key,
        values: items.map((p) => p.specifications?.[key] || "—"),
      });
    }
  });

  // Add structured spec rows grouped
  const sortedGroups = Array.from(specAttrGroups.keys()).sort();
  sortedGroups.forEach((group) => {
    const keys = Array.from(specAttrGroups.get(group)!);
    keys.forEach((key) => {
      comparisonRows.push({
        label: key,
        group,
        values: items.map((p) => {
          const attr = (specAttrs || []).find(
            (s: any) => s.product_id === p.id && s.spec_key === key
          );
          if (!attr) return "—";
          return attr.unit ? `${attr.spec_value} ${attr.unit}` : attr.spec_value;
        }),
      });
    });
  });

  // Review data
  const reviewRow = {
    label: "Avaliação",
    values: items.map((p) => {
      const data = reviewStats?.get(p.id);
      if (!data || data.count === 0) return "Sem avaliações";
      const avg = data.sum / data.count;
      return `${avg.toFixed(1)}★ (${data.count})`;
    }),
  };

  // Track current group for section headers
  let currentGroup = "";

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Comparar Produtos</DialogTitle>
        </DialogHeader>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            {/* Product headers */}
            <thead>
              <tr>
                <th className="w-[140px] p-3 text-left text-sm font-medium text-muted-foreground align-top" />
                {items.map((product) => {
                  const imageUrl = product.images?.[product.primary_image_index ?? 0] || product.images?.[0];
                  const productHref = getStorefrontItemPath(workspaceSlug, product as any);
                  return (
                    <th
                      key={product.id}
                      className="p-3 text-center align-top min-w-[200px]"
                    >
                      <div className="space-y-3">
                        <Link to={productHref} onClick={() => setIsOpen(false)}>
                          <div className="mx-auto w-32 h-32 rounded-xl overflow-hidden bg-muted">
                            {imageUrl ? (
                              <img src={imageUrl} alt={product.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Package className="h-10 w-10 text-muted-foreground/30" />
                              </div>
                            )}
                          </div>
                        </Link>
                        <Link
                          to={productHref}
                          onClick={() => setIsOpen(false)}
                          className="block font-semibold text-sm hover:text-primary transition-colors"
                        >
                          {product.name}
                        </Link>
                        <p className="text-lg font-bold text-primary">
                          {formatStorePrice(product.base_price)}
                        </p>
                        <div className="flex gap-2 justify-center">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs"
                            onClick={() => {
                              // Material/Tecido/Tamanho escolhem-se na ficha do produto
                              if (productHasStoreOptions(product) || variantProductIds.has(product.id)) {
                                setIsOpen(false);
                                navigate(productHref);
                                return;
                              }
                              addToCart({
                                productId: product.id,
                                name: product.name,
                                price: product.base_price,
                                currency: product.currency,
                                image: imageUrl,
                                sku: product.sku || undefined,
                              });
                            }}
                            disabled={!storeAvailabilityDisplay(product, storeDefault).purchasable}
                          >
                            <ShoppingBag className="h-3.5 w-3.5 mr-1" />
                            {STORE_ADD_TO_CART_LABEL}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-xs text-muted-foreground"
                            onClick={() => removeItem(product.id)}
                          >
                            <X className="h-3.5 w-3.5 mr-1" />
                            Remover
                          </Button>
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            {/* Comparison rows */}
            <tbody>
              {/* Review row */}
              <tr className="border-t">
                <td className="p-3 text-sm font-medium text-muted-foreground">
                  {reviewRow.label}
                </td>
                {reviewRow.values.map((val, i) => (
                  <td key={i} className="p-3 text-center text-sm">
                    {val}
                  </td>
                ))}
              </tr>

              {comparisonRows.map((row, rowIndex) => {
                // Show group header
                let groupHeader = null;
                if (row.group && row.group !== currentGroup) {
                  currentGroup = row.group;
                  groupHeader = (
                    <tr key={`group-${row.group}`} className="border-t">
                      <td
                        colSpan={items.length + 1}
                        className="px-3 py-2 text-xs font-semibold text-primary uppercase tracking-wider bg-primary/5"
                      >
                        {row.group}
                      </td>
                    </tr>
                  );
                }

                // Highlight best price
                const isPriceRow = row.label === "Preço";
                let bestIndex = -1;
                if (isPriceRow) {
                  const prices = items.map((p) => p.base_price);
                  bestIndex = prices.indexOf(Math.min(...prices));
                }

                // Highlight differences
                const allSame = row.values.every(v => v === row.values[0]);

                return (
                  <>
                    {groupHeader}
                    <tr
                      key={row.label + rowIndex}
                      className={cn("border-t", rowIndex % 2 === 0 ? "bg-muted/30" : "")}
                    >
                      <td className="p-3 text-sm font-medium text-muted-foreground">
                        {row.label}
                      </td>
                      {row.values.map((val, i) => (
                        <td
                          key={i}
                          className={cn(
                            "p-3 text-center text-sm",
                            isPriceRow && i === bestIndex && "font-bold text-primary",
                            !allSame && !isPriceRow && "font-medium"
                          )}
                        >
                          {val}
                          {isPriceRow && i === bestIndex && items.length > 1 && (
                            <Badge variant="outline" className="ml-2 text-[10px] text-primary border-primary/30">
                              Melhor preço
                            </Badge>
                          )}
                        </td>
                      ))}
                    </tr>
                  </>
                );
              })}

              {/* Benefits row */}
              <tr className="border-t">
                <td className="p-3 text-sm font-medium text-muted-foreground align-top">
                  Benefícios
                </td>
                {items.map((product) => (
                  <td key={product.id} className="p-3 align-top">
                    {product.benefits && product.benefits.length > 0 ? (
                      <ul className="space-y-1">
                        {product.benefits.map((b, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                            <Check className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                            {b}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
