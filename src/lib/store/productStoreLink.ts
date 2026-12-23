/**
 * Link público de um produto na loja online, a partir da ficha do FastCRM.
 *
 * Espelha as condições com que a página pública carrega o produto
 * (`useStoreProduct` em `src/hooks/useStoreProducts.ts`): store_published = true,
 * status = 'active' e ai_commerce_gate_blocked = false. Se alguma falhar, a
 * página mostra «Produto não encontrado», por isso aqui não se devolve URL.
 *
 * O endereço da loja segue a mesma ordem da resolução pública
 * (`useResolveStoreWorkspace`): store_settings.store_slug → slug do workspace →
 * id do workspace (UUID, aceite diretamente pela rota /store/:workspaceSlug).
 * O produto usa store_slug e, sem ele, o id (a página redireciona para o slug).
 */

export interface ProductStoreLinkProduct {
  id: string;
  status?: string | null | undefined;
  store_published?: boolean | null | undefined;
  store_slug?: string | null | undefined;
  ai_commerce_gate_blocked?: boolean | null | undefined;
}

export interface ProductStoreLinkContext {
  baseUrl: string;
  storeSlug?: string | null | undefined;
  workspaceSlug?: string | null | undefined;
  workspaceId?: string | null | undefined;
}

export type ProductStoreLinkUnavailableReason =
  | "not_published"
  | "inactive"
  | "blocked"
  | "no_store_address";

/**
 * Forma plana (sem união discriminada) porque o projeto compila sem
 * strictNullChecks e aí o TypeScript não estreita uniões por `available`.
 * `url` só é preenchido quando `available` é true; `reason`/`message` só quando é false.
 */
export interface ProductStoreLink {
  available: boolean;
  url: string | null;
  reason: ProductStoreLinkUnavailableReason | null;
  message: string | null;
}

const MESSAGES: Record<ProductStoreLinkUnavailableReason, string> = {
  not_published: "Este produto não está publicado na loja online.",
  inactive: "Só os produtos ativos aparecem na loja online.",
  blocked: "A publicação na loja está bloqueada pela verificação do AI Commerce.",
  no_store_address: "A loja online ainda não tem endereço público.",
};

function clean(value: string | null | undefined): string {
  return (value ?? "").trim();
}

function unavailable(reason: ProductStoreLinkUnavailableReason): ProductStoreLink {
  return { available: false, url: null, reason, message: MESSAGES[reason] };
}

export function resolveProductStoreLink(
  product: ProductStoreLinkProduct,
  ctx: ProductStoreLinkContext,
): ProductStoreLink {
  if (product.store_published !== true) return unavailable("not_published");
  if (product.status !== "active") return unavailable("inactive");
  if (product.ai_commerce_gate_blocked === true) return unavailable("blocked");

  const base = clean(ctx.baseUrl).replace(/\/+$/, "");
  const store = clean(ctx.storeSlug) || clean(ctx.workspaceSlug) || clean(ctx.workspaceId);
  if (!/^https?:\/\//.test(base) || !store) return unavailable("no_store_address");

  const productSlug = clean(product.store_slug) || product.id;
  return {
    available: true,
    reason: null,
    message: null,
    url: `${base}/store/${encodeURIComponent(store)}/product/${encodeURIComponent(productSlug)}`,
  };
}
