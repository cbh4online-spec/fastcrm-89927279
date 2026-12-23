import { useMemo } from "react";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProductCategoriesList } from "@/hooks/useProductCategories";
import {
  buildCategoryTree,
  findUniqueCategoryByName,
  type CategoryTreeNode,
} from "@/lib/products/categoryOptions";
import { compareCategoryNames } from "@/lib/products/categoryMove";

interface ProductCategoryPickerProps {
  id?: string | undefined;
  /** Nome da categoria (products.category). */
  value: string;
  /** Categoria ligada (products.store_category_id), quando conhecida. */
  categoryId?: string | null | undefined;
  onChange: (name: string, categoryId: string | null) => void;
  disabled?: boolean | undefined;
}

const SELECT_CLASS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background " +
  "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

function levelLabel(level: number): string {
  if (level === 0) return "Categoria principal";
  if (level === 1) return "Subcategoria";
  return `Subcategoria (nível ${level + 1})`;
}

/** Caminho da raiz até ao nó (inclusive). */
function chainTo(byId: Map<string, { node: CategoryTreeNode; parent: string | null }>, id: string | null): CategoryTreeNode[] {
  const out: CategoryTreeNode[] = [];
  let cur = id;
  let guard = 0;
  while (cur && guard++ < 100) {
    const entry = byId.get(cur);
    if (!entry) break;
    out.unshift(entry.node);
    cur = entry.parent;
  }
  return out;
}

/**
 * Categoria do produto escolhida em campos em cascata sobre a árvore central
 * (Produtos → Categorias): categoria principal, depois subcategoria, e mais níveis enquanto
 * a categoria escolhida tiver filhas. Um produto tem UMA categoria (a mais funda escolhida).
 * Não aceita texto livre nem cria categorias.
 */
export function ProductCategoryPicker({ id, value, categoryId, onChange, disabled }: ProductCategoryPickerProps) {
  const { data: categories = [], isLoading } = useProductCategoriesList();

  // Inativas não aparecem na seleção (regra de «Ativa no FastCRM»), exceto a já escolhida e as suas superiores
  const pickable = useMemo(() => {
    const keep = new Set<string>();
    const parentOf = new Map(categories.map((c) => [c.id, c.parent_id ?? null]));
    let cur: string | null = categoryId ?? null;
    let guard = 0;
    while (cur && guard++ < 100) {
      keep.add(cur);
      cur = parentOf.get(cur) ?? null;
    }
    return categories.filter((c) => c.is_active !== false || keep.has(c.id));
  }, [categories, categoryId]);

  const tree = useMemo(() => buildCategoryTree(pickable), [pickable]);
  const byId = useMemo(() => {
    const m = new Map<string, { node: CategoryTreeNode; parent: string | null }>();
    const walk = (ns: CategoryTreeNode[], parent: string | null) =>
      ns.forEach((n) => {
        m.set(n.id, { node: n, parent });
        walk(n.children, n.id);
      });
    walk(tree, null);
    return m;
  }, [tree]);

  // Categoria escolhida: pelo id; sem id (produto antigo), só se o nome corresponder a UMA categoria
  const selectedId =
    (categoryId && byId.has(categoryId) ? categoryId : null) ??
    findUniqueCategoryByName(value, pickable)?.id ??
    null;
  const chain = useMemo(() => chainTo(byId, selectedId), [byId, selectedId]);
  const missing = !!value.trim() && !selectedId;

  // Um campo por nível: o primeiro com as categorias principais; cada escolha com filhas abre o seguinte.
  // Nos seletores: ordem alfabética (sem maiúsculas/acentos). A ordem da loja (position) não muda.
  const alpha = (ns: CategoryTreeNode[]) => [...ns].sort((a, b) => compareCategoryNames(a.name, b.name));
  const levels: { options: CategoryTreeNode[]; chosen: CategoryTreeNode | undefined }[] = [
    { options: alpha(tree), chosen: chain[0] },
  ];
  for (let i = 0; i < chain.length; i++) {
    if (chain[i]!.children.length === 0) break;
    levels.push({ options: alpha(chain[i]!.children), chosen: chain[i + 1] });
  }

  const pick = (level: number, nextId: string) => {
    if (nextId) {
      const node = byId.get(nextId)?.node;
      if (node) onChange(node.name, node.id);
      return;
    }
    // «Sem subcategoria»: fica a categoria do nível acima; no primeiro nível, sem categoria
    const parent = level > 0 ? chain[level - 1] : undefined;
    if (parent) onChange(parent.name, parent.id);
    else onChange("", null);
  };

  if (!isLoading && categories.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Ainda não há categorias. Crie-as em Produtos → Categorias.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {levels.map((lvl, i) => (
        <div key={i} className={cn(i > 0 && "pl-3 border-l-2 border-muted")}>
          {i > 0 && <span className="mb-1 block text-xs text-muted-foreground">{levelLabel(i)}</span>}
          <select
            id={i === 0 ? id : undefined}
            aria-label={levelLabel(i)}
            className={SELECT_CLASS}
            disabled={disabled || isLoading}
            value={lvl.chosen?.id ?? ""}
            onChange={(e) => pick(i, e.target.value)}
          >
            <option value="">
              {i === 0 ? (isLoading ? "A carregar categorias…" : "Sem categoria") : "Sem subcategoria"}
            </option>
            {lvl.options.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
                {n.inactive ? " (inativa)" : ""}
              </option>
            ))}
          </select>
        </div>
      ))}
      {chain.length > 1 && (
        <p className="text-xs text-muted-foreground" data-testid="category-path">
          {chain.map((n) => n.name).join(" › ")}
        </p>
      )}
      {missing && (
        <p className="flex items-center gap-1 text-xs text-amber-600">
          <AlertTriangle className="h-3 w-3" />
          «{value.trim()}» não corresponde a uma única categoria existente. Escolha a categoria nos campos acima.
        </p>
      )}
    </div>
  );
}
