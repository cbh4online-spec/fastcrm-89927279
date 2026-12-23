/**
 * Paginação das listas (Leads, Contactos, Empresas) que sobrevive a abrir um registo e voltar.
 * Lógica pura: valores guardados são validados antes de serem usados.
 */
export const LIST_PAGE_SIZES = [10, 25, 50, 100] as const;

/** Tamanho de página guardado → um dos tamanhos permitidos (senão o primeiro). */
export function sanitizePageSize(value: unknown, allowed: readonly number[] = LIST_PAGE_SIZES): number {
  const n = typeof value === "number" ? value : Number(value);
  return allowed.includes(n) ? n : allowed[0]!;
}

/** Página guardada → inteiro ≥ 0. */
export function sanitizePage(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

/**
 * Página que existe para o total atual. Enquanto o total não é conhecido (null) mantém a página,
 * para não voltar à 1 durante o carregamento; se a lista encolheu, vai para a última página.
 */
export function clampPage(page: number, pageSize: number, totalCount: number | null | undefined): number {
  if (totalCount == null) return page;
  const last = Math.max(0, Math.ceil(totalCount / Math.max(1, pageSize)) - 1);
  return Math.min(Math.max(0, page), last);
}
