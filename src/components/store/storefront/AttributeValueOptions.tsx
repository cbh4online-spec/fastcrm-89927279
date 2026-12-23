import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { AttributeFacet } from "@/lib/store/attributeFacets";

interface AttributeValueOptionsProps {
  values: AttributeFacet["values"];
  selected: string[];
  onChange: (values: string[]) => void;
  className?: string | undefined;
}

/**
 * Caixas de seleção de uma característica, com contagens. Usado na barra lateral e
 * na barra por cima dos produtos, para ambas mostrarem os mesmos valores, as mesmas
 * contagens e os mesmos valores desativados.
 */
export function AttributeValueOptions({ values, selected, onChange, className }: AttributeValueOptionsProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {values.map((v) => {
        const checked = selected.includes(v.key);
        // Sem produtos com os outros filtros escolhidos: visível mas desativado (um escolhido pode sempre desmarcar-se).
        const disabled = v.count === 0 && !checked;
        return (
          <label
            key={v.key}
            className={cn(
              "flex items-center justify-between gap-2 py-0.5",
              disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Checkbox
                checked={checked}
                disabled={disabled}
                onCheckedChange={(on) =>
                  onChange(on === true ? [...selected, v.key] : selected.filter((x) => x !== v.key))
                }
              />
              <span className="truncate text-sm text-muted-foreground">{v.label}</span>
            </span>
            <span className="shrink-0 text-[11px] text-muted-foreground/70">{v.count}</span>
          </label>
        );
      })}
    </div>
  );
}
