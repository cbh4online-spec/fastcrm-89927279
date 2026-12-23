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

/** Título próprio da página inicial (store_settings.product_page_config.seo_home_title), limpo e com limite. */
export const STORE_HOME_TITLE_MAX = 70;

export function parseStoreHomeTitle(raw: unknown): string {
  return oneLine(raw).slice(0, STORE_HOME_TITLE_MAX).trim();
}

/** Título da página inicial: o texto escolhido pela loja, com « | Loja» se couber e ainda não tiver o nome. */
export function storeHomePageTitle(homeTitle: unknown, storeName: string | null | undefined): string {
  const own = parseStoreHomeTitle(homeTitle);
  const store = oneLine(storeName);
  return own ? storeProductPageTitle("", own, store) : store;
}

export function storeCategoryPageTitle(categoryName: string | null | undefined, storeName: string | null | undefined): string {
  return storeProductPageTitle(categoryName, "", storeName);
}

/**
 * Descrição da página de categoria: a da própria categoria; sem ela, uma frase só com factos
 * (nome, subcategorias e o que a página mostra). Nunca inventa vantagens.
 */
export function storeCategoryPageDescription(
  category: { name: string | null | undefined; description?: string | null | undefined },
  subcategories: Array<string | null | undefined>,
  storeName: string | null | undefined,
): string {
  const own = oneLine(category.description);
  if (own) return own.length <= 160 ? own : `${own.slice(0, 157).replace(/\s+\S*$/, "")}…`;
  const names = subcategories.map(oneLine).filter(Boolean).slice(0, 4);
  const start = `${oneLine(category.name)} na loja ${oneLine(storeName)}`;
  return `${names.length ? `${start}: ${names.join(", ")}` : start}. Veja preços, características e disponibilidade de cada produto.`;
}
