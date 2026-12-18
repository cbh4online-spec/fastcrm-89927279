/**
 * Mover e reordenar categorias na gestão central (arrastar, teclado ou «Mover para categoria»).
 *
 * Hierarquia = parent_id; ordem = position dentro de cada nível (a loja ordena por position).
 * O movimento é gravado por `move_product_category` (migração 0250) numa só operação; aqui só se
 * calcula o pedido e o que mostrar antes de o confirmar. Mover nunca muda id, slug, nome nem produtos.
 */
export interface MovableCategory {
  id: string;
  name: string;
  parent_id?: string | null | undefined;
  position?: number | null | undefined;
  is_active?: boolean | null | undefined;
  store_visible?: boolean | null | undefined;
}

/** Comparação alfabética para os seletores: ignora maiúsculas/minúsculas e acentos. */
export const compareCategoryNames = (a: string, b: string): number =>
  a.localeCompare(b, "pt", { sensitivity: "base", numeric: true });

const byDisplayOrder = (a: MovableCategory, b: MovableCategory) =>
  (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name, "pt");

/** Ids do nível `parentId`, pela ordem em que aparecem (position, depois nome). */
export function siblingIds(categories: MovableCategory[], parentId: string | null, excludeId?: string): string[] {
  const ids = new Set(categories.map((c) => c.id));
  return categories
    .filter((c) => (c.parent_id && ids.has(c.parent_id) ? c.parent_id : null) === parentId && c.id !== excludeId)
    .sort(byDisplayOrder)
    .map((c) => c.id);
}

/** A própria e todas as subcategorias (a qualquer profundidade). */
export function subtreeIds(categories: MovableCategory[], id: string): string[] {
  const kids = new Map<string, string[]>();
  for (const c of categories) {
    if (!c.parent_id) continue;
    kids.set(c.parent_id, [...(kids.get(c.parent_id) ?? []), c.id]);
  }
  const out: string[] = [];
  const stack = [id];
  const seen = new Set<string>();
  while (stack.length) {
    const cur = stack.pop()!;
    if (seen.has(cur)) continue;
    seen.add(cur);
    out.push(cur);
    stack.push(...(kids.get(cur) ?? []));
  }
  return out;
}

export type MoveBlockReason = "self" | "descendant" | "missing";

/** Movimentos impossíveis (ficam bloqueados, não se pedem confirmações). */
export function moveBlockReason(
  categories: MovableCategory[],
  id: string,
  newParentId: string | null,
): MoveBlockReason | null {
  if (!categories.some((c) => c.id === id)) return "missing";
  if (newParentId === null) return null;
  if (!categories.some((c) => c.id === newParentId)) return "missing";
  if (newParentId === id) return "self";
  if (subtreeIds(categories, id).includes(newParentId)) return "descendant";
  return null;
}

export const MOVE_BLOCK_MESSAGE: Record<MoveBlockReason, string> = {
  self: "Uma categoria não pode ficar dentro de si própria.",
  descendant: "Uma categoria não pode ficar dentro de uma das suas subcategorias.",
  missing: "A categoria já não existe. Atualize a página.",
};

export interface MoveRequest {
  categoryId: string;
  newParentId: string | null;
  /** Ordem completa do nível de destino, incluindo a categoria movida. */
  orderedIds: string[];
}

/** Pedido para pôr `id` no nível `newParentId`, na posição `index` (fim por omissão). */
export function buildMoveRequest(
  categories: MovableCategory[],
  id: string,
  newParentId: string | null,
  index?: number,
): MoveRequest {
  const level = siblingIds(categories, newParentId, id);
  const at = index === undefined ? level.length : Math.max(0, Math.min(index, level.length));
  level.splice(at, 0, id);
  return { categoryId: id, newParentId, orderedIds: level };
}

/** «Antes de X»: mesmo nível de X, imediatamente antes dele. */
export function buildMoveBefore(categories: MovableCategory[], id: string, targetId: string): MoveRequest | null {
  const target = categories.find((c) => c.id === targetId);
  if (!target || targetId === id) return null;
  const ids = new Set(categories.map((c) => c.id));
  const parent = target.parent_id && ids.has(target.parent_id) ? target.parent_id : null;
  const level = siblingIds(categories, parent, id);
  return buildMoveRequest(categories, id, parent, level.indexOf(targetId));
}

/** «Subir»/«Descer» dentro do mesmo nível; null quando já está no limite. */
export function buildStep(categories: MovableCategory[], id: string, delta: -1 | 1): MoveRequest | null {
  const self = categories.find((c) => c.id === id);
  if (!self) return null;
  const ids = new Set(categories.map((c) => c.id));
  const parent = self.parent_id && ids.has(self.parent_id) ? self.parent_id : null;
  const level = siblingIds(categories, parent);
  const from = level.indexOf(id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= level.length) return null;
  level.splice(from, 1);
  level.splice(to, 0, id);
  return { categoryId: id, newParentId: parent, orderedIds: level };
}

/** True quando o pedido não muda nada (mesmo nível e mesma ordem). */
export function isNoopMove(categories: MovableCategory[], req: MoveRequest): boolean {
  const self = categories.find((c) => c.id === req.categoryId);
  if (!self) return true;
  const ids = new Set(categories.map((c) => c.id));
  const parent = self.parent_id && ids.has(self.parent_id) ? self.parent_id : null;
  if (parent !== req.newParentId) return false;
  const current = siblingIds(categories, parent);
  return current.length === req.orderedIds.length && current.every((x, i) => x === req.orderedIds[i]);
}

/** Caminho «A › B» até `id` (inclusive). */
export function categoryPath(categories: MovableCategory[], id: string | null): string[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const out: string[] = [];
  let cur = id;
  let guard = 0;
  while (cur && guard++ < 100) {
    const c = byId.get(cur);
    if (!c) break;
    out.unshift(c.name.trim());
    cur = c.parent_id ?? null;
  }
  return out;
}

export interface MoveImpact {
  changesLevel: boolean;
  /** Caminho novo da categoria movida. */
  newPath: string;
  /** Categoria acima (no destino) oculta ou inativa: o ramo deixa de aparecer na loja. */
  hiddenBy: { name: string; reason: "hidden" | "inactive" } | null;
  /** Já existe outra categoria com o mesmo nome no destino. */
  nameClash: boolean;
  subtreeIds: string[];
}

export function moveImpact(categories: MovableCategory[], req: MoveRequest): MoveImpact {
  const self = categories.find((c) => c.id === req.categoryId)!;
  const ids = new Set(categories.map((c) => c.id));
  const oldParent = self.parent_id && ids.has(self.parent_id) ? self.parent_id : null;
  const byId = new Map(categories.map((c) => [c.id, c]));
  let hiddenBy: MoveImpact["hiddenBy"] = null;
  let cur = req.newParentId;
  let guard = 0;
  while (cur && guard++ < 100 && !hiddenBy) {
    const c = byId.get(cur);
    if (!c) break;
    if (c.store_visible === false) hiddenBy = { name: c.name, reason: "hidden" };
    else if (c.is_active === false) hiddenBy = { name: c.name, reason: "inactive" };
    cur = c.parent_id ?? null;
  }
  const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
  const nameClash = siblingIds(categories, req.newParentId, self.id).some(
    (sid) => fold(byId.get(sid)!.name) === fold(self.name),
  );
  return {
    changesLevel: oldParent !== req.newParentId,
    newPath: [...categoryPath(categories, req.newParentId), self.name.trim()].join(" › "),
    hiddenBy,
    nameClash,
    subtreeIds: subtreeIds(categories, self.id),
  };
}

/** Pede confirmação quando muda de nível e há produtos, destino oculto ou nome repetido. */
export function needsConfirmation(impact: MoveImpact, productCount: number): boolean {
  if (!impact.changesLevel) return false; // só reordenar: não afeta produtos
  return productCount > 0 || !!impact.hiddenBy || impact.nameClash;
}

/** Parte de cima da linha (30%) = «antes de»; o resto = «dentro de». */
export function dropKindFor(pointerY: number, rect: { top: number; height: number }): "before" | "into" {
  return pointerY < rect.top + rect.height * 0.3 ? "before" : "into";
}
