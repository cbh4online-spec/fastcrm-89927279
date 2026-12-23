import { isPlatformHost, normalizeStoreHost } from "@/lib/store/storeHost";
import { PREVIEW_PARAM } from "@/lib/store/templates/storeTemplates";

/** Só o domínio público da plataforma reencaminha; pré-visualizações do Lovable e localhost ficam onde estão. */
const PUBLIC_PLATFORM_HOST = "fastcrm.metodopare.ai";

/** O carrinho e o regresso do pagamento vivem no domínio onde a compra começou. */
const STAY_PAGES = new Set(["checkout", "success", "cancel"]);

export interface StoreAddress {
  hostname: string;
  pathname: string;
  search: string;
  hash: string;
}

/**
 * Loja (slug ou id) cujo endereço deve ser verificado para passar ao domínio próprio,
 * ou null quando a página fica onde está.
 */
export function storeParamToRedirect(address: StoreAddress): string | null {
  if (normalizeStoreHost(address.hostname) !== PUBLIC_PLATFORM_HOST)
    return null;
  const [root, store, page] = address.pathname.split("/").filter(Boolean);
  if (root !== "store" || !store) return null;
  if (page && STAY_PAGES.has(page)) return null;
  if (new URLSearchParams(address.search).has(PREVIEW_PARAM)) return null;
  try {
    return decodeURIComponent(store);
  } catch {
    return null;
  }
}

/** Mesma página no domínio próprio da loja, ou null se a loja não tiver um domínio que não seja da plataforma. */
export function customDomainUrl(
  address: StoreAddress,
  store: {
    customDomain: string | null | undefined;
    storeSlug: string | null | undefined;
  },
): string | null {
  // O «www.» mantém-se como foi configurado; protocolo, caminho e porta saem.
  const domain = (store.customDomain ?? "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[/:?#].*$/, "");
  if (
    !store.storeSlug ||
    !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain) ||
    isPlatformHost(domain)
  )
    return null;
  const rest = address.pathname.split("/").filter(Boolean).slice(2);
  const path = ["", "store", encodeURIComponent(store.storeSlug), ...rest].join(
    "/",
  );
  return `https://${domain}${path}${address.search}${address.hash}`;
}

/** Separado para os testes poderem trocar a navegação do browser. */
export const browserNavigation = {
  hostname: () => window.location.hostname,
  embedded: () => window.self !== window.top,
  replace: (url: string) => window.location.replace(url),
};
