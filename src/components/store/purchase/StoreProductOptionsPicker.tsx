import { Check } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { StoreOptionGroup, StoreOptionKind } from "@/lib/store/productOptions";

export type OptionSelection = Partial<Record<StoreOptionKind, string>>;

interface StoreProductOptionsPickerProps {
  groups: StoreOptionGroup[];
  value: OptionSelection;
  onChange: (next: OptionSelection) => void;
  /** Mostra os avisos das escolhas obrigatórias em falta (depois de tentar adicionar). */
  showErrors?: boolean;
  disabled?: boolean;
}

/** Até este número de valores mostram-se botões; acima, uma lista. */
const CHIP_LIMIT = 8;

/** Escolhas configuradas no produto (Material, Tecido, Tamanho), junto à zona de compra. */
export function StoreProductOptionsPicker({
  groups,
  value,
  onChange,
  showErrors,
  disabled,
}: StoreProductOptionsPickerProps) {
  if (groups.length === 0) return null;

  return (
    <div className="space-y-4" data-testid="store-product-options">
      {groups.map((g) => {
        const selected = value[g.kind];
        const missing = showErrors && g.required && !selected;
        const labelId = `store-option-${g.kind}`;
        return (
          <fieldset key={g.kind} className="space-y-2" aria-describedby={missing ? `${labelId}-error` : undefined}>
            <legend id={labelId} className="text-sm font-medium">
              {g.label}
              {g.required ? (
                <span className="text-destructive" aria-hidden="true"> *</span>
              ) : (
                <span className="ml-1 text-xs font-normal text-muted-foreground">(opcional)</span>
              )}
              {selected && <span className="ml-2 font-normal text-muted-foreground">{selected}</span>}
            </legend>

            {g.values.length <= CHIP_LIMIT ? (
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby={labelId}>
                {g.values.map((v) => {
                  const active = selected === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={disabled}
                      onClick={() => onChange({ ...value, [g.kind]: active && !g.required ? undefined : v })}
                      className={cn(
                        "inline-flex min-h-9 items-center gap-1 rounded-lg border px-3 py-1.5 text-sm transition-colors",
                        active
                          ? "border-primary bg-primary/10 font-medium text-primary"
                          : "border-border hover:border-primary/50",
                        missing && "border-destructive/60",
                      )}
                    >
                      {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      {v}
                    </button>
                  );
                })}
              </div>
            ) : (
              <Select
                value={selected ?? ""}
                disabled={disabled}
                onValueChange={(v) => onChange({ ...value, [g.kind]: v || undefined })}
              >
                <SelectTrigger aria-labelledby={labelId} className={cn(missing && "border-destructive/60")}>
                  <SelectValue placeholder={`Escolher ${g.label.toLowerCase()}`} />
                </SelectTrigger>
                <SelectContent>
                  {g.values.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {missing && (
              <p id={`${labelId}-error`} className="text-xs text-destructive">
                Escolha {g.label.toLowerCase()} para continuar.
              </p>
            )}
          </fieldset>
        );
      })}
    </div>
  );
}
