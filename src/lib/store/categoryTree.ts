/**
 * Árvore de categorias públicas da loja (product_categories.parent_id).
 * Raízes visíveis = menu; filhos ocultos continuam a resolver links antigos.
 * Visibilidade efetiva (a própria + todas as de cima): visibleCategoryIds.
 */
import { visibleCategoryIds } from "../../../supabase/functions/_shared/storeCategoryVisibility";

export { visibleCategoryIds };
export interface CategoryNode {
  id: string;
  workspace_id: string;
  parent_id: string | null;
  name: string;
  store_visible: boolean;
}

/** IDs da categoria e de todos os descendentes (mesmo workspace, protegido contra ciclos). */
export function descendantIds(nodes: CategoryNode[], rootId: string): string[] {
  const root = nodes.find((n) => n.id === rootId);
  if (!root) return [rootId];
  const children = new Map<string, string[]>();
  for (const n of nodes) {
    if (!n.parent_id || n.workspace_id !== root.workspace_id) continue;
    const list = children.get(n.parent_id) || [];
    list.push(n.id);
    children.set(n.parent_id, list);
  }
  const seen = new Set<string>([rootId]);
  const stack = [rootId];
  while (stack.length) {
    const id = stack.pop()!;
    for (const c of children.get(id) || []) {
      if (!seen.has(c)) {
        seen.add(c);
        stack.push(c);
      }
    }
  }
  return Array.from(seen);
}

/** Raiz de topo de uma categoria (ou a própria, se órfã/ciclo). */
export function rootOf(nodes: CategoryNode[], id: string): string {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let cur = byId.get(id);
  const seen = new Set<string>();
  while (cur?.parent_id && byId.has(cur.parent_id) && !seen.has(cur.id)) {
    seen.add(cur.id);
    cur = byId.get(cur.parent_id);
  }
  return cur?.id ?? id;
}

/**
 * Contagem por raiz visível: cada produto conta uma única vez, na raiz do seu
 * store_category_id. Produtos de outro workspace ou sem categoria são ignorados.
 */
export function countByVisibleRoot(
  nodes: CategoryNode[],
  products: { store_category_id: string | null; workspace_id?: string | undefined }[],
  workspaceId: string,
): Record<string, number> {
  const scoped = nodes.filter((n) => n.workspace_id === workspaceId);
  const ids = new Set(scoped.map((n) => n.id));
  const counts: Record<string, number> = {};
  for (const p of products) {
    if (!p.store_category_id || !ids.has(p.store_category_id)) continue;
    if (p.workspace_id && p.workspace_id !== workspaceId) continue;
    const root = rootOf(scoped, p.store_category_id);
    counts[root] = (counts[root] || 0) + 1;
  }
  return counts;
}

export function visibleRoots<T extends CategoryNode>(nodes: T[], workspaceId: string): T[] {
  return nodes.filter((n) => n.workspace_id === workspaceId && !n.parent_id && n.store_visible);
}

/**
 * Categoria a mostrar num produto nas páginas públicas (cartão, ficha, SEO).
 * - Produto ligado a uma categoria (store_category_id): só mostra se a categoria
 *   estiver visível na loja; enquanto a árvore carrega (`visible` undefined) não mostra.
 * - Produto sem ligação (ex.: C2C, texto sem categoria correspondente): mantém o texto.
 * A publicação do produto nunca é afetada.
 */
export function publicCategoryLabel(
  product: { category?: string | null | undefined; store_category_id?: string | null | undefined },
  visible: Set<string> | undefined,
): string | null {
  const text = product.category?.trim() || null;
  if (!text) return null;
  if (!product.store_category_id) return text;
  if (!visible) return null;
  return visible.has(product.store_category_id) ? text : null;
}

export interface CategoryStoreStatus {
  /** Caminho completo, ex.: «Mobiliário › Sofás». */
  path: string;
  /** Interruptor da própria categoria («Mostrar na loja online»). */
  own: boolean;
  /** Aparece mesmo na loja (a própria e todas as de cima visíveis e ativas). */
  effective: boolean;
  /** Primeira categoria acima que a esconde (oculta ou inativa), se houver. */
  blockedBy?: { name: string; reason: "hidden" | "inactive" } | undefined;
}

/**
 * Estado na loja online para o ecrã Produtos → Categorias (backoffice).
 * Só lê: não altera is_active nem a publicação dos produtos.
 */
export function categoryStoreStatus(
  nodes: Array<CategoryNode & { is_active?: boolean | null | undefined }>,
  workspaceId: string,
): Map<string, CategoryStoreStatus> {
  const scoped = nodes.filter((n) => n.workspace_id === workspaceId);
  const byId = new Map(scoped.map((n) => [n.id, n]));
  const visible = visibleCategoryIds(scoped as never, workspaceId);
  const out = new Map<string, CategoryStoreStatus>();
  for (const n of scoped) {
    const names = [n.name.trim()];
    let blockedBy: CategoryStoreStatus["blockedBy"];
    const seen = new Set([n.id]);
    let cur = n.parent_id ? byId.get(n.parent_id) : undefined;
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      names.unshift(cur.name.trim());
      if (!blockedBy && cur.store_visible === false) blockedBy = { name: cur.name.trim(), reason: "hidden" };
      else if (!blockedBy && cur.is_active === false) blockedBy = { name: cur.name.trim(), reason: "inactive" };
      cur = cur.parent_id ? byId.get(cur.parent_id) : undefined;
    }
    out.set(n.id, {
      path: names.join(" › "),
      own: n.store_visible !== false,
      effective: visible.has(n.id),
      ...(blockedBy ? { blockedBy } : {}),
    });
  }
  return out;
}

/**
 * Contagem por categoria, incluindo descendentes: cada produto conta na sua
 * categoria e em todas as de cima (uma vez em cada). Usado para mostrar
 * subcategorias com o número real de produtos publicados.
 */
export function countByCategoryWithAncestors(
  nodes: CategoryNode[],
  products: { store_category_id: string | null; workspace_id?: string | null | undefined }[],
  workspaceId: string,
): Record<string, number> {
  const scoped = nodes.filter((n) => n.workspace_id === workspaceId);
  const byId = new Map(scoped.map((n) => [n.id, n]));
  const counts: Record<string, number> = {};
  for (const p of products) {
    if (!p.store_category_id || !byId.has(p.store_category_id)) continue;
    if (p.workspace_id && p.workspace_id !== workspaceId) continue;
    const seen = new Set<string>();
    let cur = byId.get(p.store_category_id);
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      counts[cur.id] = (counts[cur.id] || 0) + 1;
      cur = cur.parent_id ? byId.get(cur.parent_id) : undefined;
    }
  }
  return counts;
}

/** Categoria do menu da loja com as subcategorias visíveis (só as que têm produtos). */
export interface MenuCategory {
  id: string;
  parent_id?: string | null | undefined;
  name: string;
  product_count?: number | undefined;
  children?: MenuCategory[] | undefined;
}

/**
 * Procura uma categoria (raiz ou subcategoria, a qualquer profundidade) no menu
 * e devolve também o caminho desde a raiz (para migalhas e chips).
 */
export function findMenuCategory<T extends MenuCategory>(
  categories: T[],
  id: string | null | undefined,
): { category: T; path: T[] } | null {
  if (!id) return null;
  const walk = (list: T[], path: T[]): { category: T; path: T[] } | null => {
    for (const c of list) {
      if (c.id === id) return { category: c, path: [...path, c] };
      const hit = c.children?.length ? walk(c.children as T[], [...path, c]) : null;
      if (hit) return hit;
    }
    return null;
  };
  return walk(categories, []);
}

/**
 * Subcategorias visíveis de um nó, ordenadas (posição, depois nome), com contagem
 * e sem as vazias. Recursivo: netos ficam em `children` dos filhos.
 */
export function visibleChildren<T extends CategoryNode & { position?: number | null | undefined }>(
  nodes: T[],
  parentId: string,
  counts: Record<string, number>,
  visible: Set<string>,
  depth = 0,
): Array<T & { product_count: number; children: unknown[] }> {
  if (depth > 4) return [];
  return nodes
    .filter((n) => n.parent_id === parentId && visible.has(n.id) && (counts[n.id] || 0) > 0)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name, "pt"))
    .map((n) => ({
      ...n,
      product_count: counts[n.id] || 0,
      children: visibleChildren(nodes, n.id, counts, visible, depth + 1),
    }));
}
