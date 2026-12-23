/**
 * Páginas de uma categoria com endereço próprio: /categoria/x, /categoria/x?page=2, …
 * O número de produtos por página é o mesmo no HTML antes do JavaScript e na loja.
 * Sem dependências: corre em Deno e no browser.
 */
export const STORE_LIST_PAGE_SIZE = 48;
export const STORE_LIST_PAGE_PARAM = "page";
const MAX_PAGE = 999;

/** Número da página pedida; tudo o que não seja um inteiro a partir de 2 é a primeira. */
export function parseStoreListPage(value: string | null | undefined): number {
  const page = /^[1-9]\d{0,2}$/.test(value ?? "") ? Number(value) : 1;
  return Math.min(page, MAX_PAGE);
}

export function storeListPageCount(total: number): number {
  return Math.max(1, Math.ceil(total / STORE_LIST_PAGE_SIZE));
}

/** A primeira página é sempre o endereço sem parâmetro. */
export function storeListPageUrl(url: string, page: number): string {
  return page > 1 ? `${url}?${STORE_LIST_PAGE_PARAM}=${page}` : url;
}

/** «Câmaras» → «Câmaras, página 2». */
export function storeListPageName(name: string, page: number): string {
  return page > 1 ? `${name}, página ${page}` : name;
}
