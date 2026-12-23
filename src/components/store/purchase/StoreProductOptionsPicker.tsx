import { Check } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatOptionDelta, type StoreOptionGroup, type StoreOptionValue } from "@/lib/store/productOptions";

/** Escolha na ficha: id do grupo → texto do valor. */
export type OptionSelection = Partial<Record<string, string>>;

interface StoreProductOptionsPickerProps {
  groups: StoreOptionGroup[];
  value: OptionSelection;
  onChange: (next: OptionSelection) => void;
  /** Mostra os avisos das escolhas obrigatórias em falta (depois de tentar adicionar). */
  showErrors?: boolean | undefined;
  disabled?: boolean | undefined;
  currency?: string | undefined;
}

/** Até este número de valores mostram-se botões; acima, uma lista. */
const CHIP_LIMIT = 8;

const AVAILABILITY_HINT: Record<string, string> = {
  quick_delivery: "Entrega rápida",
  made_to_order: "Por encomenda",
  in_stock: "Em stock",
};

function valueText(v: StoreOptionValue, currency?: string): string {
  const parts = [v.label];
  const delta = formatOptionDelta(v.priceDelta, currency);
  if (delta) parts.push(`(${delta})`);
  return parts.join(" ");
}

function valueHint(v: StoreOptionValue): string | null {
  if (!v.availability) return null;
  if (v.availability.mode === "unavailable") return "Indisponível";
  const base = AVAILABILITY_HINT[v.availability.mode];
  return v.availability.leadTime ? `${base}: ${v.availability.leadTime}` : base ?? null;
}

/** Escolhas configuradas no produto, junto à zona de compra. Mostra o acréscimo e a disponibilidade de cada valor. */
export function StoreProductOptionsPicker({
  groups,
  value,
  onChange,
  showErrors,
  disabled,
  currency,
}: StoreProductOptionsPickerProps) {
  if (groups.length === 0) return null;

  return (
    <div className="space-y-4" data-testid="store-product-options">
      {groups.map((g) => {
        const selected = value[g.id];
        const missing = showErrors && g.required && !selected;
        const labelId = `store-option-${g.id}`;
        return (
          <fieldset key={g.id} className="space-y-2" aria-describedby={missing ? `${labelId}-error` : undefined}>
            <legend id={labelId} className="text-sm font-medium">
              {g.label}
              {g.required ? (
                <span className="text-destructive" aria-hidden="true"> *</span>
              ) : (
                <span className="ml-1 text-xs font-normal text-muted-foreground">(opcional)</span>
              )}
              {selected && <span className="ml-2 font-normal text-muted-foreground">{selected}</span>}
            </legend>
            {g.includedInBasePrice && (
              <p className="text-xs text-muted-foreground" data-testid={`store-option-included-${g.id}`}>
                Incluído no preço base.
              </p>
            )}

            {g.values.length <= CHIP_LIMIT ? (
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby={labelId}>
                {g.values.map((v) => {
                  const active = selected === v.label;
                  const blocked = v.availability?.mode === "unavailable";
                  const hint = valueHint(v);
                  return (
                    <button
                      key={v.label}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={disabled || blocked}
                      title={hint ?? undefined}
                      onClick={() => onChange({ ...value, [g.id]: active && !g.required ? undefined : v.label })}
                      className={cn(
                        "inline-flex min-h-9 flex-col items-start rounded-lg border px-3 py-1.5 text-left text-sm transition-colors",
                        active
                          ? "border-primary bg-primary/10 font-medium text-primary"
                          : "border-border hover:border-primary/50",
                        blocked && "cursor-not-allowed opacity-50 line-through",
                        missing && "border-destructive/60",
                      )}
                    >
                      <span className="inline-flex items-center gap-1">
                        {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {valueText(v, currency)}
                      </span>
                      {hint && <span className="text-[11px] font-normal text-muted-foreground">{hint}</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <Select
                value={selected ?? ""}
                disabled={disabled}
                onValueChange={(v) => onChange({ ...value, [g.id]: v || undefined })}
              >
                <SelectTrigger aria-labelledby={labelId} className={cn(missing && "border-destructive/60")}>
                  <SelectValue placeholder={`Escolher ${g.label.toLowerCase()}`} />
                </SelectTrigger>
                <SelectContent>
                  {g.values.map((v) => {
                    const hint = valueHint(v);
                    return (
                      <SelectItem key={v.label} value={v.label} disabled={v.availability?.mode === "unavailable"}>
                        {valueText(v, currency)}
                        {hint ? ` · ${hint}` : ""}
                      </SelectItem>
                    );
                  })}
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
