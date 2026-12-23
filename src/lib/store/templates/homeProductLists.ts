/**
 * Listas de produtos das secções «Mais vendidos», «Promoções» e «Novidades» dos templates.
 * Regras puras (sem React nem Supabase): só dados reais, nada inventado.
 *  - Mais vendidos: unidades em encomendas pagas (sem vendas = lista vazia = secção escondida).
 *  - Promoções: preço anterior real acima do preço e dentro das datas da promoção.
 *  - Produtos esgotados nunca entram nestas faixas.
 */
import {
  getDiscountPercent,
  hasActivePromo,
} from "@/lib/store/catalogClientFilters";

export const HOME_LIST_SIZE = 8;
/** Quantos candidatos se leem para sobrar uma faixa cheia depois de tirar esgotados e promoções fora de prazo. */
export const HOME_LIST_CANDIDATES = 48;

interface ListProduct {
  id: string;
  stock_status?: string | null | undefined;
  base_price?: number | null | undefined;
  compare_at_price?: number | null | undefined;
  promo_start_at?: string | null | undefined;
  promo_end_at?: string | null | undefined;
}

export function isListable(p: ListProduct): boolean {
  return p.stock_status !== "out_of_stock";
}

/** Ids pelos mais vendidos (unidades), desempate pelo id para a ordem ser estável. */
export function bestSellerIds(
  salesCounts: Map<string, number> | null | undefined,
  max = HOME_LIST_CANDIDATES,
): string[] {
  if (!salesCounts) return [];
  return [...salesCounts.entries()]
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, max)
    .map(([id]) => id);
}

/** Produtos lidos por id, devolvidos pela ordem dos ids (os que faltam ou estão esgotados saem). */
export function orderByIds<T extends ListProduct>(
  rows: T[],
  ids: string[],
  max = HOME_LIST_SIZE,
): T[] {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const out: T[] = [];
  for (const id of ids) {
    const p = byId.get(id);
    if (p && isListable(p)) out.push(p);
    if (out.length >= max) break;
  }
  return out;
}

/** Promoções ativas, maior desconto primeiro. */
export function activePromotions<T extends ListProduct>(
  rows: T[],
  max = HOME_LIST_SIZE,
): T[] {
  return rows
    .filter((p) => isListable(p) && hasActivePromo(p))
    .sort(
      (a, b) =>
        getDiscountPercent(b) - getDiscountPercent(a) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, max);
}
