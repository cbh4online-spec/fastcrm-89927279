// Partilhado com a loja (src/lib/store/storeHost.ts reexporta) e com store-public-files. Sem dependências.
/**
 * Regras de anfitrião (hostname) da loja pública.
 *
 * Uma loja pode ter domínio próprio (`store_settings.custom_domain`). Quando o
 * visitante abre a raiz desse domínio, deve ver a loja e não a página de
 * apresentação do FastCRM.
 */

const PLATFORM_HOSTS = new Set(["fastcrm.metodopare.ai", "localhost", "127.0.0.1"]);

/** Normaliza um domínio ou hostname: minúsculas, sem protocolo, barra final, porta nem "www.". */
export function normalizeStoreHost(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "")
    .replace(/^www\./, "");
}

/** Anfitriões da própria plataforma (domínio principal, pré-visualizações do Lovable, local). */
export function isPlatformHost(hostname: string): boolean {
  const host = normalizeStoreHost(hostname);
  if (!host) return true;
  if (PLATFORM_HOSTS.has(host)) return true;
  return (
    host.includes("id-preview") ||
    host.endsWith("lovableproject.com") ||
    host.endsWith("lovable.app") ||
    host.endsWith(".supabase.co")
  );
}

/** Variantes a procurar em `custom_domain` para um hostname (com e sem "www."). */
export function customDomainCandidates(hostname: string): string[] {
  const host = normalizeStoreHost(hostname);
  if (!host) return [];
  return [host, `www.${host}`];
}

/** Páginas legais ligadas no rodapé da loja, que também abrem no domínio próprio. */
const CUSTOM_DOMAIN_EXTRA_PATHS = new Set(["/privacy", "/cookies", "/gdpr"]);

/**
 * No domínio próprio de uma loja só abrem: a raiz, as páginas dessa loja
 * (pelo slug ou pelo id do workspace, usado nos regressos do pagamento) e as páginas legais.
 */
export function isCustomDomainPathAllowed(pathname: string, storeSlug: string, workspaceId: string): boolean {
  const path = (pathname || "/").replace(/\/+$/, "") || "/";
  if (path === "/") return true;
  if (CUSTOM_DOMAIN_EXTRA_PATHS.has(path)) return true;
  return [storeSlug, workspaceId].some(
    (id) => !!id && (path === `/store/${id}` || path.startsWith(`/store/${id}/`)),
  );
}
