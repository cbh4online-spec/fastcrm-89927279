import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Save, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProductVariants } from "@/hooks/useProductVariants";
import {
  MAX_OPTION_GROUPS,
  MAX_OPTION_LABEL_LENGTH,
  MAX_OPTION_VALUES,
  STORE_OPTION_KINDS,
  optionKindLabel,
  parseStoreOptions,
  withStoreOptions,
  type StoreOptionGroupInput,
  type StoreOptionKind,
} from "@/lib/store/productOptions";
import { isLeadTimeMode, MAX_LEAD_TIME_LENGTH, type StoreAvailabilityMode } from "@/lib/store/storeAvailability";

interface Props {
  productId: string;
}

type ValueAvailability = "product" | StoreAvailabilityMode;

interface ValueDraft {
  key: number;
  label: string;
  delta: string;
  availability: ValueAvailability;
  leadTime: string;
}

interface GroupDraft {
  key: number;
  id?: string | undefined;
  kind: StoreOptionKind;
  label: string;
  required: boolean;
  included: boolean;
  values: ValueDraft[];
}

const AVAILABILITY_CHOICES: Array<{ value: ValueAvailability; label: string }> = [
  { value: "product", label: "Como o produto" },
  { value: "in_stock", label: "Em stock" },
  { value: "quick_delivery", label: "Entrega rápida/imediata" },
  { value: "made_to_order", label: "Por encomenda" },
  { value: "unavailable", label: "Indisponível" },
];

/** Nomes de atributos das variantes que correspondem a cada tipo (para sugerir valores já existentes). */
const VARIANT_ATTRIBUTE_NAMES: Partial<Record<StoreOptionKind, string[]>> = {
  material: ["material", "materiais"],
  fabric: ["tecido", "tecidos", "fabric"],
  size: ["tamanho", "tamanhos", "medida", "medidas", "dimensão", "dimensões", "size"],
  color: ["cor", "cores", "color", "colour"],
};

let nextKey = 1;
const newKey = () => nextKey++;

const emptyValue = (): ValueDraft => ({ key: newKey(), label: "", delta: "", availability: "product", leadTime: "" });

function parseDelta(text: string): number | null {
  const t = text.trim();
  if (!t) return 0;
  const n = Number(t.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

/** Converte o rascunho para o formato guardado; devolve um erro legível quando falta algo. */
export function draftToGroups(draft: GroupDraft[]): { groups: StoreOptionGroupInput[]; error: string | null } {
  const groups: StoreOptionGroupInput[] = [];
  for (const g of draft) {
    const name = g.label.trim() || optionKindLabel(g.kind);
    const values: StoreOptionGroupInput["values"] = [];
    for (const v of g.values) {
      if (!v.label.trim()) continue;
      const delta = parseDelta(v.delta);
      if (delta === null) return { groups: [], error: `Acréscimo inválido em ${name}: «${v.delta}».` };
      values.push({
        label: v.label,
        price_delta: delta,
        availability:
          v.availability === "product"
            ? null
            : { mode: v.availability, lead_time: isLeadTimeMode(v.availability) ? v.leadTime || null : null },
      });
    }
    if (values.length === 0) return { groups: [], error: `Indique pelo menos um valor em ${name}.` };
    groups.push({
      id: g.id,
      kind: g.kind,
      label: g.label.trim() || undefined,
      required: g.required,
      included_in_base_price: g.included,
      values,
    });
  }
  return { groups, error: null };
}

/**
 * Opções que o cliente escolhe na loja online antes de adicionar ao carrinho, guardadas em
 * products.metadata.store_options (versão 2). Cada valor pode ter acréscimo ao preço e
 * disponibilidade/prazo próprios. O preço final é sempre recalculado no servidor no checkout.
 * Nada é preenchido automaticamente: só as sugestões das variantes já existentes, a pedido.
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

  const [draft, setDraft] = useState<GroupDraft[]>([]);

  useEffect(() => {
    if (metadata === undefined) return;
    setDraft(
      parseStoreOptions(metadata).map((g) => ({
        key: newKey(),
        id: g.id,
        kind: g.kind,
        label: g.label === optionKindLabel(g.kind) ? "" : g.label,
        required: g.required,
        included: g.includedInBasePrice,
        values: g.values.map((v) => ({
          key: newKey(),
          label: v.label,
          delta: v.priceDelta ? String(v.priceDelta).replace(".", ",") : "",
          availability: v.availability?.mode ?? "product",
          leadTime: v.availability?.leadTime ?? "",
        })),
      })),
    );
  }, [metadata]);

  // Valores já registados nos atributos das variantes ativas (dados existentes, nada inventado)
  const variantSuggestions = useMemo(() => {
    const out: Partial<Record<StoreOptionKind, string[]>> = {};
    for (const v of variants) {
      if (!v.is_active) continue;
      for (const [attr, value] of Object.entries(v.attributes || {})) {
        const name = attr.trim().toLowerCase();
        for (const [kind, names] of Object.entries(VARIANT_ATTRIBUTE_NAMES) as Array<[StoreOptionKind, string[]]>) {
          if (names.includes(name) && typeof value === "string" && value.trim()) {
            const list = (out[kind] ??= []);
            if (!list.includes(value.trim())) list.push(value.trim());
          }
        }
      }
    }
    return out;
  }, [variants]);

  const save = useMutation({
    mutationFn: async () => {
      const { groups, error: draftError } = draftToGroups(draft);
      if (draftError) throw new Error(draftError);
      // Ler o metadata atual imediatamente antes de gravar para não apagar outras chaves (ex.: página de oferta)
      const { data, error } = await supabase.from("products").select("metadata").eq("id", productId).maybeSingle();
      if (error) throw error;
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

  const patchGroup = (key: number, p: Partial<GroupDraft>) =>
    setDraft((d) => d.map((g) => (g.key === key ? { ...g, ...p } : g)));
  const patchValue = (gKey: number, vKey: number, p: Partial<ValueDraft>) =>
    setDraft((d) =>
      d.map((g) => (g.key === gKey ? { ...g, values: g.values.map((v) => (v.key === vKey ? { ...v, ...p } : v)) } : g)),
    );

  return (
    <Card data-testid="product-store-options-editor">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Opções na loja online
        </CardTitle>
        <CardDescription>
          O cliente escolhe estas opções na ficha antes de adicionar ao carrinho; a escolha e o acréscimo ficam na
          encomenda. O preço final é recalculado no servidor. As opções não mexem no stock;
          para escolhas com stock ou referência próprios, use as Variantes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        ) : (
          <>
            {draft.length === 0 && (
              <p className="text-sm text-muted-foreground" data-testid="store-options-empty">
                Sem opções configuradas: o produto vende-se sem escolhas.
              </p>
            )}
            {draft.map((g, gi) => {
              const suggestions = variantSuggestions[g.kind] ?? [];
              const groupName = g.label.trim() || optionKindLabel(g.kind);
              return (
                <div key={g.key} className="space-y-3 rounded-lg border p-3" data-testid="store-option-group">
                  <div className="grid gap-3 sm:grid-cols-[180px_1fr_auto]">
                    <div className="space-y-1">
                      <Label className="text-xs">Tipo</Label>
                      <Select value={g.kind} onValueChange={(v) => patchGroup(g.key, { kind: v as StoreOptionKind })}>
                        <SelectTrigger aria-label={`Tipo da opção ${gi + 1}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STORE_OPTION_KINDS.map((k) => (
                            <SelectItem key={k.kind} value={k.kind}>
                              {k.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs" htmlFor={`opt-label-${g.key}`}>
                        Nome na loja
                      </Label>
                      <Input
                        id={`opt-label-${g.key}`}
                        value={g.label}
                        maxLength={MAX_OPTION_LABEL_LENGTH}
                        placeholder={optionKindLabel(g.kind)}
                        onChange={(e) => patchGroup(g.key, { label: e.target.value })}
                      />
                    </div>
                    <div className="flex items-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remover ${groupName}`}
                        onClick={() => setDraft((d) => d.filter((x) => x.key !== g.key))}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4">
                    <div className="flex items-center gap-2">
                      <Switch
                        id={`opt-req-${g.key}`}
                        checked={g.required}
                        onCheckedChange={(v) => patchGroup(g.key, { required: v })}
                      />
                      <Label htmlFor={`opt-req-${g.key}`} className="text-xs">
                        Obrigatório
                      </Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        id={`opt-inc-${g.key}`}
                        checked={g.included}
                        onCheckedChange={(v) => patchGroup(g.key, { included: v })}
                      />
                      <Label htmlFor={`opt-inc-${g.key}`} className="text-xs">
                        Incluído no preço base
                      </Label>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {g.values.map((v) => (
                      <div
                        key={v.key}
                        className="grid gap-2 sm:grid-cols-[1fr_110px_190px_1fr_auto]"
                        data-testid="store-option-value"
                      >
                        <Input
                          aria-label={`Valor de ${groupName}`}
                          value={v.label}
                          placeholder="Valor"
                          onChange={(e) => patchValue(g.key, v.key, { label: e.target.value })}
                        />
                        <Input
                          aria-label={`Acréscimo de ${v.label || groupName}`}
                          inputMode="decimal"
                          value={v.delta}
                          placeholder="+0,00 €"
                          onChange={(e) => patchValue(g.key, v.key, { delta: e.target.value })}
                        />
                        <Select
                          value={v.availability}
                          onValueChange={(a) => patchValue(g.key, v.key, { availability: a as ValueAvailability })}
                        >
                          <SelectTrigger aria-label={`Disponibilidade de ${v.label || groupName}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {AVAILABILITY_CHOICES.map((c) => (
                              <SelectItem key={c.value} value={c.value}>
                                {c.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {v.availability !== "product" && isLeadTimeMode(v.availability) ? (
                          <Input
                            aria-label={`Prazo de ${v.label || groupName}`}
                            value={v.leadTime}
                            maxLength={MAX_LEAD_TIME_LENGTH}
                            placeholder="Prazo (vazio = prazo da loja)"
                            onChange={(e) => patchValue(g.key, v.key, { leadTime: e.target.value })}
                          />
                        ) : (
                          <span />
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remover valor ${v.label}`}
                          onClick={() => patchGroup(g.key, { values: g.values.filter((x) => x.key !== v.key) })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={g.values.length >= MAX_OPTION_VALUES}
                        onClick={() => patchGroup(g.key, { values: [...g.values, emptyValue()] })}
                        className="gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" /> Valor
                      </Button>
                      {suggestions.length > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const current = g.values.map((x) => x.label.trim().toLowerCase());
                            const extra = suggestions
                              .filter((s) => !current.includes(s.toLowerCase()))
                              .map((s) => ({ ...emptyValue(), label: s }));
                            patchGroup(g.key, { values: [...g.values.filter((x) => x.label.trim()), ...extra] });
                          }}
                        >
                          Usar valores das variantes ({suggestions.join(", ")})
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1"
              disabled={draft.length >= MAX_OPTION_GROUPS}
              onClick={() =>
                setDraft((d) => [
                  ...d,
                  { key: newKey(), kind: "other", label: "", required: true, included: false, values: [emptyValue()] },
                ])
              }
            >
              <Plus className="h-3.5 w-3.5" /> Adicionar opção
            </Button>
          </>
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
