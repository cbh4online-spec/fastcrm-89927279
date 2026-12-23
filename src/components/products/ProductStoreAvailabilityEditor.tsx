import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, PackageCheck, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStoreAvailabilityDefault } from "@/hooks/useStoreAvailability";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  isLeadTimeMode,
  availabilitySummary,
  MAX_LEAD_TIME_LENGTH,
  parseStoreAvailability,
  physicalAvailable,
  storeAvailabilityDisplay,
  withStoreAvailability,
  type StoreAvailabilityMode,
} from "@/lib/store/storeAvailability";

interface Props {
  productId: string;
}

type Choice = "auto" | StoreAvailabilityMode;

const CHOICES: Array<{ value: Choice; label: string; hint: string }> = [
  {
    value: "auto",
    label: "Predefinição da loja",
    hint: "Segue a predefinição definida em Loja → Ficha de produto. Sem predefinição, usa o estado de stock do produto.",
  },
  {
    value: "in_stock",
    label: "Em stock",
    hint: "Pode ser comprado enquanto houver quantidade disponível. Com quantidade zero aparece como esgotado.",
  },
  {
    value: "quick_delivery",
    label: "Entrega rápida/imediata",
    hint: "Pronto a enviar, com prazo próprio (diferente de «Por encomenda»). Com controlo de stock só vende com quantidade disponível.",
  },
  {
    value: "made_to_order",
    label: "Por encomenda",
    hint: "Pode ser comprado mesmo com stock zero. A encomenda fica marcada como «Por encomenda» e não mexe no stock.",
  },
  {
    value: "unavailable",
    label: "Indisponível",
    hint: "Aparece na loja, mas não pode ser adicionado ao carrinho.",
  },
];

/**
 * Disponibilidade do produto na loja online, independente da quantidade física em stock.
 * Guardada em products.metadata.store_availability (sem migração). Não altera stock_quantity.
 */
export function ProductStoreAvailabilityEditor({ productId }: Props) {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["product-store-availability", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("metadata, track_stock, stock_quantity, stock_reserved, stock_status, workspace_id")
        .eq("id", productId)
        .maybeSingle();
      if (error) throw error;
      return data as {
        metadata: unknown;
        track_stock: boolean | null;
        stock_quantity: number | null;
        stock_reserved: number | null;
        stock_status: string | null;
        workspace_id: string;
      } | null;
    },
  });

  const [choice, setChoice] = useState<Choice>("auto");
  const [leadTime, setLeadTime] = useState("");
  // Predefinição da loja do workspace deste produto (só leitura; altera-se nas definições da loja)
  const storeDefault = useStoreAvailabilityDefault(data?.workspace_id);

  useEffect(() => {
    if (!data) return;
    const meta = data.metadata && typeof data.metadata === "object" ? (data.metadata as Record<string, unknown>) : null;
    const setting = parseStoreAvailability(meta?.["store_availability"]);
    setChoice(setting?.mode ?? "auto");
    setLeadTime(setting?.leadTime ?? "");
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      // Ler o metadata atual imediatamente antes de gravar para não apagar outras chaves
      const { data: current, error } = await supabase
        .from("products")
        .select("metadata")
        .eq("id", productId)
        .maybeSingle();
      if (error) throw error;
      const nextMetadata = withStoreAvailability(
        current?.metadata ?? null,
        choice === "auto" ? null : { mode: choice, leadTime: isLeadTimeMode(choice) ? leadTime : null },
      );
      const { error: upErr } = await supabase
        .from("products")
        .update({ metadata: nextMetadata as any })
        .eq("id", productId);
      if (upErr) throw upErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-store-availability", productId] });
      qc.invalidateQueries({ queryKey: ["product-store-options", productId] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["product", productId] });
      qc.invalidateQueries({ queryKey: ["store-product"] });
      toast.success("Disponibilidade na loja guardada");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const available = data ? physicalAvailable(data) : null;
  const selected = CHOICES.find((c) => c.value === choice) ?? CHOICES[0];
  const inStockWithoutUnits = choice === "in_stock" && (available ?? 0) <= 0;
  // Pré-visualização do que a loja mostra com a escolha atual (prazo do produto ou da loja)
  const preview = data
    ? storeAvailabilityDisplay(
        {
          ...data,
          metadata: withStoreAvailability(null, choice === "auto" ? null : { mode: choice, leadTime }),
        } as any,
        storeDefault,
      )
    : null;

  return (
    <Card data-testid="product-store-availability-editor">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <PackageCheck className="h-4 w-4" aria-hidden="true" />
          Disponibilidade na loja online
        </CardTitle>
        <CardDescription>
          Define se o produto pode ser comprado. Não altera a quantidade física em stock.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label="A carregar" />
        ) : (
          <>
            <div className="space-y-1.5">
              <Label htmlFor={`availability-${productId}`}>Disponibilidade</Label>
              <Select value={choice} onValueChange={(v) => setChoice(v as Choice)}>
                <SelectTrigger id={`availability-${productId}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHOICES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{selected!.hint}</p>
            </div>

            {isLeadTimeMode(choice) && (
              <div className="space-y-1.5">
                <Label htmlFor={`lead-time-${productId}`}>Prazo de entrega deste produto (opcional)</Label>
                <Input
                  id={`lead-time-${productId}`}
                  value={leadTime}
                  maxLength={MAX_LEAD_TIME_LENGTH}
                  placeholder={storeDefault?.leadTimes?.[choice] ?? "ex.: 6 semanas"}
                  onChange={(e) => setLeadTime(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Vazio = usa o prazo da loja para «{selected!.label}»
                  {storeDefault?.leadTimes?.[choice] ? ` (${storeDefault.leadTimes[choice]})` : " (não definido)"}.
                </p>
              </div>
            )}

            {preview && (
              <p className="text-xs text-muted-foreground" data-testid="store-availability-preview">
                Na loja aparece: «{availabilitySummary(preview)}»
              </p>
            )}
            {preview?.leadTimeMissing && (
              <p role="status" className="text-xs font-medium text-warning" data-testid="store-lead-time-missing">
                Sem prazo configurado: a loja mostra «prazo a confirmar». Defina o prazo aqui ou em Loja → Ficha de
                produto → Prazos de entrega.
              </p>
            )}

            <p className="text-xs text-muted-foreground">
              Stock físico disponível:{" "}
              {available === null ? "sem quantidade registada" : `${available} unid.`}
              {data?.track_stock ? "" : " (controlo de stock desligado)"}
            </p>
            {inStockWithoutUnits && (
              <p role="status" className="text-xs font-medium text-warning">
                Sem quantidade disponível: na loja aparece como esgotado e não pode ser comprado.
                Use «Por encomenda» para vender com stock zero.
              </p>
            )}

            <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending} className="gap-2">
              {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Guardar disponibilidade
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
