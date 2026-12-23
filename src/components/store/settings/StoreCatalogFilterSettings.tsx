import { useEffect, useState } from "react";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, RotateCcw, Save } from "lucide-react";
import {
  useProductPageConfig,
  useUpdateAttributeFilterModes,
} from "@/hooks/store/useProductPageConfig";
import {
  attributeFilterMode,
  STORE_ATTRIBUTES,
  type AttributeFilterMode,
  type AttributeFilterModes,
} from "@/lib/store/attributeFacets";

const MODE_LABELS: Record<AttributeFilterMode, string> = {
  list: "Caixas de seleção",
  range: "Barra de intervalo",
  hidden: "Não mostrar",
};

/**
 * Tipo de cada filtro por característica no catálogo da loja (Lente, Resolução, Cor…):
 * caixas de seleção, barra de intervalo (como o preço, só características com números)
 * ou escondido. Guarda em `store_settings.product_page_config.attribute_filter_modes`.
 */
export function StoreCatalogFilterSettings() {
  const { currentWorkspace } = useWorkspace();
  const wsId = currentWorkspace?.id;
  const { data, isLoading, isError, refetch } = useProductPageConfig(wsId);
  const update = useUpdateAttributeFilterModes(wsId);
  const [modes, setModes] = useState<AttributeFilterModes>({});

  useEffect(() => {
    if (data) setModes(data.attribute_filter_modes);
  }, [data]);

  if (isLoading) return <Skeleton className="h-96 w-full rounded-2xl" />;

  if (isError) {
    return (
      <IXCard>
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar as definições.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      </IXCard>
    );
  }

  const setMode = (id: string, mode: AttributeFilterMode) =>
    setModes((m) => ({ ...m, [id]: mode }));

  return (
    <div className="space-y-4">
      <IXCard
        title="Filtros por características"
        description="Como cada característica aparece no catálogo. Um filtro só aparece numa categoria quando vários produtos têm essa característica preenchida. A barra de intervalo só existe para características com números (lente, resolução, alcance…)."
      >
        <div className="divide-y divide-border">
          {STORE_ATTRIBUTES.map((attr) => {
            const mode = attributeFilterMode(attr, modes);
            const isDefault = mode === (attr.defaultMode ?? "list");
            const options: AttributeFilterMode[] = attr.numeric
              ? ["list", "range", "hidden"]
              : ["list", "hidden"];
            const id = `filter-mode-${attr.id}`;
            return (
              <div
                key={attr.id}
                className="flex items-center justify-between gap-4 py-2.5"
              >
                <div className="min-w-0">
                  <label htmlFor={id} className="text-sm font-medium">
                    {attr.label}
                  </label>
                  {attr.numeric && (
                    <p className="text-xs text-muted-foreground">
                      Em {attr.numeric.unit}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {!isDefault && (
                    <span className="hidden text-[11px] text-muted-foreground sm:inline">
                      Alterado
                    </span>
                  )}
                  <Select
                    value={mode}
                    onValueChange={(v) =>
                      setMode(attr.id, v as AttributeFilterMode)
                    }
                  >
                    <SelectTrigger id={id} className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {options.map((o) => (
                        <SelectItem key={o} value={o}>
                          {MODE_LABELS[o]}
                          {o === (attr.defaultMode ?? "list")
                            ? " (padrão)"
                            : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            );
          })}
        </div>
      </IXCard>

      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          onClick={() => setModes({})}
          className="gap-2"
        >
          <RotateCcw className="h-4 w-4" />
          Repor padrão
        </Button>
        <Button
          onClick={() => update.mutate(modes)}
          disabled={update.isPending || !wsId}
          className="gap-2"
        >
          {update.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Guardar
        </Button>
      </div>
    </div>
  );
}
