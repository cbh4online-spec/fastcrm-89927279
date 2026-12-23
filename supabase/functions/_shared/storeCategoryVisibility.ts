/**
 * Visibilidade das categorias na loja online (product_categories.store_visible).
 *
 * Regra única, partilhada pela loja (src/lib/store/categoryTree.ts reexporta-a)
 * e pelas funções públicas (sitemap, feed do Facebook):
 *   uma categoria aparece na loja só se ela própria e TODAS as categorias acima
 *   dela estiverem ativas, com «Mostrar na loja online» ligado e no mesmo workspace.
 * Uma categoria-mãe que não vem na leitura (inativa, oculta ou de outro workspace)
 * esconde as filhas. store_visible não mexe em is_active nem na publicação dos produtos.
 *
 * Sem dependências: corre em Deno e no browser.
 */
export interface VisibilityNode {
  id: string;
  workspace_id: string;
  parent_id: string | null;
  store_visible: boolean | null;
  /** Ausente = ativa (a RPC pública já só devolve categorias ativas). */
  is_active?: boolean | null | undefined;
}

/** IDs das categorias visíveis na loja do workspace (protegido contra ciclos). */
export function visibleCategoryIds(nodes: VisibilityNode[], workspaceId: string): Set<string> {
  const byId = new Map<string, VisibilityNode>();
  for (const n of nodes) if (n.workspace_id === workspaceId) byId.set(n.id, n);
  const memo = new Map<string, boolean>();

  const isVisible = (id: string, trail: Set<string>): boolean => {
    const cached = memo.get(id);
    if (cached !== undefined) return cached;
    const n = byId.get(id);
    let ok = !!n && n.store_visible !== false && n.is_active !== false && !trail.has(id);
    if (ok && n!.parent_id) {
      trail.add(id);
      ok = isVisible(n!.parent_id, trail);
      trail.delete(id);
    }
    memo.set(id, ok);
    return ok;
  };

  const out = new Set<string>();
  for (const id of byId.keys()) if (isVisible(id, new Set())) out.add(id);
  return out;
}
