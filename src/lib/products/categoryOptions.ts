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
  parent_id?: string | null | undefined;
  is_active?: boolean | null | undefined;
  position?: number | null | undefined;
}

export interface CategoryOption {
  /** Nome gravado em products.category. */
  value: string;
  /** Caminho mostrado ao utilizador, ex.: «Mobiliário › Sofás». */
  label: string;
  depth: number;
  /** Valor atual do produto que não corresponde a nenhuma categoria existente. */
  missing?: boolean | undefined;
  inactive?: boolean | undefined;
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

/**
 * Categoria existente com este nome, só quando há UMA correspondência exata
 * (sem maiúsculas/espaços). Nome repetido em vários ramos → null: não se adivinha.
 */
export function findUniqueCategoryByName<T extends CategoryLike>(
  name: string | null | undefined,
  categories: T[],
): T | null {
  const n = norm(name);
  if (!n) return null;
  const hits = categories.filter((c) => norm(c.name) === n);
  return hits.length === 1 ? hits[0]! : null;
}

export interface CategoryTreeNode {
  id: string;
  name: string;
  /** Caminho completo, ex.: «Mobiliário › Sofás». */
  path: string;
  depth: number;
  inactive?: boolean | undefined;
  children: CategoryTreeNode[];
}

/** Árvore (mães antes das filhas, por posição e nome); categorias presas num ciclo ficam no topo. */
export function buildCategoryTree(categories: CategoryLike[]): CategoryTreeNode[] {
  const ids = new Set(categories.map((c) => c.id));
  const byParent = new Map<string | null, CategoryLike[]>();
  for (const c of categories) {
    const parent = c.parent_id && ids.has(c.parent_id) ? c.parent_id : null;
    if (!byParent.has(parent)) byParent.set(parent, []);
    byParent.get(parent)!.push(c);
  }
  const sortFn = (a: CategoryLike, b: CategoryLike) =>
    (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name, "pt");
  const seen = new Set<string>();
  const build = (c: CategoryLike, path: string[], depth: number): CategoryTreeNode => {
    seen.add(c.id);
    const p = [...path, c.name.trim()];
    const kids = [...(byParent.get(c.id) ?? [])].sort(sortFn).filter((k) => !seen.has(k.id));
    return {
      id: c.id,
      name: c.name.trim(),
      path: p.join(" › "),
      depth,
      ...(c.is_active === false ? { inactive: true } : {}),
      children: kids.map((k) => build(k, p, depth + 1)),
    };
  };
  const roots = [...(byParent.get(null) ?? [])].sort(sortFn).map((c) => build(c, [], 0));
  for (const c of [...categories].sort(sortFn)) if (!seen.has(c.id)) roots.push(build(c, [], 0));
  return roots;
}

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * Pesquisa na árvore (sem acentos nem maiúsculas). Devolve os ids a mostrar
 * (correspondências + categorias acima delas) e os ids a expandir para as ver.
 * Pesquisa vazia → null (mostra tudo, expansão manual).
 */
export function searchCategoryTree(
  tree: CategoryTreeNode[],
  query: string,
): { show: Set<string>; expand: Set<string> } | null {
  const q = fold(query);
  if (!q) return null;
  const show = new Set<string>();
  const expand = new Set<string>();
  const walk = (n: CategoryTreeNode, ancestors: string[]): boolean => {
    const self = fold(n.name).includes(q);
    let below = false;
    for (const c of n.children) if (walk(c, [...ancestors, n.id])) below = true;
    if (self || below) {
      show.add(n.id);
      if (below) expand.add(n.id);
      // Mostrar uma categoria encontrada inclui as suas subcategorias (para escolher dentro dela)
      if (self) for (const c of n.children) markAll(c);
    }
    return self || below;
  };
  const markAll = (n: CategoryTreeNode) => {
    show.add(n.id);
    n.children.forEach(markAll);
  };
  tree.forEach((n) => walk(n, []));
  return { show, expand };
}

/** Ids das categorias acima de `id` (para abrir a árvore na categoria escolhida). */
export function ancestorIds(tree: CategoryTreeNode[], id: string | null | undefined): string[] {
  if (!id) return [];
  const path: string[] = [];
  const find = (nodes: CategoryTreeNode[]): boolean => {
    for (const n of nodes) {
      if (n.id === id) return true;
      path.push(n.id);
      if (find(n.children)) return true;
      path.pop();
    }
    return false;
  };
  return find(tree) ? path : [];
}

/**
 * Categorias que podem ser superiores de `selfId`: todas menos a própria e as suas
 * subcategorias (evitaria um ciclo; a base de dados também o recusa — migração 0246).
 */
export function eligibleParentOptions(
  categories: CategoryLike[],
  selfId?: string | null,
): { id: string; path: string; depth: number }[] {
  const flat: { id: string; path: string; depth: number }[] = [];
  const walk = (nodes: CategoryTreeNode[]) =>
    nodes.forEach((n) => {
      if (selfId && n.id === selfId) return; // a própria e tudo abaixo dela fica de fora
      flat.push({ id: n.id, path: n.path, depth: n.depth });
      walk(n.children);
    });
  walk(buildCategoryTree(categories));
  return flat;
}
