import { useMemo, useState } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { Package, Star, ArrowUp, ArrowDown, Loader2, Pencil, ImageIcon, Layers, PackageCheck, MessageSquareText, Store, EyeOff, Sparkles } from "lucide-react";
import type { ProductStoreData } from "./useStoreAdminProducts";

interface CatalogProductsTableProps {
  products: ProductStoreData[];
  isLoading: boolean;
  onTogglePublish: (id: string, current: boolean) => void;
  onToggleFeatured: (id: string, current: boolean) => void;
  onTogglePriceOnRequest: (id: string, current: boolean) => void;
  onMoveOrder: (id: string, currentOrder: number | null, direction: "up" | "down") => void;
  onEdit: (productId: string) => void;
  onBulkPublish?: ((ids: string[], published: boolean) => void) | undefined;
  bulkPending?: boolean | undefined;
  onBulkEnrich?: ((targets: { id: string; name: string; sku?: string | null | undefined }[]) => void) | undefined;
}

function ProductIndicators({ product }: { product: ProductStoreData }) {
  const imgCount = product.images?.length || 0;
  const varCount = product.variants_count || 0;
  const stock = product.stock_status;

  const stockConfig: Record<string, { color: string; label: string }> = {
    available: { color: "text-green-600", label: "Em stock" },
    limited: { color: "text-amber-500", label: "Stock limitado" },
    out_of_stock: { color: "text-destructive", label: "Sem stock" },
    backorder: { color: "text-blue-500", label: "Encomenda" },
  };
  const sc = stock ? stockConfig[stock] : null;

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex items-center gap-2 mt-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <span className={`inline-flex items-center gap-0.5 ${imgCount > 0 ? "text-green-600" : "text-muted-foreground/40"}`}>
              <ImageIcon className="h-3.5 w-3.5" />
              {imgCount > 0 && <span className="text-[10px]">{imgCount}</span>}
            </span>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">{imgCount > 0 ? `${imgCount} imagen${imgCount > 1 ? "s" : ""}` : "Sem imagens"}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <span className={`inline-flex items-center gap-0.5 ${varCount > 0 ? "text-blue-500" : "text-muted-foreground/40"}`}>
              <Layers className="h-3.5 w-3.5" />
              {varCount > 0 && <span className="text-[10px]">{varCount}</span>}
            </span>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">{varCount > 0 ? `${varCount} variante${varCount > 1 ? "s" : ""}` : "Sem variantes"}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <span className={`inline-flex items-center ${sc ? sc.color : "text-muted-foreground/40"}`}>
              <PackageCheck className="h-3.5 w-3.5" />
            </span>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">{sc ? sc.label : "Stock não configurado"}</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}

export function CatalogProductsTable({ products, isLoading, onTogglePublish, onToggleFeatured, onTogglePriceOnRequest, onMoveOrder, onEdit, onBulkPublish, bulkPending, onBulkEnrich }: CatalogProductsTableProps) {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const selectedIds = useMemo(() => products.filter((p) => selected[p.id]).map((p) => p.id), [products, selected]);
  const allSelected = products.length > 0 && selectedIds.length === products.length;

  const toggleAll = () => {
    if (allSelected) { setSelected({}); return; }
    const next: Record<string, boolean> = {};
    products.forEach((p) => { next[p.id] = true; });
    setSelected(next);
  };

  const toggleOne = (id: string) => setSelected((prev) => ({ ...prev, [id]: !prev[id] }));

  const runBulk = (published: boolean) => {
    if (!onBulkPublish || selectedIds.length === 0) return;
    onBulkPublish(selectedIds, published);
    setSelected({});
  };

  return (
    <div className="space-y-3">
      {onBulkPublish && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2">
          <span className="text-sm text-muted-foreground">
            {selectedIds.length > 0 ? `${selectedIds.length} selecionado${selectedIds.length > 1 ? "s" : ""}` : "Selecione produtos para publicar em massa"}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <Button size="sm" className="gap-2" disabled={selectedIds.length === 0 || bulkPending} onClick={() => runBulk(true)}>
              {bulkPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Store className="h-3.5 w-3.5" />} Publicar na loja
            </Button>
            <Button size="sm" variant="outline" className="gap-2" disabled={selectedIds.length === 0 || bulkPending} onClick={() => runBulk(false)}>
              <EyeOff className="h-3.5 w-3.5" /> Despublicar
            </Button>
            {onBulkEnrich && (
              <Button
                size="sm"
                variant="outline"
                className="gap-2"
                disabled={selectedIds.length === 0 || bulkPending}
                onClick={() =>
                  onBulkEnrich(
                    products
                      .filter((p) => selected[p.id])
                      .map((p) => ({ id: p.id, name: p.name || "Produto sem nome", sku: p.sku })),
                  )
                }
              >
                <Sparkles className="h-3.5 w-3.5" /> Enriquecer com IA
              </Button>
            )}
            <Button size="sm" variant="ghost" disabled={products.length === 0 || bulkPending} onClick={toggleAll}>
              {allSelected ? "Limpar seleção" : "Selecionar todos os visíveis"}
            </Button>
          </div>
        </div>
      )}
      <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Selecionar todos os produtos visíveis" disabled={products.length === 0} />
            </TableHead>
            <TableHead className="w-14" />
            <TableHead>Produto</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead className="text-right">Preço</TableHead>
            <TableHead className="text-center">Publicado</TableHead>
            <TableHead className="text-center">Destaque</TableHead>
            <TableHead className="text-center">Preço sob consulta</TableHead>
            <TableHead className="text-center">Ordem</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow><TableCell colSpan={10} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
          ) : products.length === 0 ? (
            <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">Sem produtos ativos</TableCell></TableRow>
          ) : (
            products.map((product) => {
              const imgIdx = product.primary_image_index ?? 0;
              const img = product.images?.[imgIdx] || product.images?.[0];
              return (
                <TableRow key={product.id} data-state={selected[product.id] ? "selected" : undefined}>
                  <TableCell>
                    <Checkbox checked={!!selected[product.id]} onCheckedChange={() => toggleOne(product.id)} aria-label={`Selecionar ${product.name}`} />
                  </TableCell>
                  <TableCell>
                    <div className="h-10 w-10 rounded-lg bg-muted overflow-hidden">
                      {img ? <img src={img} alt="" className="h-full w-full object-cover" /> : (
                        <div className="h-full w-full flex items-center justify-center"><Package className="h-4 w-4 text-muted-foreground/30" /></div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="flex items-center gap-1.5">
                        {product.brand_logo_url && <img src={product.brand_logo_url} alt="" className="h-4 object-contain shrink-0" />}
                        <button onClick={() => onEdit(product.id)} className="font-medium text-sm hover:underline text-left cursor-pointer">{product.name}</button>
                      </div>
                      {product.sku && <p className="text-xs text-muted-foreground">{product.sku}</p>}
                      <ProductIndicators product={product} />
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{product.category || "—"}</TableCell>
                  <TableCell className="text-right font-medium text-sm">€{product.base_price.toFixed(2)}</TableCell>
                  <TableCell className="text-center">
                    <Switch checked={product.store_published} onCheckedChange={() => onTogglePublish(product.id, product.store_published)} />
                  </TableCell>
                  <TableCell className="text-center">
                    <Button variant={product.store_featured ? "default" : "ghost"} size="icon" className="h-8 w-8" onClick={() => onToggleFeatured(product.id, product.store_featured)} disabled={!product.store_published}>
                      <Star className={`h-4 w-4 ${product.store_featured ? "fill-current" : ""}`} />
                    </Button>
                  </TableCell>
                  <TableCell className="text-center">
                    <TooltipProvider delayDuration={200}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div>
                            <Switch checked={product.price_on_request} onCheckedChange={() => onTogglePriceOnRequest(product.id, product.price_on_request)} />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>{product.price_on_request ? "Preço oculto — clientes pedem cotação" : "Preço visível na loja"}</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onMoveOrder(product.id, product.store_sort_order, "up")}><ArrowUp className="h-3 w-3" /></Button>
                      <span className="text-xs text-muted-foreground w-6 text-center">{product.store_sort_order ?? "—"}</span>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onMoveOrder(product.id, product.store_sort_order, "down")}><ArrowDown className="h-3 w-3" /></Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onEdit(product.id)} title="Editar produto"><Pencil className="h-3.5 w-3.5" /></Button>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
      </div>
    </div>
  );
}
