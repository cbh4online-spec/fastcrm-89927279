import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useProductVariants } from "@/hooks/useProductVariants";
import {
  MAX_OPTION_VALUES,
  STORE_OPTION_KINDS,
  parseStoreOptions,
  withStoreOptions,
  type StoreOptionKind,
} from "@/lib/store/productOptions";

interface Props {
  productId: string;
}

interface GroupDraft {
  enabled: boolean;
  required: boolean;
  text: string;
}

type Draft = Record<StoreOptionKind, GroupDraft>;

const EMPTY: Draft = {
  material: { enabled: false, required: true, text: "" },
  fabric: { enabled: false, required: true, text: "" },
  size: { enabled: false, required: true, text: "" },
};

/** Nomes de atributos das variantes que correspondem a cada opção (para sugerir valores já existentes). */
const VARIANT_ATTRIBUTE_NAMES: Record<StoreOptionKind, string[]> = {
  material: ["material", "materiais"],
  fabric: ["tecido", "tecidos", "fabric"],
  size: ["tamanho", "tamanhos", "medida", "medidas", "dimensão", "dimensões", "size"],
};

function splitValues(text: string): string[] {
  return text
    .split(/\n|;/)
    .map((v) => v.trim())
    .filter(Boolean);
}

/**
 * Opções que o cliente escolhe na loja online antes de adicionar ao carrinho
 * (Material, Tecido, Tamanho). Guardadas em products.metadata.store_options.
 * Não mudam preço nem stock: para isso continuam a existir as variantes.
 */
export function ProductStoreOptionsEditor({ productId }: Props) {
  const qc = useQueryClient();
  const { data: variants = [] } = useProductVariants(productId);

  const { data: metadata, isLoading } = useQuery({
    queryKey: ["product-store-options", productId],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("metadata").eq("id", productId).maybeSingle();
      if (error) throw error;
      return (data?.metadata ?? null) as unknown;
    },
  });

  const [draft, setDraft] = useState<Draft>(EMPTY);

  useEffect(() => {
    if (metadata === undefined) return;
    const groups = parseStoreOptions(metadata);
    const next: Draft = { ...EMPTY };
    for (const g of groups) next[g.kind] = { enabled: true, required: g.required, text: g.values.join("\n") };
    setDraft(next);
  }, [metadata]);

  // Valores já registados nos atributos das variantes ativas (dados existentes, nada inventado)
  const variantSuggestions = useMemo(() => {
    const out: Record<StoreOptionKind, string[]> = { material: [], fabric: [], size: [] };
    for (const v of variants) {
      if (!v.is_active) continue;
      for (const [attr, value] of Object.entries(v.attributes || {})) {
        const name = attr.trim().toLowerCase();
        for (const k of STORE_OPTION_KINDS) {
          if (VARIANT_ATTRIBUTE_NAMES[k.kind].includes(name) && typeof value === "string" && value.trim()) {
            if (!out[k.kind].includes(value.trim())) out[k.kind].push(value.trim());
          }
        }
      }
    }
    return out;
  }, [variants]);

  const save = useMutation({
    mutationFn: async () => {
      // Ler o metadata atual imediatamente antes de gravar para não apagar outras chaves (ex.: página de oferta)
      const { data, error } = await supabase.from("products").select("metadata").eq("id", productId).maybeSingle();
      if (error) throw error;
      const groups = STORE_OPTION_KINDS.filter((k) => draft[k.kind].enabled).map((k) => ({
        kind: k.kind,
        required: draft[k.kind].required,
        values: splitValues(draft[k.kind].text),
      }));
      const empty = groups.find((g) => g.values.length === 0);
      if (empty) {
        throw new Error(`Indique pelo menos um valor em ${STORE_OPTION_KINDS.find((k) => k.kind === empty.kind)?.label}.`);
      }
      const nextMetadata = withStoreOptions(data?.metadata ?? null, groups);
      const { error: upErr } = await supabase
        .from("products")
        .update({ metadata: nextMetadata as any })
        .eq("id", productId);
      if (upErr) throw upErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-store-options", productId] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["product", productId] });
      qc.invalidateQueries({ queryKey: ["store-product"] });
      toast.success("Opções da loja guardadas");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const patch = (kind: StoreOptionKind, p: Partial<GroupDraft>) =>
    setDraft((d) => ({ ...d, [kind]: { ...d[kind], ...p } }));

  return (
    <Card data-testid="product-store-options-editor">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Opções na loja online
        </CardTitle>
        <CardDescription>
          O cliente escolhe estas opções na ficha antes de adicionar ao carrinho; a escolha fica na encomenda.
          Não alteram o preço nem o stock. Um valor por linha (máx. {MAX_OPTION_VALUES}).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        ) : (
          STORE_OPTION_KINDS.map((k) => {
            const g = draft[k.kind];
            const suggestions = variantSuggestions[k.kind];
            return (
              <div key={k.kind} className="space-y-2 rounded-lg border p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Switch
                      id={`opt-${k.kind}`}
                      checked={g.enabled}
                      onCheckedChange={(v) => patch(k.kind, { enabled: v })}
                    />
                    <Label htmlFor={`opt-${k.kind}`} className="font-medium">
                      {k.label}
                    </Label>
                  </div>
                  {g.enabled && (
                    <div className="flex items-center gap-2">
                      <Switch
                        id={`opt-${k.kind}-req`}
                        checked={g.required}
                        onCheckedChange={(v) => patch(k.kind, { required: v })}
                      />
                      <Label htmlFor={`opt-${k.kind}-req`} className="text-xs text-muted-foreground">
                        Obrigatório
                      </Label>
                    </div>
                  )}
                </div>
                {g.enabled && (
                  <>
                    <Textarea
                      aria-label={`Valores de ${k.label}`}
                      rows={3}
                      value={g.text}
                      placeholder={`Valores de ${k.label.toLowerCase()}, um por linha`}
                      onChange={(e) => patch(k.kind, { text: e.target.value })}
                    />
                    {suggestions.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const current = splitValues(g.text);
                          const merged = [...current, ...suggestions.filter((s) => !current.includes(s))];
                          patch(k.kind, { text: merged.join("\n") });
                        }}
                      >
                        Usar valores das variantes ({suggestions.join(", ")})
                      </Button>
                    )}
                  </>
                )}
              </div>
            );
          })
        )}
        <div className="flex justify-end">
          <Button type="button" onClick={() => save.mutate()} disabled={save.isPending || isLoading} className="gap-2">
            {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Guardar opções
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
