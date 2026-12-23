import { useMemo, type ReactNode } from "react";
import {
  CategoryLinksContext,
  type CategoryLinks,
} from "@/hooks/store/useStoreCategoryHref";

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
