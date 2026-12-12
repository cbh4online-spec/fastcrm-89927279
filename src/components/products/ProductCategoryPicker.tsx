import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronDown, ChevronRight, ChevronsUpDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useProductCategoriesList } from "@/hooks/useProductCategories";
import {
  ancestorIds,
  buildCategoryTree,
  findUniqueCategoryByName,
  searchCategoryTree,
  type CategoryTreeNode,
} from "@/lib/products/categoryOptions";

interface ProductCategoryPickerProps {
  id?: string;
  /** Nome da categoria (products.category). */
  value: string;
  /** Categoria ligada (products.store_category_id), quando conhecida. */
  categoryId?: string | null;
  onChange: (name: string, categoryId: string | null) => void;
  disabled?: boolean;
}

/**
 * Categoria do produto escolhida na árvore de categorias e subcategorias existentes
 * (Produtos → Categorias), com pesquisa e caixas de seleção. Um produto tem UMA categoria:
 * marcar outra caixa substitui a anterior. Não aceita texto livre.
 */
export function ProductCategoryPicker({ id, value, categoryId, onChange, disabled }: ProductCategoryPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const { data: categories = [], isLoading } = useProductCategoriesList();

  // Inativas não aparecem na seleção (regra de «Ativa no FastCRM»), exceto a já escolhida
  const pickable = useMemo(
    () => categories.filter((c) => c.is_active !== false || c.id === categoryId),
    [categories, categoryId],
  );
  const tree = useMemo(() => buildCategoryTree(pickable), [pickable]);
  const byId = useMemo(() => {
    const m = new Map<string, CategoryTreeNode>();
    const walk = (ns: CategoryTreeNode[]) => ns.forEach((n) => (m.set(n.id, n), walk(n.children)));
    walk(tree);
    return m;
  }, [tree]);

  // Categoria escolhida: pelo id; sem id (produto antigo), só se o nome corresponder a UMA categoria
  const selectedId =
    (categoryId && byId.has(categoryId) ? categoryId : null) ??
    findUniqueCategoryByName(value, pickable)?.id ??
    null;
  const selected = selectedId ? byId.get(selectedId) : undefined;
  const missing = !!value.trim() && !selected;

  const search = useMemo(() => searchCategoryTree(tree, query), [tree, query]);

  // Ao abrir, mostra a categoria escolhida dentro da árvore
  useEffect(() => {
    if (open) setExpanded((prev) => new Set([...prev, ...ancestorIds(tree, selectedId)]));
  }, [open, tree, selectedId]);

  const toggleExpand = (nodeId: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });

  const choose = (node: CategoryTreeNode, checked: boolean) => {
    if (checked) onChange(node.name, node.id);
    else onChange("", null);
  };

  const renderNodes = (nodes: CategoryTreeNode[]): JSX.Element[] =>
    nodes
      .filter((n) => !search || search.show.has(n.id))
      .map((n) => {
        const hasKids = n.children.length > 0;
        const isOpen = search ? search.expand.has(n.id) || expanded.has(n.id) : expanded.has(n.id);
        const isChecked = n.id === selectedId;
        return (
          <div key={n.id} role="treeitem" aria-expanded={hasKids ? isOpen : undefined} aria-selected={isChecked}>
            <div
              className={cn("flex items-center gap-1.5 rounded-sm py-1 pr-2 hover:bg-accent", isChecked && "bg-accent/60")}
              style={{ paddingLeft: 4 + n.depth * 16 }}
            >
              {hasKids ? (
                <button
                  type="button"
                  className="flex h-5 w-5 items-center justify-center rounded hover:bg-muted"
                  aria-label={isOpen ? `Fechar ${n.name}` : `Abrir subcategorias de ${n.name}`}
                  onClick={() => toggleExpand(n.id)}
                >
                  {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                </button>
              ) : (
                <span className="w-5" />
              )}
              <Checkbox
                id={`cat-${n.id}`}
                checked={isChecked}
                onCheckedChange={(v) => choose(n, v === true)}
                aria-label={n.path}
              />
              <label
                htmlFor={`cat-${n.id}`}
                className={cn("flex-1 cursor-pointer truncate text-sm", n.inactive && "text-muted-foreground")}
                title={n.path}
              >
                {n.name}
                {hasKids && <span className="ml-1 text-xs text-muted-foreground">({n.children.length})</span>}
              </label>
              {n.inactive && <span className="text-[10px] text-muted-foreground">inativa</span>}
            </div>
            {hasKids && isOpen && <div role="group">{renderNodes(n.children)}</div>}
          </div>
        );
      });

  const rows = renderNodes(tree);

  return (
    <div className="space-y-1">
      <Popover
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setQuery("");
        }}
        modal={true}
      >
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
              {selected ? selected.path : isLoading ? "A carregar categorias…" : "Escolher categoria"}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-0" align="start">
          <div className="flex items-center gap-2 border-b px-3 py-2">
            <Search className="h-4 w-4 shrink-0 opacity-50" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar categorias e subcategorias…"
              className="h-8 border-0 p-0 shadow-none focus-visible:ring-0"
            />
          </div>
          <div className="max-h-72 overflow-y-auto overscroll-contain">
            <div role="tree" aria-label="Categorias" className="p-1">
              {rows.length > 0 ? (
                rows
              ) : (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                  {categories.length === 0
                    ? "Ainda não há categorias. Crie-as em Produtos → Categorias."
                    : "Nenhuma categoria encontrada."}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between border-t px-3 py-2 text-xs text-muted-foreground">
            <span>Um produto tem uma única categoria.</span>
            {selected && (
              <Button type="button" variant="ghost" size="sm" className="h-6 gap-1 px-2 text-xs" onClick={() => onChange("", null)}>
                <X className="h-3 w-3" /> Sem categoria
              </Button>
            )}
          </div>
        </PopoverContent>
      </Popover>
      {missing && (
        <p className="flex items-center gap-1 text-xs text-amber-600">
          <AlertTriangle className="h-3 w-3" />
          «{value.trim()}» não corresponde a uma única categoria existente. Escolha a categoria na lista.
        </p>
      )}
    </div>
  );
}
