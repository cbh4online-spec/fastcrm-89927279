/**
 * Opções do campo «Categoria» da ficha do produto.
 *
 * products.category é texto e o gatilho resolve_store_category_id liga-o a
 * product_categories pelo nome (sem distinguir maiúsculas). Texto livre com erros
 * criava categorias novas (duplicados na loja); por isso a ficha só deixa escolher
 * categorias existentes. O valor gravado continua a ser o nome da categoria.
 */
export interface CategoryLike {
  id: string;
  name: string;
  parent_id?: string | null;
  is_active?: boolean | null;
  position?: number | null;
}

export interface CategoryOption {
  /** Nome gravado em products.category. */
  value: string;
  /** Caminho mostrado ao utilizador, ex.: «Mobiliário › Sofás». */
  label: string;
  depth: number;
  /** Valor atual do produto que não corresponde a nenhuma categoria existente. */
  missing?: boolean;
  inactive?: boolean;
}

const norm = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();

/** Lista ordenada em árvore (mães antes das filhas), com o caminho completo como rótulo. */
export function buildCategoryOptions(categories: CategoryLike[], currentValue?: string | null): CategoryOption[] {
  const byParent = new Map<string | null, CategoryLike[]>();
  const ids = new Set(categories.map((c) => c.id));
  for (const c of categories) {
    // Mãe inexistente (apagada ou de outro workspace) → trata como topo
    const parent = c.parent_id && ids.has(c.parent_id) ? c.parent_id : null;
    if (!byParent.has(parent)) byParent.set(parent, []);
    byParent.get(parent)!.push(c);
  }
  const sortFn = (a: CategoryLike, b: CategoryLike) =>
    (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name, "pt");

  const out: CategoryOption[] = [];
  const seen = new Set<string>();
  const walk = (parent: string | null, path: string[], depth: number) => {
    for (const c of [...(byParent.get(parent) ?? [])].sort(sortFn)) {
      if (seen.has(c.id)) continue; // proteção contra ciclos
      seen.add(c.id);
      const labelPath = [...path, c.name.trim()];
      out.push({
        value: c.name.trim(),
        label: labelPath.join(" › "),
        depth,
        inactive: c.is_active === false || undefined,
      });
      walk(c.id, labelPath, depth + 1);
    }
  };
  walk(null, [], 0);
  // Categorias presas num ciclo de mães (dados inconsistentes) continuam escolhíveis
  for (const c of [...categories].sort(sortFn)) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    out.push({ value: c.name.trim(), label: c.name.trim(), depth: 0, inactive: c.is_active === false || undefined });
  }

  const current = (currentValue ?? "").trim();
  if (current && !out.some((o) => norm(o.value) === norm(current))) {
    out.unshift({ value: current, label: current, depth: 0, missing: true });
  }
  return out;
}

/**
 * Devolve o nome canónico da categoria existente que corresponde a `name`
 * (sem distinguir maiúsculas/espaços), ou null. Usado para sugestões da IA:
 * nunca se aceita uma categoria que não exista.
 */
export function matchExistingCategory(name: string | null | undefined, categories: CategoryLike[]): string | null {
  const n = norm(name);
  if (!n) return null;
  const hit = categories.find((c) => norm(c.name) === n);
  return hit ? hit.name.trim() : null;
}
