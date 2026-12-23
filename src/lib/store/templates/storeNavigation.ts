/**
 * Navegação por divisões e subcategorias para os templates da loja.
 *
 * Usa a regra única de visibilidade do PR das categorias (`visibleCategoryIds`):
 * uma categoria só aparece se ela e todas as de cima estiverem ativas e com
 * «Mostrar na loja online», no mesmo workspace. Uma divisão (raiz) oculta
 * esconde as suas subcategorias. Ids escolhidos na configuração que estejam
 * ocultos, inativos ou pertençam a outro workspace são ignorados.
 */
import { visibleCategoryIds, type CategoryNode } from "@/lib/store/categoryTree";
import {
  LIMITS,
  type HeroSlide,
  type StoreTemplateConfig,
  type ProductSectionSetting,
} from "./storeTemplates";

export interface NavCategory extends CategoryNode {
  position?: number | null | undefined;
  image_url?: string | null | undefined;
  slug?: string | null | undefined;
  is_active?: boolean | null | undefined;
}

export interface NavNode {
  id: string;
  name: string;
  imageUrl: string | null;
  /** Produtos publicados nesta categoria e em todas as de baixo. */
  productCount: number;
  children: NavNode[];
}

const byPositionThenName = (a: NavCategory, b: NavCategory) =>
  (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name, "pt");

/**
 * Contagem de produtos por categoria, incluindo descendentes (cada produto conta
 * uma vez em cada antepassado). Ignora produtos e categorias de outro workspace.
 */
export function productCountsWithDescendants(
  nodes: NavCategory[],
  products: { store_category_id: string | null; workspace_id?: string | null | undefined }[],
  workspaceId: string,
): Map<string, number> {
  const byId = new Map(nodes.filter((n) => n.workspace_id === workspaceId).map((n) => [n.id, n]));
  const counts = new Map<string, number>();
  for (const p of products) {
    if (!p.store_category_id || (p.workspace_id && p.workspace_id !== workspaceId)) continue;
    const seen = new Set<string>();
    let cur = byId.get(p.store_category_id);
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      counts.set(cur.id, (counts.get(cur.id) || 0) + 1);
      cur = cur.parent_id ? byId.get(cur.parent_id) : undefined;
    }
  }
  return counts;
}

/**
 * Árvore de navegação: divisões (raízes visíveis) com subcategorias visíveis
 * (até 2 níveis abaixo). Com `counts`, esconde ramos sem produtos publicados.
 */
export function buildStoreNavTree(
  nodes: NavCategory[],
  workspaceId: string,
  counts?: Map<string, number>,
): NavNode[] {
  const scoped = nodes.filter((n) => n.workspace_id === workspaceId);
  const visible = visibleCategoryIds(scoped as never, workspaceId);
  const children = new Map<string, NavCategory[]>();
  for (const n of scoped) {
    if (!n.parent_id || !visible.has(n.id)) continue;
    const list = children.get(n.parent_id) || [];
    list.push(n);
    children.set(n.parent_id, list);
  }
  const keep = (n: NavCategory) => !counts || (counts.get(n.id) || 0) > 0;
  const build = (n: NavCategory, depth: number, trail: Set<string>): NavNode => ({
    id: n.id,
    name: n.name.trim(),
    imageUrl: n.image_url || null,
    productCount: counts?.get(n.id) || 0,
    children:
      depth >= 2
        ? []
        : (children.get(n.id) || [])
            .filter((c) => keep(c) && !trail.has(c.id))
            .sort(byPositionThenName)
            .map((c) => build(c, depth + 1, new Set([...trail, c.id]))),
  });
  return scoped
    .filter((n) => !n.parent_id && visible.has(n.id) && keep(n))
    .sort(byPositionThenName)
    .map((n) => build(n, 0, new Set([n.id])));
}

/** Lista plana (pré-ordem) de todos os nós da árvore. */
export function flattenNav(tree: NavNode[]): NavNode[] {
  const out: NavNode[] = [];
  const walk = (list: NavNode[]) => {
    for (const n of list) {
      out.push(n);
      walk(n.children);
    }
  };
  walk(tree);
  return out;
}

export interface ResolvedFurnitureLayout {
  rooms: NavNode[];
  popular: NavNode[];
  productSections: Array<{ node: NavNode; title: string }>;
  /** Slides; os que abriam uma categoria que não aparece na loja ficam sem ligação. */
  slides: HeroSlide[];
}

/**
 * Aplica a configuração do template à árvore visível do workspace.
 * - Divisões escolhidas: pela ordem escolhida; vazio = todas as divisões visíveis.
 * - Populares: escolhidas; vazio = subcategorias (ou divisões) com mais produtos.
 * - Secções de produtos: escolhidas; vazio = as primeiras 3 divisões.
 * Tudo o que não está visível (oculto, inativo, por baixo de oculta, outro workspace) cai.
 */
export function resolveFurnitureLayout(config: StoreTemplateConfig, tree: NavNode[]): ResolvedFurnitureLayout {
  const all = flattenNav(tree);
  const byId = new Map(all.map((n) => [n.id, n]));
  const rootIds = new Set(tree.map((n) => n.id));

  const chosenRooms = config.rooms.filter((id) => rootIds.has(id)).map((id) => byId.get(id)!);
  const rooms = chosenRooms.length ? chosenRooms : tree;

  let popular = config.popular.map((id) => byId.get(id)).filter(Boolean) as NavNode[];
  if (!popular.length) {
    const subs = all.filter((n) => !rootIds.has(n.id));
    popular = [...(subs.length ? subs : all)]
      .filter((n) => n.productCount > 0)
      .sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name, "pt"))
      .slice(0, 6);
  }

  const chosenSections = config.productSections
    .map((s: ProductSectionSetting) => {
      const node = byId.get(s.categoryId);
      return node ? { node, title: s.title || node.name } : null;
    })
    .filter(Boolean) as Array<{ node: NavNode; title: string }>;
  const productSections = chosenSections.length
    ? chosenSections
    : rooms.slice(0, 3).map((node) => ({ node, title: node.name }));

  return {
    rooms: rooms.slice(0, LIMITS.rooms),
    popular: popular.slice(0, LIMITS.popular),
    productSections: productSections.slice(0, LIMITS.productSections),
    slides: config.slides.map((s) =>
      s.linkType === "category" && !byId.has(s.linkValue)
        ? { ...s, linkType: "none", linkValue: "" }
        : s,
    ),
  };
}

/** Para o backoffice: ids escolhidos que hoje não aparecem na loja (ocultos, inativos ou removidos). */
export function hiddenSelections(config: StoreTemplateConfig, tree: NavNode[]): Set<string> {
  const visible = new Set(flattenNav(tree).map((n) => n.id));
  const chosen = [...config.rooms, ...config.popular, ...config.productSections.map((s) => s.categoryId)];
  return new Set(chosen.filter((id) => !visible.has(id)));
}
