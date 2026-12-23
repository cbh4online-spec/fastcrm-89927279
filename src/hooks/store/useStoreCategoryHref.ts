import { createContext, useCallback, useContext } from "react";
import { useSearchParams } from "@/lib/router-compat";
import { storeCategoryHref } from "@/lib/store/categoryUrlParam";

export interface CategoryLinks {
  wsSlug: string;
  /** id → texto do endereço (useStoreCategorySlugs). */
  slugs: Map<string, string> | undefined;
}

export const CategoryLinksContext = createContext<CategoryLinks | null>(null);

/**
 * Endereço de uma categoria, mantendo a pesquisa e os outros parâmetros da página atual.
 * Sem o StoreCategoryLinksProvider ou antes de as categorias carregarem, usa ?category=<id>,
 * que a loja reencaminha para o endereço próprio.
 */
export function useStoreCategoryHref(): (categoryId: string) => string {
  const links = useContext(CategoryLinksContext);
  const [params] = useSearchParams();
  return useCallback(
    (categoryId: string) =>
      storeCategoryHref(links?.wsSlug, links?.slugs, params, categoryId),
    [links, params],
  );
}
