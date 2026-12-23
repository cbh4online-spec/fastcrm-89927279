import React, { useState, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Trash2,
  GripVertical,
  Package,
  Save,
  Loader2,
  Check,
} from "lucide-react";
import { useProducts } from "@/hooks/useProducts";
import { useProposalItems, useUpdateProposalItems } from "@/hooks/useProposals";
import type { Product } from "@/types/product";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { proposalNetUnitPrice } from "@/lib/pricing/proposalPricing";

interface EditableItem {
  id?: string | undefined;
  product_id?: string | null | undefined;
  name: string;
  description?: string | null | undefined;
  quantity: number;
  unit_price: number;
  position: number;
  is_enabled?: boolean | undefined;
  cost_snapshot?: number | null | undefined;
  operational_cost_snapshot?: number | null | undefined;
}

interface ProposalItemsEditorProps {
  proposalId: string;
  onSaved?: (() => void) | undefined;
}

export function ProposalItemsEditor({ proposalId, onSaved }: ProposalItemsEditorProps) {
  const queryClient = useQueryClient();
  const { data: existingItems, isLoading: loadingItems, dataUpdatedAt } = useProposalItems(proposalId);
  const { data: products } = useProducts({ status: "active" });
  const updateItems = useUpdateProposalItems();

  const [items, setItems] = useState<EditableItem[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  // Usar timestamp da query para detectar se é dados frescos vs mesmos dados
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  // Drag-and-drop refs
  const dragItemRef = useRef<number | null>(null);
  const dragOverItemRef = useRef<number | null>(null);

  // Initialize items from existing data - baseado em timestamp da query
  useEffect(() => {
    // Skip if loading
    if (loadingItems) return;
    
    // Skip if we've already synced this exact data
    if (lastSyncedAt === dataUpdatedAt) return;
    
    // CRÍTICO: Se temos alterações locais não guardadas, não sobrescrever
    if (hasChanges) return;

    // If we have data (even empty array), initialize
    if (existingItems !== undefined) {
      const mappedItems = existingItems.map((item, idx) => ({
        id: item.id,
        product_id: item.product_id,
        name: item.name,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        position: item.position ?? idx,
        is_enabled: item.is_enabled ?? true,
        cost_snapshot: item.cost_snapshot ?? null,
        operational_cost_snapshot: item.operational_cost_snapshot ?? null,
      }));
      
      setItems(mappedItems);
      setLastSyncedAt(dataUpdatedAt);
    }
  }, [existingItems, loadingItems, dataUpdatedAt, lastSyncedAt, hasChanges]);

  const formatPrice = (price: number, currency = "EUR") => {
    return new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency,
    }).format(price);
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        name: "",
        quantity: 1,
        unit_price: 0,
        position: prev.length,
      },
    ]);
    setHasChanges(true);
  };

  const handleAddProduct = (product: Product) => {
    setItems((prev) => [
      ...prev,
      {
        product_id: product.id,
        name: product.name,
        description: product.short_description,
        quantity: 1,
        unit_price: proposalNetUnitPrice(product),
        position: prev.length,
        cost_snapshot: product.direct_cost ?? null,
        operational_cost_snapshot: product.operational_cost ?? null,
      },
    ]);
    setHasChanges(true);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index).map((item, idx) => ({
      ...item,
      position: idx,
    })));
    setHasChanges(true);
  };

  // Drag-and-drop handlers
  const handleDragStart = (index: number) => {
    dragItemRef.current = index;
    setDraggedIndex(index);
  };

  const handleDragEnter = (index: number) => {
    dragOverItemRef.current = index;
  };

  const handleDragEnd = () => {
    if (
      dragItemRef.current !== null &&
      dragOverItemRef.current !== null &&
      dragItemRef.current !== dragOverItemRef.current
    ) {
      handleReorderItems(dragItemRef.current, dragOverItemRef.current);
    }
    dragItemRef.current = null;
    dragOverItemRef.current = null;
    setDraggedIndex(null);
  };

  const handleReorderItems = (fromIndex: number, toIndex: number) => {
    setItems((prev) => {
      const newItems = [...prev];
      const [removed] = newItems.splice(fromIndex, 1);
      newItems.splice(toIndex, 0, removed!);
      return newItems.map((item, idx) => ({ ...item, position: idx }));
    });
    setHasChanges(true);
  };

  const handleUpdateItem = (index: number, field: keyof EditableItem, value: string | number) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        
        // Validação específica por campo
        if (field === "quantity") {
          const qty = typeof value === "number" ? value : parseInt(String(value), 10);
          return { ...item, quantity: isNaN(qty) || qty < 1 ? 1 : qty };
        }
        if (field === "unit_price") {
          const price = typeof value === "number" ? value : parseFloat(String(value));
          return { ...item, unit_price: isNaN(price) ? 0 : price };
        }
        
        return { ...item, [field]: value };
      })
    );
    setHasChanges(true);
  };

  const handleSave = async () => {
    try {
      await updateItems.mutateAsync({
        proposalId,
        items: items.filter((item) => item.name.trim() !== ""),
      });
      setHasChanges(false);
      
      // Forçar refetch imediato para sincronizar cache
      await queryClient.refetchQueries({ 
        queryKey: ["proposal-items", proposalId] 
      });
      
      // Resetar lastSyncedAt para permitir sync com dados frescos após save
      setLastSyncedAt(null);
      
      toast.success("Itens guardados com sucesso!");
      onSaved?.();
    } catch (error) {
      toast.error("Erro ao guardar itens");
    }
  };

  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  };

  if (loadingItems) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Add Product Quick Select */}
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <Package className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Adicionar Produto</span>
          <Select
            value=""
            onValueChange={(productId) => {
              const product = products?.find((p) => p.id === productId);
              if (product) handleAddProduct(product);
            }}
          >
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="Selecionar produto do catálogo..." />
            </SelectTrigger>
            <SelectContent>
              {products?.map((product) => (
                <SelectItem key={product.id} value={product.id}>
                  <div className="flex items-center justify-between w-full gap-4">
                    <span>{product.name}</span>
                    <span className="text-muted-foreground text-sm">
                      {formatPrice(product.base_price ?? 0)}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={handleAddItem}>
            <Plus className="h-4 w-4 mr-1" />
            Item Manual
          </Button>
        </div>
      </Card>

      {/* Items List */}
      <ScrollArea className="flex-1 min-h-[200px] max-h-[500px]">
        <div className="space-y-2 pr-4">
          {items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">Nenhum item na proposta</p>
              <p className="text-sm">Adicione produtos ou itens manuais acima</p>
            </div>
          ) : (
            items.map((item, index) => (
              <Card 
                key={item.id || index} 
                className={cn(
                  "p-4 transition-all duration-200",
                  draggedIndex === index && "opacity-50 scale-95"
                )}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragEnter={() => handleDragEnter(index)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => e.preventDefault()}
              >
                <div className="flex items-start gap-3">
                  <div 
                    className="flex items-center text-muted-foreground cursor-grab active:cursor-grabbing pt-2 hover:text-primary transition-colors"
                    title="Arraste para reordenar"
                  >
                    <GripVertical className="h-4 w-4" />
                  </div>

                  <div className="flex-1 space-y-3">
                    {/* First row: Name, Qty, Price, Total, Delete */}
                    <div className="grid grid-cols-12 gap-3">
                      {/* Name */}
                      <div className="col-span-5 space-y-1">
                        <label className="text-xs text-muted-foreground">Nome</label>
                        <Input
                          value={item.name}
                          onChange={(e) => handleUpdateItem(index, "name", e.target.value)}
                          placeholder="Nome do item"
                          className="h-8"
                        />
                      </div>

                      {/* Quantity */}
                      <div className="col-span-2 space-y-1">
                        <label className="text-xs text-muted-foreground">Qtd.</label>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleUpdateItem(index, "quantity", parseInt(e.target.value) || 1)}
                          className="h-8"
                        />
                      </div>

                      {/* Unit Price */}
                      <div className="col-span-2 space-y-1">
                        <label className="text-xs text-muted-foreground">Preço s/ IVA</label>
                        <Input
                          type="number"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) => handleUpdateItem(index, "unit_price", parseFloat(e.target.value) || 0)}
                          className="h-8"
                        />
                      </div>

                      {/* Total */}
                      <div className="col-span-2 space-y-1">
                        <label className="text-xs text-muted-foreground">Total</label>
                        <div className="h-8 flex items-center font-semibold text-sm text-primary">
                          {formatPrice(item.quantity * item.unit_price)}
                        </div>
                      </div>

                      {/* Delete */}
                      <div className="col-span-1 flex items-end justify-end pb-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleRemoveItem(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    {/* Second row: Description */}
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">Descrição (opcional)</label>
                      <Input
                        value={item.description || ""}
                        onChange={(e) => handleUpdateItem(index, "description", e.target.value)}
                        placeholder="Descrição adicional do item..."
                        className="h-8"
                      />
                    </div>
                    
                    {/* Product badge */}
                    {item.product_id && (
                      <span className="inline-flex items-center text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full">
                        <Package className="h-3 w-3 mr-1" />
                        Produto do catálogo
                      </span>
                    )}
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </ScrollArea>

      {/* Footer with Total and Save */}
      <Separator />
      <div className="flex items-center justify-between pt-2">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">Total da Proposta</p>
          <p className="text-2xl font-bold text-primary">{formatPrice(calculateTotal())}</p>
          <p className="text-xs text-muted-foreground">{items.length} item(ns)</p>
          {hasChanges && (
            <p className="text-xs text-amber-600">(total será atualizado após guardar)</p>
          )}
        </div>

        <div className="flex items-center gap-3">
          {hasChanges && (
            <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-full">
              Alterações por guardar
            </span>
          )}
          <Button
            onClick={handleSave}
            disabled={!hasChanges || updateItems.isPending}
            className={cn(
              "min-w-[140px]",
              hasChanges ? "bg-green-600 hover:bg-green-700" : "bg-muted text-muted-foreground"
            )}
          >
            {updateItems.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : hasChanges ? (
              <Save className="h-4 w-4 mr-2" />
            ) : (
              <Check className="h-4 w-4 mr-2" />
            )}
            {hasChanges ? "Guardar Itens" : "Guardado"}
          </Button>
        </div>
      </div>
    </div>
  );
}
