import { useState, useMemo } from "react";
import { Search, Package, Check, ChevronRight, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useProducts } from "@/hooks/useProducts";
import { useProductCategoriesList } from "@/hooks/useProductCategories";
import { useDebounce } from "@/hooks/useDebounce";
import { categoryLevel, categoryScope, filterInvoiceProducts } from "@/lib/invoices/productPicker";
import type { Product } from "@/types/product";

const MAX_VISIBLE = 100;

interface InvoiceProductSelectorProps {
  selectedProductIds: string[];
  onAddProduct: (product: Product) => void;
  onRemoveProduct: (productId: string) => void;
}

export function InvoiceProductSelector({
  selectedProductIds,
  onAddProduct,
  onRemoveProduct,
}: InvoiceProductSelectorProps) {
  const [search, setSearch] = useState("");
  /** Categoria aberta (id em product_categories); null = todas. */
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search.trim(), 250);
  const isSearching = search.trim().length > 0;

  const { data: products, isLoading, isFetching } = useProducts({
    status: "active",
    search: debouncedSearch || undefined,
  });
  const { data: categories } = useProductCategoriesList();

  // Filtra também no browser: enquanto a nova pesquisa carrega, a lista anterior
  // (placeholderData) não pode aparecer como se fosse o resultado; e o código exato vem primeiro.
  const { path, children } = useMemo(() => categoryLevel(categories, categoryId), [categories, categoryId]);
  const scope = useMemo(() => categoryScope(categories, categoryId), [categories, categoryId]);
  const currentCategory = path[path.length - 1] ?? null;

  const filteredProducts = useMemo(
    () => filterInvoiceProducts(products, { search, category: scope }),
    [products, search, scope],
  );
  // O catálogo pode ter milhares de produtos: mostra os primeiros e pede para refinar.
  const visibleProducts = useMemo(() => filteredProducts.slice(0, MAX_VISIBLE), [filteredProducts]);
  const hasFilters = isSearching || !!categoryId;
  const clearFilters = () => {
    setSearch("");
    setCategoryId(null);
  };
  const waitingForSearch = isSearching && (search.trim() !== debouncedSearch || isFetching);

  const handleProductClick = (product: Product) => {
    if (selectedProductIds.includes(product.id)) {
      onRemoveProduct(product.id);
    } else {
      onAddProduct(product);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency: "EUR",
    }).format(price);
  };

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Pesquisar produtos..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Categoria escolhida (caminho) e limpar filtros */}
      {hasFilters && (
        <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground" data-testid="invoice-category-path">
          <button type="button" className="hover:text-foreground hover:underline" onClick={() => setCategoryId(null)}>
            Todas as categorias
          </button>
          {path.map((c, i) => (
            <span key={c.id} className="flex items-center gap-1">
              <ChevronRight className="h-3 w-3" />
              {i === path.length - 1 ? (
                <span className="font-medium text-foreground">{c.name}</span>
              ) : (
                <button type="button" className="hover:text-foreground hover:underline" onClick={() => setCategoryId(c.id)}>
                  {c.name}
                </button>
              )}
            </span>
          ))}
          <Button variant="ghost" size="sm" className="ml-auto h-6 px-2 text-xs" onClick={clearFilters}>
            <X className="mr-1 h-3 w-3" />
            Limpar filtros
          </Button>
        </div>
      )}

      {/* Só o nível atual: categorias de topo ou subcategorias da aberta; escondido durante a pesquisa */}
      {!isSearching && children.length > 0 && (
        <div className="flex max-h-[4.25rem] flex-wrap gap-1.5 overflow-y-auto" data-testid="invoice-category-chips">
          {children.map((cat) => (
            <Button
              key={cat.id}
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setCategoryId(cat.id)}
            >
              {cat.name}
            </Button>
          ))}
        </div>
      )}

      {/* Products Grid */}
      <ScrollArea className="h-[200px]">
        {isLoading || (waitingForSearch && filteredProducts.length === 0) ? (
          <div className="grid grid-cols-2 gap-2">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[150px] text-center">
            <Package className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">Sem produtos encontrados</p>
            {currentCategory && isSearching && (
              <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => setCategoryId(null)}>
                Pesquisar em todas as categorias
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {visibleProducts.map((product) => {
              const isSelected = selectedProductIds.includes(product.id);
              return (
                <Card
                  key={product.id}
                  className={`p-2 cursor-pointer transition-all hover:shadow-md ${
                    isSelected
                      ? "ring-2 ring-primary bg-primary/5"
                      : "hover:bg-muted/50"
                  }`}
                  onClick={() => handleProductClick(product)}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">{product.name}</p>
                      {product.sku && product.sku !== product.name && (
                        <p className="text-[11px] text-muted-foreground truncate">{product.sku}</p>
                      )}
                      <p className="text-xs text-primary font-semibold">
                        {formatPrice(product.base_price || 0)}
                        <span className="ml-1 font-normal text-muted-foreground">
                          {product.tax_included ? "c/IVA" : "s/IVA"}
                        </span>
                      </p>
                    </div>
                    {isSelected && (
                      <Badge variant="default" className="h-5 w-5 p-0 flex items-center justify-center shrink-0">
                        <Check className="h-3 w-3" />
                      </Badge>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </ScrollArea>

      {filteredProducts.length > visibleProducts.length && (
        <p className="text-center text-xs text-muted-foreground" data-testid="invoice-products-more">
          A mostrar {visibleProducts.length} de {filteredProducts.length.toLocaleString("pt-PT")}. Pesquise por nome, SKU ou código de barras para encontrar os restantes.
        </p>
      )}

      {/* Selection Count */}
      <div className="text-xs text-muted-foreground text-center pt-2 border-t">
        {selectedProductIds.length} produto(s) selecionado(s)
      </div>
    </div>
  );
}
