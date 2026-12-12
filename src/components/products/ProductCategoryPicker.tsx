import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useProductCategoriesList } from "@/hooks/useProductCategories";
import { buildCategoryOptions } from "@/lib/products/categoryOptions";

interface ProductCategoryPickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

/**
 * Escolha da categoria do produto entre as categorias existentes do workspace
 * (Produtos → Categorias). Não aceita texto livre, para não criar categorias
 * duplicadas por erros de escrita.
 */
export function ProductCategoryPicker({ id, value, onChange, disabled }: ProductCategoryPickerProps) {
  const [open, setOpen] = useState(false);
  const { data: categories = [], isLoading } = useProductCategoriesList();
  const options = useMemo(() => buildCategoryOptions(categories, value), [categories, value]);
  const selected = options.find((o) => o.value.toLowerCase() === value.trim().toLowerCase());

  return (
    <div className="space-y-1">
      <Popover open={open} onOpenChange={setOpen} modal={true}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className="w-full justify-between font-normal"
          >
            <span className={cn("truncate", !selected && "text-muted-foreground")}>
              {selected ? selected.label : isLoading ? "A carregar categorias…" : "Escolher categoria"}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-[280px] p-0" align="start">
          <Command>
            <CommandInput placeholder="Pesquisar categorias…" />
            <CommandList>
              <CommandEmpty>
                Nenhuma categoria encontrada. Crie-a em Produtos → Categorias.
              </CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="__sem_categoria__ sem categoria"
                  onSelect={() => {
                    onChange("");
                    setOpen(false);
                  }}
                >
                  <Check className={cn("mr-2 h-4 w-4", !value ? "opacity-100" : "opacity-0")} />
                  <span className="text-muted-foreground">Sem categoria</span>
                </CommandItem>
                {options.map((o) => (
                  <CommandItem
                    key={`${o.label}|${o.missing ? "missing" : ""}`}
                    value={o.label}
                    onSelect={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                  >
                    <Check className={cn("mr-2 h-4 w-4", selected?.label === o.label ? "opacity-100" : "opacity-0")} />
                    <span className={cn("truncate", o.inactive && "text-muted-foreground")}>{o.label}</span>
                    {o.missing && <span className="ml-auto pl-2 text-xs text-amber-600">não existe</span>}
                    {o.inactive && <span className="ml-auto pl-2 text-xs text-muted-foreground">inativa</span>}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {selected?.missing && (
        <p className="flex items-center gap-1 text-xs text-amber-600">
          <AlertTriangle className="h-3 w-3" />
          «{selected.value}» não existe em Produtos → Categorias. Escolha uma categoria existente.
        </p>
      )}
    </div>
  );
}
