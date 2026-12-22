import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useSearchParams } from "@/lib/router-compat";
import { storeCategoryHref } from "@/lib/store/categoryUrlParam";

interface CategoryLinks {
  wsSlug: string;
  /** id → texto do endereço (useStoreCategorySlugs). */
  slugs: Map<string, string> | undefined;
}

const CategoryLinksContext = createContext<CategoryLinks | null>(null);

/** Dá às ligações de categoria da página o endereço próprio (/store/<loja>/categoria/<nome>). */
export function StoreCategoryLinksProvider({
  wsSlug,
  slugs,
  children,
}: CategoryLinks & { children: ReactNode }) {
  const value = useMemo(() => ({ wsSlug, slugs }), [wsSlug, slugs]);
  return (
    <CategoryLinksContext.Provider value={value}>
      {children}
    </CategoryLinksContext.Provider>
  );
}

/**
 * Endereço de uma categoria, mantendo a pesquisa e os outros parâmetros da página atual.
 * Sem o Provider ou antes de as categorias carregarem, usa ?category=<id>, que a loja
 * reencaminha para o endereço próprio.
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
