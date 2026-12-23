import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save, Wrench } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ASSEMBLY_ON_REQUEST_LABEL,
  parseAssemblyPrice,
  productAssemblyPrice,
  withStoreAssemblyPrice,
} from "@/lib/store/storeAssembly";

interface Props {
  productId: string;
}

/**
 * Preço da montagem deste produto na loja online (products.metadata.store_assembly.price, c/ IVA).
 * Vazio = usa o preço da categoria definido no método de montagem da loja; sem nenhum,
 * o checkout mostra «Montagem sob orçamento». Só tem efeito se a loja tiver um método de montagem ativo.
 */
export function ProductStoreAssemblyEditor({ productId }: Props) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["product-store-assembly", productId],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("metadata").eq("id", productId).maybeSingle();
      if (error) throw error;
      return data as { metadata: unknown } | null;
    },
  });
  const [value, setValue] = useState("");
  useEffect(() => {
    if (!data) return;
    const p = productAssemblyPrice(data.metadata);
    setValue(p === null ? "" : String(p));
  }, [data]);

  const invalid = value.trim() !== "" && parseAssemblyPrice(value) === null;

  const save = useMutation({
    mutationFn: async () => {
      // Ler o metadata atual imediatamente antes de gravar para não apagar outras chaves
      const { data: current, error } = await supabase.from("products").select("metadata").eq("id", productId).maybeSingle();
      if (error) throw error;
      const next = withStoreAssemblyPrice(current?.metadata ?? null, value.trim() === "" ? null : parseAssemblyPrice(value));
      const { error: upErr } = await supabase.from("products").update({ metadata: next as any }).eq("id", productId);
      if (upErr) throw upErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-store-assembly", productId] });
      qc.invalidateQueries({ queryKey: ["product-store-availability", productId] });
      qc.invalidateQueries({ queryKey: ["product-store-options", productId] });
      qc.invalidateQueries({ queryKey: ["product", productId] });
      toast.success("Preço da montagem guardado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card data-testid="product-store-assembly-editor">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Wrench className="h-4 w-4" aria-hidden="true" />
          Montagem na loja online
        </CardTitle>
        <CardDescription>
          Serviço opcional que o cliente escolhe no checkout. Vazio = preço da categoria (Envios → método de montagem);
          sem nenhum preço aparece «{ASSEMBLY_ON_REQUEST_LABEL}».
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            <div className="space-y-1">
              <Label htmlFor={`assembly-price-${productId}`}>Preço da montagem (€, c/ IVA, por unidade)</Label>
              <Input
                id={`assembly-price-${productId}`}
                type="number"
                step="0.01"
                min="0"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Usar o preço da categoria"
                aria-invalid={invalid}
              />
              {invalid && <p className="text-xs text-destructive">Indique um valor maior que 0 ou deixe vazio.</p>}
            </div>
            <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending || invalid} className="gap-1">
              {save.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
              Guardar
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
