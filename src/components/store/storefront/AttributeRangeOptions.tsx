import { useEffect, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  countInRange,
  formatAttributeRange,
  parseRangeFilterValue,
  rangeFilterValue,
  type AttributeFacet,
} from "@/lib/store/attributeFacets";

interface AttributeRangeOptionsProps {
  facet: AttributeFacet;
  /** Valores escolhidos desta característica (numa barra: zero ou um «range:min:max»). */
  selected: string[];
  onChange: (values: string[]) => void;
  className?: string | undefined;
}

/** Posição do primeiro ponto ≥ valor (para o mínimo) ou do último ≤ valor (para o máximo). */
function stopIndex(
  stops: number[],
  value: number | undefined,
  side: "min" | "max",
) {
  const last = stops.length - 1;
  if (value === undefined) return side === "min" ? 0 : last;
  if (side === "min") {
    const i = stops.findIndex((s) => s >= value);
    return i === -1 ? last : i;
  }
  for (let i = last; i >= 0; i--) if (stops[i]! <= value) return i;
  return 0;
}

/**
 * Barra de intervalo de uma característica numérica (Lente, Resolução, Alcance…), como a do
 * preço. Usada na barra lateral e no menu da barra por cima dos produtos. Salta só entre os
 * valores que existem na categoria (sem zonas vazias), mostra ao arrastar quantos produtos
 * ficam, e só aplica o filtro ao largar, para não pedir o catálogo a cada passo.
 */
export function AttributeRangeOptions({
  facet,
  selected,
  onChange,
  className,
}: AttributeRangeOptionsProps) {
  const range = facet.range;
  const stops = range?.stops ?? [];
  const last = Math.max(0, stops.length - 1);
  const chosen = selected.map(parseRangeFilterValue).find(Boolean) || null;
  const committed: [number, number] = [
    stopIndex(stops, chosen?.min, "min"),
    stopIndex(stops, chosen?.max, "max"),
  ];
  const [draft, setDraft] = useState<[number, number]>(committed);

  // Acompanha mudanças vindas de fora (limpar filtros, chip removido, outra barra).
  useEffect(() => {
    setDraft(committed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [committed[0], committed[1], stops.length]);

  if (!range || stops.length < 2) return null;

  const valueAt = (i: number) => stops[Math.min(Math.max(i, 0), last)]!;
  const bounds = (lo: number, hi: number) => ({
    min: lo <= 0 ? undefined : valueAt(lo),
    max: hi >= last ? undefined : valueAt(hi),
  });
  const label = (i: number) =>
    formatAttributeRange(facet.id, { min: valueAt(i), max: valueAt(i) });
  const liveCount = countInRange(range.options, bounds(draft[0], draft[1]));

  const commit = ([lo, hi]: number[]) => {
    const { min, max } = bounds(lo!, hi!);
    onChange(
      min === undefined && max === undefined
        ? []
        : [rangeFilterValue(min, max)],
    );
  };

  return (
    <div className={cn("space-y-3 px-1 pt-2", className)}>
      <Slider
        value={draft}
        min={0}
        max={last}
        step={1}
        minStepsBetweenThumbs={0}
        onValueChange={(v) => setDraft([v[0]!, v[1]!])}
        onValueCommit={commit}
        thumbValueText={(i) => label(i)}
        aria-label={`${facet.label}: intervalo`}
        className="w-full"
      />
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{label(draft[0])}</span>
        <span>{label(draft[1])}</span>
      </div>
      <p
        className={cn(
          "text-[11px]",
          liveCount === 0
            ? "font-medium text-destructive"
            : "text-muted-foreground/80",
        )}
        aria-live="polite"
      >
        {liveCount === 0
          ? "Nenhum produto neste intervalo"
          : `${liveCount} ${liveCount === 1 ? "produto" : "produtos"}`}
      </p>
    </div>
  );
}
