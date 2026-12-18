import { useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, ChevronsUpDown, Package, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProduct } from "@/hooks/useProducts";
import { useProductPicker } from "@/hooks/useProductPicker";
import { useDebounce } from "@/hooks/useDebounce";
import type { Product } from "@/types/product";

interface ProductSelectorProps {
  value?: string | undefined;
  onSelect: (product: Product | null) => void;
  placeholder?: string | undefined;
  disabled?: boolean | undefined;
}

export function ProductSelector({
  value,
  onSelect,
  placeholder = "Selecionar produto...",
  disabled = false,
}: ProductSelectorProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim(), 250);
  // Pesquisa no servidor em todo o catálogo (também para lá do registo 1.000).
  const { products, total, isLoading } = useProductPicker({ status: "active", search: debouncedSearch, limit: 50, enabled: open });
  // O produto escolhido pode não estar nos resultados visíveis: lê-o pelo id.
  const { data: valueProduct } = useProduct(value);
  const selectedProduct = products.find((p) => p.id === value) ?? (valueProduct?.id === value ? valueProduct : undefined);

  const formatCurrency = (val: number, currency = "EUR") => {
    return new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency,
    }).format(val);
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={disabled}
        >
          {selectedProduct ? (
            <div className="flex items-center gap-2 truncate">
              <Package className="h-4 w-4 shrink-0" />
              <span className="truncate">{selectedProduct.name}</span>
              <Badge variant="secondary" className="ml-auto shrink-0">
                {formatCurrency(selectedProduct.base_price, selectedProduct.currency)}
              </Badge>
            </div>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Pesquisar por nome, SKU ou código de barras..." autoFocus value={search} onValueChange={setSearch} />
          <CommandList
            className="max-h-[300px] overflow-y-auto overscroll-contain"
            onWheel={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
          >
            {isLoading ? (
              <div className="p-4 text-center">
                <Loader2 className="h-4 w-4 animate-spin mx-auto" />
              </div>
            ) : (
              <>
                <CommandEmpty>Nenhum produto encontrado.</CommandEmpty>
                <CommandGroup>
                  {products.map((product) => (
                    <CommandItem
                      key={product.id}
                      value={`${product.name} ${product.sku || ""} ${product.category || ""} ${product.id}`}
                      onSelect={() => {
                        onSelect(product.id === value ? null : product);
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          value === product.id ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <div className="flex-1 flex items-center justify-between">
                        <div>
                          <p className="font-medium">{product.name}</p>
                          {product.category && (
                            <p className="text-xs text-muted-foreground">
                              {product.category}
                            </p>
                          )}
                        </div>
                        <Badge variant="outline">
                          {formatCurrency(product.base_price, product.currency)}
                        </Badge>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
                {total > products.length && (
                  <p className="px-3 py-2 text-xs text-muted-foreground">
                    A mostrar {products.length} de {total.toLocaleString("pt-PT")}. Escreva para refinar a pesquisa.
                  </p>
                )}
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
