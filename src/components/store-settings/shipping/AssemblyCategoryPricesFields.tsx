import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ASSEMBLY_ON_REQUEST_LABEL, parseAssemblyPrice, parseAssemblyPricing } from "@/lib/store/storeAssembly";

interface Props {
  value: unknown;
  categories: Array<{ id: string; name: string }>;
  onChange: (next: { by_category: Record<string, number> }) => void;
}

/**
 * Preços de montagem por categoria desta loja (c/ IVA). Valem também nas subcategorias.
 * O preço na ficha do produto tem prioridade. Nada é preenchido por omissão.
 */
export function AssemblyCategoryPricesFields({ value, categories, onChange }: Props) {
  const { byCategory } = parseAssemblyPricing(value);
  // Valores em edição (texto) para não perder o que se escreve antes de ser um preço válido
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState("");
  const ids = [...new Set([...Object.keys(byCategory), ...Object.keys(drafts)])];
  const nameOf = (id: string) => categories.find((c) => c.id === id)?.name ?? "Categoria removida";
  const available = categories.filter((c) => !ids.includes(c.id));

  const commit = (nextDrafts: Record<string, string>) => {
    const out: Record<string, number> = {};
    for (const id of Object.keys(nextDrafts)) {
      const p = parseAssemblyPrice(nextDrafts[id]);
      if (p !== null) out[id] = p;
    }
    onChange({ by_category: out });
  };
  const current = (): Record<string, string> => {
    const base: Record<string, string> = {};
    for (const id of ids) base[id] = drafts[id] ?? (byCategory[id] !== undefined ? String(byCategory[id]) : "");
    return base;
  };

  return (
    <div className="space-y-2" data-testid="assembly-category-prices">
      <Label>Preço da montagem por categoria (€, c/ IVA)</Label>
      <p className="text-xs text-muted-foreground">
        Vale para os produtos da categoria e das subcategorias, exceto os que têm preço de montagem na ficha.
        Sem preço, o checkout mostra «{ASSEMBLY_ON_REQUEST_LABEL}» e não cobra nada.
      </p>
      {ids.map((id) => (
        <div key={id} className="flex items-center gap-2 text-sm">
          <span className="flex-1 truncate">{nameOf(id)}</span>
          <Input
            type="number"
            step="0.01"
            min="0"
            className="w-28"
            aria-label={`Preço da montagem para ${nameOf(id)}`}
            value={drafts[id] ?? (byCategory[id] !== undefined ? String(byCategory[id]) : "")}
            onChange={(e) => {
              const next = { ...current(), [id]: e.target.value };
              setDrafts(next);
              commit(next);
            }}
            placeholder="Sob orçamento"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            aria-label={`Remover ${nameOf(id)}`}
            onClick={() => {
              const next = current();
              delete next[id];
              setDrafts(next);
              commit(next);
            }}
          >
            <Trash2 className="h-3 w-3 text-destructive" />
          </Button>
        </div>
      ))}
      {available.length > 0 && (
        <div className="flex items-center gap-2">
          <Select value={adding} onValueChange={setAdding}>
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="Escolher categoria" />
            </SelectTrigger>
            <SelectContent>
              {available.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!adding}
            onClick={() => {
              setDrafts({ ...current(), [adding]: "" });
              setAdding("");
            }}
          >
            <Plus className="h-3 w-3 mr-1" /> Categoria
          </Button>
        </div>
      )}
    </div>
  );
}
