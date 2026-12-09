import type { Product } from "@/types/product";
import { matchesAllWords, normalizeSearchTerm } from "@/lib/search/normalize";

/** Código sem maiúsculas, acentos, espaços nem pontuação: "AJ-KEYPAD-W" e "aj keypad w" -> "ajkeypadw". */
export function compactCode(value: unknown): string {
  return normalizeSearchTerm(value).replace(/[^a-z0-9]/g, "");
}

/** Colunas que existem na tabela mas não no tipo `Product`. */
type ProductRow = Product & { brand?: string | null; barcode?: string | null };

/** Campos que a pesquisa do servidor (`search_norm`) também considera. */
function searchFields(p: ProductRow): unknown[] {
  return [p.name, p.sku, p.category, p.brand, p.barcode];
}

/** 0 = código exato, 1 = código começa pelo termo, 2 = resto. */
function codeRank(p: ProductRow, compactQuery: string): number {
  if (!compactQuery) return 2;
  const sku = compactCode(p.sku);
  const barcode = compactCode(p.barcode);
  if (sku === compactQuery || barcode === compactQuery) return 0;
  if (sku.startsWith(compactQuery) || barcode.startsWith(compactQuery)) return 1;
  return 2;
}

/**
 * Lista do seletor de itens da fatura.
 * - Mantém só os produtos que correspondem ao termo (nome, SKU, categoria, marca ou código de barras),
 *   o que também evita mostrar resultados de uma pesquisa anterior enquanto a nova ainda está a carregar.
 * - Aplica o filtro de categoria escolhido.
 * - Põe primeiro o produto cujo SKU/código é exatamente o termo, depois os que começam por ele.
 */
export function filterInvoiceProducts(
  products: Product[] | undefined | null,
  options: { search?: string; category?: string | null },
): Product[] {
  const list = products ?? [];
  const search = (options.search ?? "").trim();
  const byCategory = options.category ? list.filter((p) => p.category === options.category) : list;
  if (!normalizeSearchTerm(search)) return byCategory;

  const compactQuery = compactCode(search);
  return byCategory
    .filter((p) => matchesAllWords(searchFields(p), search) || (compactQuery.length >= 3 && codeRank(p, compactQuery) < 2))
    .map((p, i) => ({ p, i, rank: codeRank(p, compactQuery) }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map((x) => x.p);
}
