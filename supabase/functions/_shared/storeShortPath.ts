/**
 * Endereços curtos de uma loja no seu domínio próprio: vigiatotal.com/categoria/x em vez de
 * vigiatotal.com/store/ajax/categoria/x. Por dentro (rotas, carrinho, base de dados) o caminho
 * continua a ser /store/<loja>/…; só muda o que se vê no endereço e o que se indica ao Google.
 *
 * Liga-se por domínio no Worker do Cloudflare (variável STORE_SLUG). Sem dependências: corre em
 * Deno e no browser. A lista de páginas repete-se em cloudflare-worker-store-domain.js (há um teste).
 */

/** Primeiro segmento de todas as páginas que existem em /store/<loja>/… */
export const STORE_SHORT_SECTIONS = [
  "cancel",
  "catalog",
  "categoria",
  "checkout",
  "cookies",
  "downloads",
  "empresas",
  "gift-cards",
  "loyalty",
  "order",
  "orders",
  "privacy",
  "product",
  "recover",
  "referrals",
  "seller",
  "success",
  "terms",
  "wishlist",
] as const;

const SECTIONS = new Set<string>(STORE_SHORT_SECTIONS);

/** /categoria/x → /store/ajax/categoria/x. O que não é página da loja fica como está. */
export function toInternalStorePath(pathname: string, slug: string): string {
  const base = `/store/${encodeURIComponent(slug)}`;
  if (pathname === "" || pathname === "/") return base;
  return SECTIONS.has(pathname.split("/")[1] ?? "")
    ? `${base}${pathname}`
    : pathname;
}

/** /store/ajax/categoria/x → /categoria/x. Outras lojas e outras páginas ficam como estão. */
export function toShortStorePath(pathname: string, slug: string): string {
  const base = `/store/${encodeURIComponent(slug)}`;
  if (pathname === base || pathname === `${base}/`) return "/";
  if (!pathname.startsWith(`${base}/`)) return pathname;
  const rest = pathname.slice(base.length);
  return SECTIONS.has(rest.split("/")[1] ?? "") ? rest : pathname;
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Troca os endereços desta loja pelos curtos num texto já pronto (HTML, JSON-LD, sitemap, robots.txt).
 * Só mexe em endereços do próprio domínio ou em caminhos soltos; imagens e outros sites ficam iguais.
 */
export function shortenStoreUrls(
  text: string,
  origin: string,
  slug: string,
): string {
  const base = escapeRegExp(`/store/${encodeURIComponent(slug)}`);
  const start = `(^|[\\s"'(>]|${escapeRegExp(origin)})${base}`;
  const sections = STORE_SHORT_SECTIONS.map(escapeRegExp).join("|");
  return text
    .replace(
      new RegExp(`${start}(?=/(?:${sections})(?![\\w-]))`, "gm"),
      (_m, before: string) => before,
    )
    .replace(
      new RegExp(`${start}/?(?![\\w/-])`, "gm"),
      (_m, before: string) => `${before}/`,
    );
}
