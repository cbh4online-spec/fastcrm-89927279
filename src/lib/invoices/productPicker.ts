import type { Product } from "@/types/product";
import { matchesAllWords, normalizeSearchTerm } from "@/lib/search/normalize";
import { descendantIds, type CategoryNode } from "@/lib/store/categoryTree";

/** Código sem maiúsculas, acentos, espaços nem pontuação: "AJ-KEYPAD-W" e "aj keypad w" -> "ajkeypadw". */
export function compactCode(value: unknown): string {
  return normalizeSearchTerm(value).replace(/[^a-z0-9]/g, "");
}

/** Colunas que existem na tabela mas não no tipo `Product`. */
type ProductRow = Product & { brand?: string | null | undefined; barcode?: string | null | undefined; subcategory?: string | null | undefined };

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
  options: { search?: string | undefined; category?: CategoryScope | string | null | undefined },
): Product[] {
  const list = (products ?? []) as ProductRow[];
  const search = (options.search ?? "").trim();
  const scope: CategoryScope | null =
    typeof options.category === "string" ? { names: [options.category], ancestorNames: [] } : options.category ?? null;
  const byCategory = scope ? list.filter((p) => productInScope(p, scope)) : list;
  if (!normalizeSearchTerm(search)) return byCategory;

  const compactQuery = compactCode(search);
  return byCategory
    .filter((p) => matchesAllWords(searchFields(p), search) || (compactQuery.length >= 3 && codeRank(p, compactQuery) < 2))
    .map((p, i) => ({ p, i, rank: codeRank(p, compactQuery) }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map((x) => x.p);
}

/* ---------- Navegação por categorias (product_categories.parent_id) ---------- */

/** Categoria tal como vem de `product_categories` (o `parent_id` é a única relação usada). */
export interface PickerCategory {
  id: string;
  workspace_id: string;
  name: string;
  parent_id?: string | null | undefined;
}

/** Nomes que um produto pode ter em `products.category`/`subcategory` para pertencer à categoria escolhida. */
export interface CategoryScope {
  /** A categoria escolhida e todas as que estão abaixo dela. */
  names: string[];
  /** As categorias acima da escolhida (para produtos com categoria = pai e subcategoria = escolhida). */
  ancestorNames: string[];
}

function productInScope(p: ProductRow, scope: CategoryScope): boolean {
  if (p.category && scope.names.includes(p.category)) return true;
  return !!p.subcategory && scope.names.includes(p.subcategory) && !!p.category && scope.ancestorNames.includes(p.category);
}

/** Uma categoria é de topo quando não tem pai, ou quando o pai não existe na lista (órfã). */
function parentOf(c: PickerCategory, byId: Map<string, PickerCategory>): string | null {
  return c.parent_id && byId.has(c.parent_id) ? c.parent_id : null;
}

/**
 * Nível atual da navegação: o caminho até à categoria aberta e as categorias imediatamente abaixo dela
 * (ou as de topo, sem categoria aberta). Nunca mostra todos os níveis ao mesmo tempo.
 */
export function categoryLevel(
  categories: PickerCategory[] | undefined | null,
  currentId: string | null,
): { path: PickerCategory[]; children: PickerCategory[] } {
  const list = categories ?? [];
  const byId = new Map(list.map((c) => [c.id, c]));
  const current = currentId ? byId.get(currentId) ?? null : null;
  const path: PickerCategory[] = [];
  const seen = new Set<string>();
  for (let c = current; c && !seen.has(c.id); c = byId.get(parentOf(c, byId) ?? "") ?? null) {
    seen.add(c.id);
    path.unshift(c);
  }
  const parentId = current?.id ?? null;
  const children = list.filter((c) => c.id !== parentId && parentOf(c, byId) === parentId);
  return { path, children };
}

/** true se os dados não têm nenhuma relação categoria → subcategoria (todas de topo). */
export function isFlatCategoryList(categories: PickerCategory[] | undefined | null): boolean {
  const list = categories ?? [];
  const byId = new Map(list.map((c) => [c.id, c]));
  return list.every((c) => parentOf(c, byId) === null);
}

/** Âmbito do filtro para a categoria aberta: ela, as descendentes e as ascendentes. */
export function categoryScope(categories: PickerCategory[] | undefined | null, currentId: string | null): CategoryScope | null {
  if (!currentId) return null;
  const list = categories ?? [];
  const byId = new Map(list.map((c) => [c.id, c]));
  if (!byId.has(currentId)) return null;
  const ids = descendantIds(list as unknown as CategoryNode[], currentId);
  const { path } = categoryLevel(list, currentId);
  return {
    names: ids.map((id) => byId.get(id)?.name).filter((n): n is string => !!n),
    ancestorNames: path.slice(0, -1).map((c) => c.name),
  };
}
