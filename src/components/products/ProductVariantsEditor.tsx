import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Layers,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useProductVariants,
  useSaveVariants,
} from "@/hooks/useProductVariants";
import {
  MAX_OPTION_LABEL_LENGTH,
  MAX_OPTION_VALUE_LENGTH,
} from "@/lib/store/productOptions";
import { coveredByOptions } from "@/lib/store/productVariants";
import {
  MAX_VARIANT_AXES,
  draftFromVariants,
  draftProblem,
  emptyVariantDraft,
  newDraftKey,
  rowName,
  syncRows,
  variantChanges,
  type AxisDraft,
  type VariantChanges,
  type VariantRowDraft,
} from "@/lib/products/variantDraft";
import { cn } from "@/lib/utils";

interface Props {
  productId: string;
  workspaceId: string;
  basePrice: number;
  currency?: string | undefined;
}

const COMMON_AXES = ["Cor", "Tamanho", "Tecido", "Material"];

/**
 * Variantes do produto num só sítio: as escolhas do cliente (Cor, Tamanho…) e a tabela das
 * combinações com preço, stock e SKU. Nada é gravado antes de «Guardar variantes».
 */
export function ProductVariantsEditor({
  productId,
  workspaceId,
  basePrice,
  currency = "EUR",
}: Props) {
  const { data: variants, isLoading } = useProductVariants(productId);
  const { data: metadata } = useQuery({
    queryKey: ["product-store-options", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("metadata")
        .eq("id", productId)
        .maybeSingle();
      if (error) throw error;
      return (data?.metadata ?? null) as unknown;
    },
  });
  const save = useSaveVariants(productId, workspaceId);
  const [draft, setDraft] = useState(emptyVariantDraft);
  const [dirty, setDirty] = useState(false);
  const [allPrice, setAllPrice] = useState("");
  const [allStock, setAllStock] = useState("");
  const [confirming, setConfirming] = useState<VariantChanges | null>(null);

  useEffect(() => {
    // Uma releitura em segundo plano não apaga o que está a ser escrito
    if (!variants || dirty) return;
    const next = draftFromVariants(variants);
    setDraft({ ...next, rows: syncRows(next.axes, next.rows).rows });
  }, [variants, dirty]);

  const visible = useMemo(
    () => syncRows(draft.axes, draft.rows).visible,
    [draft.axes, draft.rows],
  );
  const problem = draftProblem(draft.axes, visible);
  const active = (variants ?? []).filter((v) => v.is_active);
  const hiddenByExtras =
    active.length > 0 && coveredByOptions(metadata, active);

  const setAxes = (change: (axes: AxisDraft[]) => AxisDraft[]) => {
    setDirty(true);
    setDraft((d) => {
      const axes = change(d.axes);
      return { ...d, axes, rows: syncRows(axes, d.rows).rows };
    });
  };
  const patchAxis = (key: string, change: (axis: AxisDraft) => AxisDraft) =>
    setAxes((axes) => axes.map((a) => (a.key === key ? change(a) : a)));
  const patchRows = (
    keys: ReadonlyArray<string>,
    patch: Partial<VariantRowDraft>,
  ) => {
    setDirty(true);
    setDraft((d) => ({
      ...d,
      rows: d.rows.map((r) => (keys.includes(r.key) ? { ...r, ...patch } : r)),
    }));
  };
  const addAxis = (name: string) =>
    setAxes((axes) => [...axes, { key: newDraftKey(), name, values: [] }]);

  const commit = (changes: VariantChanges) => {
    setConfirming(null);
    save.mutate(changes, { onSuccess: () => setDirty(false) });
  };
  const handleSave = () => {
    if (problem) {
      toast.error(problem);
      return;
    }
    const changes = variantChanges(
      draft.axes,
      visible,
      variants ?? [],
      draft.ignoredIds,
    );
    if (changes.remove.length > 0) setConfirming(changes);
    else commit(changes);
  };

  const formatPrice = (n: number) =>
    new Intl.NumberFormat("pt-PT", { style: "currency", currency }).format(n);
  const unusedAxes = COMMON_AXES.filter(
    (n) =>
      !draft.axes.some((a) => a.name.trim().toLowerCase() === n.toLowerCase()),
  );

  return (
    <Card data-testid="product-variants-editor">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Layers className="h-4 w-4" aria-hidden="true" />
          Variantes
          {visible.length > 0 && (
            <Badge variant="secondary">{visible.length}</Badge>
          )}
        </CardTitle>
        <CardDescription>
          Indique o que o cliente escolhe, por exemplo a cor e o tamanho. Cada
          combinação passa a ter o seu preço, stock e SKU, e aparece na página
          do produto na loja.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {isLoading ? (
          <Loader2
            className="h-4 w-4 animate-spin text-muted-foreground"
            aria-label="A carregar"
          />
        ) : (
          <>
            {draft.legacy && !dirty && (
              <div
                role="status"
                className="flex gap-2 rounded-lg border border-warning/50 bg-warning/10 p-3 text-sm"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p>
                    Falta dizer o que estas variantes são. Dê um nome à escolha
                    (por exemplo Cor ou Tecido) e confirme os valores.
                  </p>
                  {draft.orphanTexts.length > 0 && (
                    <p>
                      Estes textos estavam escritos como atributo sem valor e
                      nunca aparecem na loja:{" "}
                      <strong>{draft.orphanTexts.join(", ")}</strong>. Se são
                      escolhas do cliente, acrescente-os como valores.
                    </p>
                  )}
                </div>
              </div>
            )}
            {hiddenByExtras && (
              <p
                role="status"
                className="rounded-lg border border-warning/50 bg-warning/10 p-3 text-sm"
              >
                Estes valores também estão em «Extras na loja». A loja usa os
                extras e ignora o preço e o stock das variantes. Apague os
                valores repetidos num dos dois sítios.
              </p>
            )}

            <section className="space-y-3" aria-label="Escolhas do cliente">
              {draft.axes.map((axis, i) => (
                <AxisRow
                  key={axis.key}
                  axis={axis}
                  index={i}
                  onChange={(change) => patchAxis(axis.key, change)}
                  onRemove={() =>
                    setAxes((axes) => axes.filter((a) => a.key !== axis.key))
                  }
                />
              ))}
              {draft.axes.length < MAX_VARIANT_AXES && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {draft.axes.length === 0
                      ? "O cliente escolhe:"
                      : "Também escolhe:"}
                  </span>
                  {unusedAxes.map((name) => (
                    <Button
                      key={name}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="gap-1"
                      onClick={() => addAxis(name)}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" /> {name}
                    </Button>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="gap-1"
                    onClick={() => addAxis("")}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Outra
                  </Button>
                </div>
              )}
            </section>

            {visible.length > 0 && (
              <section
                className="space-y-2"
                aria-label="Preço e stock por variante"
              >
                {visible.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-muted-foreground">
                      Preencher todas:
                    </span>
                    <Input
                      aria-label="Preço para todas"
                      inputMode="decimal"
                      className="h-8 w-28"
                      placeholder="Preço"
                      value={allPrice}
                      onChange={(e) => setAllPrice(e.target.value)}
                    />
                    <Input
                      aria-label="Stock para todas"
                      inputMode="numeric"
                      className="h-8 w-24"
                      placeholder="Stock"
                      value={allStock}
                      onChange={(e) => setAllStock(e.target.value)}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!allPrice.trim() && !allStock.trim()}
                      onClick={() => {
                        patchRows(
                          visible.map((r) => r.key),
                          {
                            ...(allPrice.trim() ? { price: allPrice } : {}),
                            ...(allStock.trim() ? { stock: allStock } : {}),
                          },
                        );
                        setAllPrice("");
                        setAllStock("");
                      }}
                    >
                      Aplicar
                    </Button>
                  </div>
                )}
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full min-w-[560px] text-sm">
                    <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-medium">Variante</th>
                        <th className="w-32 px-2 py-2 font-medium">
                          Preço ({currency === "EUR" ? "€" : currency})
                        </th>
                        <th className="w-28 px-2 py-2 font-medium">Stock</th>
                        <th className="w-40 px-2 py-2 font-medium">SKU</th>
                        <th className="w-20 px-3 py-2 text-right font-medium">
                          À venda
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {visible.map((row) => {
                        const name = rowName(draft.axes, row) || "Sem nome";
                        const reserved =
                          variants?.find((v) => v.id === row.id)
                            ?.stock_reserved ?? 0;
                        return (
                          <tr
                            key={row.key}
                            className={cn(
                              !row.active && "text-muted-foreground",
                            )}
                            data-testid="variant-row"
                          >
                            <td className="px-3 py-2 font-medium">
                              {name}
                              {reserved > 0 && (
                                <span className="block text-xs font-normal text-muted-foreground">
                                  {reserved} reservadas
                                </span>
                              )}
                            </td>
                            <td className="px-2 py-1.5">
                              <Input
                                aria-label={`Preço de ${name}`}
                                inputMode="decimal"
                                className="h-8"
                                value={row.price}
                                placeholder={basePrice
                                  .toFixed(2)
                                  .replace(".", ",")}
                                onChange={(e) =>
                                  patchRows([row.key], {
                                    price: e.target.value,
                                  })
                                }
                              />
                            </td>
                            <td className="px-2 py-1.5">
                              <Input
                                aria-label={`Stock de ${name}`}
                                inputMode="numeric"
                                className="h-8"
                                value={row.stock}
                                placeholder="Sem limite"
                                onChange={(e) =>
                                  patchRows([row.key], {
                                    stock: e.target.value,
                                  })
                                }
                              />
                            </td>
                            <td className="px-2 py-1.5">
                              <Input
                                aria-label={`SKU de ${name}`}
                                className="h-8"
                                value={row.sku}
                                maxLength={80}
                                placeholder="Opcional"
                                onChange={(e) =>
                                  patchRows([row.key], { sku: e.target.value })
                                }
                              />
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              <Switch
                                aria-label={`${name} à venda`}
                                checked={row.active}
                                onCheckedChange={(on) =>
                                  patchRows([row.key], { active: on })
                                }
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-muted-foreground">
                  Preço vazio usa o do produto ({formatPrice(basePrice)}). Stock
                  vazio não limita a venda; com 0, a variante fica indisponível,
                  exceto em produtos «Por encomenda».
                </p>
              </section>
            )}

            {(dirty || visible.length > 0) && (
              <div className="flex flex-wrap items-center justify-end gap-3">
                {dirty && (
                  <span
                    role="status"
                    className={cn(
                      "mr-auto text-sm",
                      problem ? "text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {problem ?? "Alterações por guardar."}
                  </span>
                )}
                {dirty && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setDirty(false)}
                    disabled={save.isPending}
                  >
                    Anular
                  </Button>
                )}
                <Button
                  type="button"
                  className="gap-2"
                  onClick={handleSave}
                  disabled={!dirty || save.isPending}
                >
                  {save.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Guardar variantes
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>

      <AlertDialog
        open={!!confirming}
        onOpenChange={(open) => !open && setConfirming(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirming?.remove.length === 1
                ? "Apagar 1 variante?"
                : `Apagar ${confirming?.remove.length ?? 0} variantes?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Deixam de existir:{" "}
              {confirming?.remove.map((v) => v.name).join(", ")}. O preço, o
              stock e o SKU delas perdem-se.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirming && commit(confirming)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Apagar e guardar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function AxisRow({
  axis,
  index,
  onChange,
  onRemove,
}: {
  axis: AxisDraft;
  index: number;
  onChange: (change: (axis: AxisDraft) => AxisDraft) => void;
  onRemove: () => void;
}) {
  const [text, setText] = useState("");
  const nameId = `variant-axis-${axis.key}`;
  const name = axis.name.trim() || `escolha ${index + 1}`;

  /** «Azul, Cinza, Bege» de uma vez; valores repetidos são ignorados. */
  const add = (raw: string) => {
    const labels = raw
      .split(/[,;\n]/)
      .map((t) =>
        t.replace(/\s+/g, " ").trim().slice(0, MAX_OPTION_VALUE_LENGTH),
      )
      .filter(Boolean);
    setText("");
    if (labels.length === 0) return;
    onChange((a) => {
      const known = new Set(a.values.map((v) => v.label.trim().toLowerCase()));
      const values = [...a.values];
      for (const label of labels) {
        if (known.has(label.toLowerCase())) continue;
        known.add(label.toLowerCase());
        values.push({ key: newDraftKey(), label });
      }
      return { ...a, values };
    });
  };

  return (
    <div
      className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[160px_1fr_auto]"
      data-testid="variant-axis"
    >
      <div className="space-y-1">
        <Label htmlFor={nameId} className="text-xs">
          Nome da escolha
        </Label>
        <Input
          id={nameId}
          value={axis.name}
          maxLength={MAX_OPTION_LABEL_LENGTH}
          placeholder="Ex.: Cor"
          onChange={(e) => {
            const next = e.target.value;
            onChange((a) => ({ ...a, name: next }));
          }}
        />
      </div>
      <div className="min-w-0 space-y-1">
        <Label htmlFor={`${nameId}-value`} className="text-xs">
          Valores
        </Label>
        <div className="flex flex-wrap gap-2">
          {axis.values.map((v) => (
            <span
              key={v.key}
              className="inline-flex h-10 items-center rounded-md border bg-muted/40 pl-2"
            >
              <input
                aria-label={`Valor ${v.label || "vazio"} de ${name}`}
                value={v.label}
                maxLength={MAX_OPTION_VALUE_LENGTH}
                style={{
                  width: `${Math.min(Math.max(v.label.length, 3) + 2, 28)}ch`,
                }}
                className="bg-transparent text-sm outline-none focus-visible:underline"
                onChange={(e) => {
                  const label = e.target.value;
                  onChange((a) => ({
                    ...a,
                    values: a.values.map((x) =>
                      x.key === v.key ? { ...x, label } : x,
                    ),
                  }));
                }}
              />
              <button
                type="button"
                aria-label={`Retirar ${v.label || "valor vazio"}`}
                className="flex h-full w-8 items-center justify-center text-muted-foreground hover:text-destructive"
                onClick={() =>
                  onChange((a) => ({
                    ...a,
                    values: a.values.filter((x) => x.key !== v.key),
                  }))
                }
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
          <Input
            id={`${nameId}-value`}
            className="w-56"
            value={text}
            placeholder={
              axis.values.length === 0
                ? "Ex.: Azul, Cinza, Bege"
                : "Acrescentar valor"
            }
            onChange={(e) =>
              /[,;]$/.test(e.target.value)
                ? add(e.target.value)
                : setText(e.target.value)
            }
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              add(text);
            }}
            onBlur={() => add(text)}
          />
        </div>
      </div>
      <div className="flex items-end justify-end">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Remover ${name}`}
          onClick={onRemove}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
