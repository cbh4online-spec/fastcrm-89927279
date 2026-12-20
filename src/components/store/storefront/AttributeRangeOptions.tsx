import { useEffect, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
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

function roundToStep(n: number, step: number) {
  const decimals = (String(step).split(".")[1] || "").length;
  return Number((Math.round(n / step) * step).toFixed(decimals));
}

/**
 * Barra de intervalo de uma característica numérica (Lente, Resolução, Alcance…), como a do
 * preço. Usada na barra lateral e no menu da barra por cima dos produtos. O valor só é
 * aplicado ao largar a barra, para não pedir o catálogo a cada pixel arrastado.
 */
export function AttributeRangeOptions({
  facet,
  selected,
  onChange,
  className,
}: AttributeRangeOptionsProps) {
  const range = facet.range;
  const chosen = selected.map(parseRangeFilterValue).find(Boolean) || null;
  // Limites arredondados ao passo da barra (1e-9 evita 2.8 / 0.1 = 27.999… → 2,7).
  const bounds = range
    ? {
        min: roundToStep(
          Math.floor(range.min / range.step + 1e-9) * range.step,
          range.step,
        ),
        max: roundToStep(
          Math.ceil(range.max / range.step - 1e-9) * range.step,
          range.step,
        ),
      }
    : { min: 0, max: 0 };
  const committed: [number, number] = [
    chosen?.min ?? bounds.min,
    chosen?.max ?? bounds.max,
  ];
  const [draft, setDraft] = useState<[number, number]>(committed);

  // Acompanha mudanças vindas de fora (limpar filtros, chip removido, outra barra).
  useEffect(() => {
    setDraft(committed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [committed[0], committed[1]]);

  if (!range) return null;

  const commit = ([lo, hi]: number[]) => {
    const min = lo! <= bounds.min ? undefined : lo;
    const max = hi! >= bounds.max ? undefined : hi;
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
        min={bounds.min}
        max={bounds.max}
        step={range.step}
        minStepsBetweenThumbs={0}
        onValueChange={(v) => setDraft([v[0]!, v[1]!])}
        onValueCommit={commit}
        aria-label={`${facet.label}: intervalo`}
        className="w-full"
      />
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {formatAttributeRange(facet.id, { min: draft[0], max: draft[0] })}
        </span>
        <span>
          {formatAttributeRange(facet.id, { min: draft[1], max: draft[1] })}
        </span>
      </div>
      <p className="text-[11px] text-muted-foreground/80" aria-live="polite">
        {range.count} {range.count === 1 ? "produto" : "produtos"}
      </p>
    </div>
  );
}
