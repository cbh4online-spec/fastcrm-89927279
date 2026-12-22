/** Endereços curtos no domínio próprio da loja — regras partilhadas com o servidor. */
export * from "../../../supabase/functions/_shared/storeShortPath";
import {
  toInternalStorePath,
  toShortStorePath,
} from "../../../supabase/functions/_shared/storeShortPath";

/** O Worker do domínio da loja põe aqui o slug quando serve endereços curtos. */
const STORE_ROOT_META = 'meta[name="store-root"]';

let cached: string | null | undefined;

/** Slug da loja servida na raiz deste domínio; null = endereços /store/<loja>/… como sempre. */
export function shortStoreSlug(): string | null {
  if (typeof document === "undefined") return null;
  // Lido uma vez: a etiqueta vem no HTML e não muda enquanto a página está aberta.
  if (cached === undefined) {
    const value = document
      .querySelector(STORE_ROOT_META)
      ?.getAttribute("content")
      ?.trim();
    cached = value || null;
  }
  return cached;
}

export function resetShortStoreSlugForTests(): void {
  cached = undefined;
}

/** Caminho interno (/store/<loja>/…) da página aberta, seja qual for o endereço visível. */
export function currentStorePathname(): string {
  const slug = shortStoreSlug();
  const { pathname } = window.location;
  return slug ? toInternalStorePath(pathname, slug) : pathname;
}

/** Endereço completo tal como o visitante e o Google o devem ver. */
export function visibleStoreUrl(url: string): string {
  const slug = shortStoreSlug();
  if (!slug) return url;
  try {
    const parsed = new URL(url);
    if (parsed.origin !== window.location.origin) return url;
    const path = toShortStorePath(parsed.pathname, slug);
    return `${parsed.origin}${path}${parsed.search}${parsed.hash}`;
  } catch {
    return url;
  }
}

/** Tradução entre o endereço visível e a rota, para o router; undefined = sem endereços curtos. */
export function shortStoreRewrite() {
  const slug = shortStoreSlug();
  if (!slug) return undefined;
  return {
    input: ({ url }: { url: URL }) => {
      url.pathname = toInternalStorePath(url.pathname, slug);
      return url;
    },
    output: ({ url }: { url: URL }) => {
      url.pathname = toShortStorePath(url.pathname, slug);
      return url;
    },
  };
}
