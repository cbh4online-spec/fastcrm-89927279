// Regras do sitemap das lojas públicas (partilhadas com os testes em src/test/store).
// Só entram fichas que a página de produto deixa indexar: descrição própria
// com 40+ caracteres e pelo menos uma imagem (ver ProductSeoHead.isComplete),
// para não listar páginas que dizem "noindex".

export interface SitemapStore {
  workspace_id: string;
  store_slug: string | null;
  custom_domain: string | null;
  updated_at?: string | null;
}

export interface SitemapProduct {
  id: string;
  workspace_id: string;
  name: string | null;
  store_slug: string | null;
  short_description: string | null;
  images: string[] | null;
  updated_at?: string | null;
}

export interface SitemapEntry {
  loc: string;
  /** Só de uma data real da página; ausente = sem <lastmod> (nunca a data de geração). */
  lastmod: string | null;
  changefreq: string;
  priority: string;
}

export function storeBaseUrl(store: SitemapStore, platformBaseUrl: string): string {
  const domain = (store.custom_domain || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
  return domain ? `https://${domain}` : platformBaseUrl.replace(/\/+$/, "");
}

export function isIndexableProduct(p: SitemapProduct): boolean {
  const description = (p.short_description || "").trim();
  const hasDescription = description.length >= 40 && description !== (p.name || "").trim();
  const hasImage = Array.isArray(p.images) && p.images.some((img) => typeof img === "string" && img.length > 0);
  return hasDescription && hasImage;
}

function day(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

export function buildStoreSitemapEntries(
  stores: SitemapStore[],
  products: SitemapProduct[],
  platformBaseUrl: string,
): SitemapEntry[] {
  const byWorkspace = new Map<string, SitemapProduct[]>();
  for (const p of products) {
    if (!isIndexableProduct(p)) continue;
    const list = byWorkspace.get(p.workspace_id) || [];
    list.push(p);
    byWorkspace.set(p.workspace_id, list);
  }

  const entries: SitemapEntry[] = [];
  for (const store of stores) {
    const slug = (store.store_slug || "").trim();
    const list = byWorkspace.get(store.workspace_id) || [];
    if (!slug || list.length === 0) continue;
    const base = `${storeBaseUrl(store, platformBaseUrl)}/store/${encodeURIComponent(slug)}`;
    const latest = list.reduce((acc, p) => (p.updated_at && p.updated_at > acc ? p.updated_at : acc), store.updated_at || "");
    entries.push({ loc: base, lastmod: day(latest), changefreq: "daily", priority: "0.8" });
    for (const p of list) {
      const productSlug = (p.store_slug || "").trim() || p.id;
      entries.push({
        loc: `${base}/product/${encodeURIComponent(productSlug)}`,
        lastmod: day(p.updated_at),
        changefreq: "weekly",
        priority: "0.7",
      });
    }
  }
  return entries;
}
