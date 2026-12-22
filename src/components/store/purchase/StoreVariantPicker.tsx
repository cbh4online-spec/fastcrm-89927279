import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatOptionDelta,
  roundMoney,
  type StoreOptionGroup,
} from "@/lib/store/productOptions";
import {
  variantAttributes,
  variantChoices,
  type StoreVariantRow,
  type VariantAxis,
} from "@/lib/store/productVariants";

interface Props {
  axes: VariantAxis[];
  variants: ReadonlyArray<StoreVariantRow>;
  /** Grupo das variantes já com o acréscimo e a disponibilidade de cada uma (withVariantOptions). */
  group: StoreOptionGroup;
  value: string | undefined;
  onChange: (variantId: string | undefined) => void;
  showErrors?: boolean | undefined;
  disabled?: boolean | undefined;
  currency?: string | undefined;
}

const same = (a: string | undefined, b: string | undefined) =>
  a !== undefined &&
  b !== undefined &&
  a.toLocaleLowerCase("pt-PT") === b.toLocaleLowerCase("pt-PT");

/** Uma escolha por atributo (Cor, Tamanho); a combinação das escolhas é a variante. */
export function StoreVariantPicker({
  axes,
  variants,
  group,
  value,
  onChange,
  showErrors,
  disabled,
  currency,
}: Props) {
  const [chosen, setChosen] = useState<Record<string, string>>({});

  const rows = useMemo(
    () =>
      variantChoices(variants).map(({ label, variant }) => {
        const option = group.values.find((v) => same(v.label, label));
        return {
          id: variant.id,
          attributes: Object.fromEntries(variantAttributes(variant)) as Record<
            string,
            string
          >,
          delta: option?.priceDelta ?? 0,
          available: !!option && option.availability?.mode !== "unavailable",
        };
      }),
    [variants, group],
  );

  // A escolha confirmada (ou limpa) no ecrã principal manda; uma escolha a meio fica só aqui
  useEffect(() => {
    if (!value) return;
    const row = rows.find((r) => r.id === value);
    if (row) setChosen(row.attributes);
  }, [value, rows]);

  const matches = (selection: Record<string, string>, except?: string) =>
    rows.filter((r) =>
      axes.every(
        (a) =>
          a.name === except ||
          !selection[a.name] ||
          same(r.attributes[a.name], selection[a.name]),
      ),
    );

  const pick = (axis: string, label: string) => {
    let next: Record<string, string> = { ...chosen, [axis]: label };
    // Sem essa combinação à venda, fica a escolha nova e as outras voltam a ser pedidas
    if (!matches(next).some((r) => r.available)) next = { [axis]: label };
    // Atributos em que só resta um valor possível não precisam de ser perguntados
    for (const a of axes) {
      if (!next[a.name] && a.values.length === 1) next[a.name] = a.values[0]!;
    }
    setChosen(next);
    const complete = axes.every((a) => next[a.name]);
    onChange(complete ? matches(next).find((r) => r.available)?.id : undefined);
  };

  return (
    <div className="space-y-4" data-testid="store-variant-picker">
      {axes.map((axis, i) => {
        const selected = chosen[axis.name];
        const missing = !!showErrors && !selected;
        // Com várias escolhas, cada valor mostra só a diferença para o mais barato da mesma linha:
        // o mesmo acréscimo não aparece repetido em «Cor» e em «Tamanho»
        const deltaOf = (label: string) => {
          const deltas = new Set(
            matches(chosen, axis.name)
              .filter(
                (r) => r.available && same(r.attributes[axis.name], label),
              )
              .map((r) => r.delta),
          );
          return deltas.size === 1 ? [...deltas][0]! : null;
        };
        const known = axis.values.map(deltaOf).filter((d) => d !== null);
        const reference =
          axes.length === 1 || known.length === 0 ? 0 : Math.min(...known);
        const labelId = `store-variant-${group.id}-${i}`;
        return (
          <fieldset
            key={axis.name}
            className="space-y-2"
            aria-describedby={missing ? `${labelId}-error` : undefined}
          >
            <legend id={labelId} className="text-sm font-medium">
              {axis.name}
              <span className="text-destructive" aria-hidden="true">
                {" "}
                *
              </span>
              {selected && (
                <span className="ml-2 font-normal text-muted-foreground">
                  {selected}
                </span>
              )}
            </legend>
            <div
              className="flex flex-wrap gap-2"
              role="radiogroup"
              aria-labelledby={labelId}
            >
              {axis.values.map((label) => {
                const active = same(selected, label);
                const sellable = rows.some(
                  (r) => r.available && same(r.attributes[axis.name], label),
                );
                const fitting = matches(chosen, axis.name).filter(
                  (r) => r.available && same(r.attributes[axis.name], label),
                );
                const own = deltaOf(label);
                const delta =
                  own === null
                    ? ""
                    : formatOptionDelta(roundMoney(own - reference), currency);
                const hint = !sellable
                  ? "Indisponível"
                  : fitting.length === 0
                    ? "Indisponível nesta combinação"
                    : null;
                return (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={disabled || !sellable}
                    title={hint ?? undefined}
                    onClick={() => pick(axis.name, label)}
                    className={cn(
                      "inline-flex min-h-9 items-center gap-1 rounded-lg border px-3 py-1.5 text-left text-sm transition-colors",
                      active
                        ? "border-primary bg-primary/10 font-medium text-primary"
                        : "border-border hover:border-primary/50",
                      !sellable && "cursor-not-allowed line-through opacity-50",
                      sellable &&
                        fitting.length === 0 &&
                        "border-dashed text-muted-foreground",
                      missing && "border-destructive/60",
                    )}
                  >
                    {active && (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {label}
                    {delta && (
                      <span className="text-xs font-normal text-muted-foreground">
                        ({delta})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {missing && (
              <p id={`${labelId}-error`} className="text-xs text-destructive">
                Escolha {axis.name.toLowerCase()} para continuar.
              </p>
            )}
          </fieldset>
        );
      })}
    </div>
  );
}
