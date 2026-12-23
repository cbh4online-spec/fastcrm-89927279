import { storeCategoryPath } from "@/lib/store/storeCategoryPath";
import { STORE_LIST_PAGE_PARAM } from "@/lib/store/storeListPage";

/** Sincronização da categoria do catálogo com ?category= (preserva q e restantes parâmetros). */
export function readCategoryParam(params: URLSearchParams): string | undefined {
  const v = params.get("category")?.trim();
  return v ? v : undefined;
}

export function withCategoryParam(
  params: URLSearchParams,
  categoryId?: string | null,
): URLSearchParams {
  const next = new URLSearchParams(params);
  if (categoryId) next.set("category", categoryId);
  else next.delete("category");
  // A página da lista (?page=2) é só da categoria onde se estava.
  next.delete(STORE_LIST_PAGE_PARAM);
  return next;
}

/**
 * Endereço de uma categoria: o próprio (/store/<loja>/categoria/<nome>) quando existe;
 * senão ?category=<id>. Os restantes parâmetros (q, utm, pré-visualização) mantêm-se.
 */
export function storeCategoryHref(
  wsSlug: string | undefined,
  slugs: Map<string, string> | undefined,
  params: URLSearchParams,
  categoryId: string,
): string {
  const slug = wsSlug ? slugs?.get(categoryId) : undefined;
  const base = slug
    ? storeCategoryPath(wsSlug!, slug)
    : wsSlug
      ? `/store/${encodeURIComponent(wsSlug)}`
      : "";
  const query = withCategoryParam(
    params,
    slug ? undefined : categoryId,
  ).toString();
  return query ? `${base}?${query}` : base;
}
