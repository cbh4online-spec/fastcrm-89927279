import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  formatAttributeRange,
  parseRangeFilterValue,
  withAttributeValues,
  type AttributeFacet,
} from "@/lib/store/attributeFacets";

/** Intervalo escolhido numa barra, para o botão («2,8 – 12 mm»). */
function rangeSummary(id: string, selected: string[]): string {
  const range = selected.map(parseRangeFilterValue).find(Boolean);
  return range ? formatAttributeRange(id, range) : String(selected.length);
}
import type { StoreFilters } from "@/components/store/StoreFilterSidebar";
import { AttributeValueOptions } from "./AttributeValueOptions";
import { AttributeRangeOptions } from "./AttributeRangeOptions";

/** Características com botão próprio; as restantes ficam em «Mais filtros». */
export const ATTRIBUTE_BAR_VISIBLE = 4;

interface StoreAttributeFilterBarProps {
  facets: AttributeFacet[];
  loading?: boolean | undefined;
  filters: StoreFilters;
  onFiltersChange: (filters: StoreFilters) => void;
  /** Abre o painel completo de filtros. */
  onOpenAllFilters: () => void;
  allFiltersOpen: boolean;
}

const PILL =
  "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
const PILL_IDLE = "text-foreground hover:border-foreground/40 hover:bg-muted";
const PILL_ACTIVE = "border-primary bg-primary/10 font-medium text-primary";

/**
 * Filtros por características por cima dos produtos: um botão por característica
 * (menu com caixas de seleção e contagens) e «Mais filtros» para o painel completo.
 * No telemóvel a linha desliza na horizontal.
 */
export function StoreAttributeFilterBar({
  facets,
  loading = false,
  filters,
  onFiltersChange,
  onOpenAllFilters,
  allFiltersOpen,
}: StoreAttributeFilterBarProps) {
  if (facets.length === 0) {
    if (!loading) return null;
    return (
      <div role="status" aria-label="A carregar filtros" className="mb-4 flex gap-2 overflow-hidden">
        {[88, 72, 120, 96].map((w) => (
          <Skeleton key={w} className="h-9 shrink-0 rounded-full" style={{ width: w }} />
        ))}
      </div>
    );
  }

  const selectedOf = (id: string) => filters.attributes?.[id] || [];
  const setValues = (id: string, values: string[]) =>
    onFiltersChange({ ...filters, attributes: withAttributeValues(filters.attributes, id, values) });
  const visible = facets.slice(0, ATTRIBUTE_BAR_VISIBLE);
  const hiddenSelected = facets
    .slice(ATTRIBUTE_BAR_VISIBLE)
    .reduce((n, f) => n + selectedOf(f.id).length, 0);

  return (
    <nav aria-label="Filtros por características" className="mb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
      <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
        {visible.map((facet) => {
          const selected = selectedOf(facet.id);
          return (
            <Popover key={facet.id}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  className={cn(PILL, selected.length ? PILL_ACTIVE : PILL_IDLE)}
                >
                  {facet.label}
                  {selected.length > 0 && (
                    <span aria-hidden="true">
                      ·{" "}
                      {facet.kind === "range"
                        ? rangeSummary(facet.id, selected)
                        : selected.length}
                    </span>
                  )}
                  {selected.length > 0 && (
                    <span className="sr-only">
                      ,{" "}
                      {facet.kind === "range"
                        ? `intervalo ${rangeSummary(facet.id, selected)}`
                        : `${selected.length} ${selected.length === 1 ? "valor escolhido" : "valores escolhidos"}`}
                    </span>
                  )}
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64 p-3" aria-label={`Filtrar por ${facet.label}`}>
                {facet.kind === "range" ? (
                  <AttributeRangeOptions
                    facet={facet}
                    selected={selected}
                    onChange={(values) => setValues(facet.id, values)}
                  />
                ) : (
                  <AttributeValueOptions
                    values={facet.values}
                    selected={selected}
                    onChange={(values) => setValues(facet.id, values)}
                    className="max-h-72 overflow-y-auto pr-1"
                  />
                )}
                {selected.length > 0 && (
                  <button
                    type="button"
                    className="mt-2 text-xs font-medium text-primary hover:underline"
                    onClick={() => setValues(facet.id, [])}
                  >
                    Limpar {facet.label.toLowerCase()}
                  </button>
                )}
              </PopoverContent>
            </Popover>
          );
        })}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={allFiltersOpen}
          onClick={onOpenAllFilters}
          className={cn(PILL, hiddenSelected ? PILL_ACTIVE : PILL_IDLE)}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          Mais filtros
          {hiddenSelected > 0 && <span aria-hidden="true">· {hiddenSelected}</span>}
          {hiddenSelected > 0 && (
            <span className="sr-only">
              , {hiddenSelected} {hiddenSelected === 1 ? "valor escolhido" : "valores escolhidos"}
            </span>
          )}
        </button>
      </div>
    </nav>
  );
}
