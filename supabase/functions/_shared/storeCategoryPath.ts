/**
 * Endereço próprio de cada categoria da loja: /store/<loja>/categoria/<nome-da-categoria>.
 *
 * Regra única, usada pela loja (src/lib/store/storeCategoryPath.ts reexporta), pelo HTML antes do
 * JavaScript (storePageMeta) e pelos ficheiros públicos (sitemap.xml, llms.txt): os três têm de dar
 * o mesmo endereço, senão o canonical e o sitemap apontam para páginas diferentes.
 * Só as categorias visíveis na loja têm endereço. Sem dependências externas: corre em Deno e no browser.
 */
import { visibleCategoryIds, type VisibilityNode } from "./storeCategoryVisibility.ts";

export const STORE_CATEGORY_SEGMENT = "categoria";

export interface CategoryPathNode extends VisibilityNode {
  name: string | null;
  slug?: string | null | undefined;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** «Câmaras IP e Wi-Fi» → «camaras-ip-e-wi-fi». */
export function slugifyCategoryName(name: string | null | undefined): string {
  return (name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

/**
 * Texto do endereço de cada categoria visível (id → slug), sem repetidos.
 * Usa o slug guardado na categoria quando é válido; senão, o nome sem acentos.
 * Em caso de repetição, a seguinte leva o nome da categoria de cima e, por fim, parte do id.
 */
export function storeCategorySlugs(nodes: CategoryPathNode[], workspaceId: string): Map<string, string> {
  const visible = visibleCategoryIds(nodes, workspaceId);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  // Ordem fixa (id) para o resultado não depender da ordem em que as categorias foram lidas.
  const list = nodes.filter((n) => visible.has(n.id)).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const out = new Map<string, string>();
  const used = new Set<string>();
  const take = (id: string, candidates: string[]) => {
    const slug = candidates.find((c) => c && !used.has(c));
    if (!slug) return;
    used.add(slug);
    out.set(id, slug);
  };
  // Primeiro os slugs guardados: um nome novo nunca tira o endereço a uma categoria que já o tinha.
  for (const n of list) {
    const stored = (n.slug || "").trim();
    if (SLUG_RE.test(stored)) take(n.id, [stored]);
  }
  for (const n of list) {
    if (out.has(n.id)) continue;
    const own = slugifyCategoryName(n.name) || "categoria";
    const parent = n.parent_id ? slugifyCategoryName(byId.get(n.parent_id)?.name) : "";
    take(n.id, [own, parent ? `${own}-${parent}` : "", `${own}-${n.id.slice(0, 8)}`, `${own}-${n.id}`]);
  }
  return out;
}

/** Caminho da categoria dentro da loja (sem domínio). */
export function storeCategoryPath(storeSlug: string, categorySlug: string): string {
  return `/store/${encodeURIComponent(storeSlug)}/${STORE_CATEGORY_SEGMENT}/${encodeURIComponent(categorySlug)}`;
}

/** Categorias desde a principal até à pedida (inclui a própria); protegido contra ciclos. */
export function categoryTrail<T extends { id: string; parent_id: string | null }>(nodes: T[], id: string): T[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out: T[] = [];
  const seen = new Set<string>();
  let cur = byId.get(id);
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    out.unshift(cur);
    cur = cur.parent_id ? byId.get(cur.parent_id) : undefined;
  }
  return out;
}

/** A categoria e todas as de baixo que se veem na loja (uma subcategoria escondida leva o seu ramo). */
export function descendantCategoryIds(nodes: CategoryPathNode[], rootId: string): string[] {
  const root = nodes.find((n) => n.id === rootId);
  if (!root) return [rootId];
  const visible = visibleCategoryIds(nodes, root.workspace_id);
  const out = new Set<string>([rootId]);
  // Um Set percorre também o que lhe é acrescentado durante o ciclo.
  for (const id of out) for (const n of nodes) if (n.parent_id === id && visible.has(n.id)) out.add(n.id);
  return [...out];
}
