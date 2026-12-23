import {
  buildCategoryTree,
  type CategoryLike,
  type CategoryTreeNode,
} from "./categoryOptions";

/** Produto reduzido ao que a contagem precisa (products.category é o nome da categoria ligada). */
export interface CountableProduct {
  category: string | null;
  status: string | null;
}

export interface CategoryProductCount {
  /** Produtos ativos da categoria e das suas subcategorias (os que a lista de produtos mostra). */
  active: number;
  /** Todos os produtos da categoria e das subcategorias, incluindo inativos, rascunhos e arquivados. */
  total: number;
  /** Só os produtos ligados diretamente a esta categoria, em qualquer estado (aviso ao eliminar). */
  ownTotal: number;
}

/** Contagens por id de categoria; cada categoria soma as subcategorias de todos os níveis. */
export function countProductsByCategory(
  categories: CategoryLike[],
  products: CountableProduct[],
): Map<string, CategoryProductCount> {
  const own = new Map<string, { active: number; total: number }>();
  for (const p of products) {
    const name = p.category?.trim();
    if (!name) continue;
    const c = own.get(name) ?? { active: 0, total: 0 };
    c.total += 1;
    if (p.status === "active") c.active += 1;
    own.set(name, c);
  }

  const out = new Map<string, CategoryProductCount>();
  const walk = (node: CategoryTreeNode): CategoryProductCount => {
    const mine = own.get(node.name) ?? { active: 0, total: 0 };
    const count: CategoryProductCount = {
      active: mine.active,
      total: mine.total,
      ownTotal: mine.total,
    };
    for (const child of node.children) {
      const c = walk(child);
      count.active += c.active;
      count.total += c.total;
    }
    out.set(node.id, count);
    return count;
  };
  buildCategoryTree(categories).forEach(walk);
  return out;
}

/** Nomes da categoria e de todas as suas subcategorias (para ler os produtos do ramo). */
export function categoryBranchNames(
  categories: CategoryLike[],
  categoryId: string,
): string[] {
  const find = (nodes: CategoryTreeNode[]): CategoryTreeNode | null => {
    for (const n of nodes) {
      if (n.id === categoryId) return n;
      const hit = find(n.children);
      if (hit) return hit;
    }
    return null;
  };
  const names: string[] = [];
  const collect = (n: CategoryTreeNode) => {
    names.push(n.name);
    n.children.forEach(collect);
  };
  const root = find(buildCategoryTree(categories));
  if (root) collect(root);
  return names;
}
