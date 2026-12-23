/**
 * Tabela antiga `store_categories` (página «Categorias da Loja» antes da gestão central).
 *
 * A loja, a ficha do produto e os templates usam só `product_categories`. A tabela antiga
 * fica apenas para consulta durante a transição: aqui só se compara cada linha com a gestão
 * central, sem copiar, fundir nem apagar nada.
 */
export interface LegacyStoreCategory {
  id: string;
  name: string;
  slug?: string | null | undefined;
  is_active?: boolean | null | undefined;
}

export interface CentralCategory {
  id: string;
  name: string;
  parent_id?: string | null | undefined;
}

export type LegacyCategoryStatus = "existe" | "varias" | "nao_existe";

export interface LegacyCategoryReview {
  legacy: LegacyStoreCategory;
  status: LegacyCategoryStatus;
  /** Categorias centrais com o mesmo nome (maiúsculas e acentos ignorados). */
  matches: CentralCategory[];
}

export const normalizeCategoryName = (s: string | null | undefined): string =>
  (s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** Compara pelo nome exato normalizado; nunca por semelhança, para não sugerir fusões. */
export function reviewLegacyStoreCategories(
  legacy: LegacyStoreCategory[],
  central: CentralCategory[],
): LegacyCategoryReview[] {
  const byName = new Map<string, CentralCategory[]>();
  for (const c of central) {
    const k = normalizeCategoryName(c.name);
    if (!k) continue;
    byName.set(k, [...(byName.get(k) ?? []), c]);
  }
  return legacy.map((l) => {
    const matches = byName.get(normalizeCategoryName(l.name)) ?? [];
    const status: LegacyCategoryStatus =
      matches.length === 1 ? "existe" : matches.length > 1 ? "varias" : "nao_existe";
    return { legacy: l, status, matches };
  });
}
