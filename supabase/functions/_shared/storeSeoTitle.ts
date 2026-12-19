/**
 * Título e descrição da ficha pública de produto: regra única, usada pelo browser
 * (`ProductSeoHead`) e pelo HTML servido antes do JavaScript (`storePageMeta`).
 */
export const STORE_SEO_TITLE_MAX = 60;

function oneLine(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

/**
 * Título da página: usa o título SEO do produto quando existe; sem ele, «Nome | Loja».
 * Ao título SEO só se acrescenta « | Loja» se ainda não tiver o nome da loja e o
 * conjunto couber em 60 caracteres.
 */
export function storeProductPageTitle(
  productName: string | null | undefined,
  seoTitle: string | null | undefined,
  storeName: string | null | undefined,
): string {
  const name = oneLine(productName);
  const store = oneLine(storeName);
  const seo = oneLine(seoTitle);
  if (!seo) return store ? `${name} | ${store}` : name;
  if (!store || seo.toLowerCase().includes(store.toLowerCase())) return seo;
  const withStore = `${seo} | ${store}`;
  return withStore.length <= STORE_SEO_TITLE_MAX ? withStore : seo;
}

/** Descrição da página: a descrição SEO quando existe, senão a primeira alternativa preenchida. */
export function storeProductPageDescription(
  seoDescription: string | null | undefined,
  ...fallbacks: Array<string | null | undefined>
): string {
  for (const candidate of [seoDescription, ...fallbacks]) {
    const text = oneLine(candidate);
    if (text) return text;
  }
  return "";
}
