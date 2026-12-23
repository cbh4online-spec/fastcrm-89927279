/**
 * Metadados (título, descrição, canonical, og:*, JSON-LD) das páginas de UMA loja com domínio próprio,
 * para o HTML que chega antes do JavaScript.
 *
 * Mesmas regras da loja depois de carregar (ProductSeoHead / StoreSeoHead): título «Nome | Loja»,
 * JSON-LD Product só em fichas completas, disponibilidade pelas regras de storeAvailability e preço
 * igual ao do feed (storeFeedPrice). Nada é inventado e nenhum texto da plataforma entra aqui.
 * Servido por store-page-meta; src/lib/store/storePageMeta.ts reexporta para os testes.
 * Sem dependências externas: corre em Deno e no browser.
 */
import {
  parseStoreAvailabilityDefault,
  schemaAvailability,
  storeAvailabilityDisplay,
  type AvailabilityFacts,
} from "./storeAvailability.ts";
import { parseFaviconUrl } from "./storeFavicon.ts";
import { formatStoreTitle } from "./storeDisplayTitle.ts";
import type { CategoryContent, CategoryInline } from "./storeCategoryContent.ts";
import { categoryTrail, STORE_CATEGORY_SEGMENT, storeCategoryPath, storeCategorySlugs, type CategoryPathNode } from "./storeCategoryPath.ts";
import { storeListPageCount, storeListPageName, storeListPageUrl } from "./storeListPage.ts";
import {
  storeCategoryPageDescription,
  storeCategoryPageTitle,
  storeHomePageTitle,
  storeProductPageDescription,
  storeProductPageTitle,
} from "./storeSeoTitle.ts";
import { storeFeedPrice } from "./storeFeedPrice.ts";
import { isCustomDomainPathAllowed } from "./storeHost.ts";
import { STORE_PRIVATE_PATHS, storePublicBase, type PublicFilesStore } from "./storePublicFiles.ts";

export interface PageMetaStore extends PublicFilesStore {
  logo_url?: string | null | undefined;
  banner_url?: string | null | undefined;
}

export interface PageMetaProduct extends AvailabilityFacts {
  id: string;
  name: string | null;
  store_slug: string | null;
  short_description?: string | null | undefined;
  seo_title?: string | null | undefined;
  seo_description?: string | null | undefined;
  /** Descrição curta do AI Commerce (só quando ativo), usada como a ficha a usa. */
  ai_short_description?: string | null | undefined;
  base_price?: number | string | null | undefined;
  currency?: string | null | undefined;
  price_on_request?: boolean | null | undefined;
  images?: string[] | null | undefined;
  primary_image_index?: number | null | undefined;
  sku?: string | null | undefined;
  mpn?: string | null | undefined;
  brand?: string | null | undefined;
  gtin?: string | null | undefined;
  barcode?: string | null | undefined;
  schema_type?: string | null | undefined;
  canonical_url?: string | null | undefined;
  store_category_id?: string | null | undefined;
}

export interface PageMetaCategory extends CategoryPathNode {
  description?: string | null | undefined;
  position?: number | null | undefined;
}

export interface PageMetaLink {
  name: string;
  url: string;
}

export type StorePageRoute =
  | { kind: "store" }
  | { kind: "product"; ref: string }
  /** Categoria com endereço próprio (/store/<loja>/categoria/<nome>). */
  | { kind: "category"; slug: string }
  /** Outra página pública da loja (condições, empresas, páginas legais). */
  | { kind: "page"; path: string; section: string }
  /** Checkout e área de cliente: nunca indexar. */
  | { kind: "private"; path: string };

export interface StorePageMeta {
  title: string;
  description: string;
  canonical: string;
  /** Valor de <meta name="robots">; null = indexável. */
  robots: string | null;
  siteName: string;
  /** Ícone do separador desta loja; vazio = fica o da plataforma. */
  favicon: string;
  ogTitle: string;
  ogType: "website" | "product";
  image: { url: string; width: string; height: string; alt: string | null } | null;
  /** Etiquetas extra de produto (product:price:amount, …). */
  properties: [string, string][];
  jsonLd: Record<string, unknown>[];
  /** Título visível (<h1>) do resumo sem JavaScript; ausente = ogTitle. */
  heading?: string | undefined;
  /** Links que a página também mostra (categorias, produtos), para quem não corre JavaScript. */
  links?: PageMetaLink[] | undefined;
  /** Texto e perguntas da categoria, iguais aos da página. */
  content?: CategoryContent | null | undefined;
  /** 404 = a página não existe; ausente = 200. */
  status?: 404 | undefined;
}

const ALLOWED_SCHEMA_TYPES = ["Product", "SoftwareApplication", "Service", "Course"];
const SECTION_TITLES: Record<string, string> = { terms: "Condições de venda", privacy: "Política de privacidade", cookies: "Política de cookies", empresas: "Empresas" };
const STORE_FALLBACK_DESCRIPTION = "Explore os nossos produtos e serviços";

function line(v: unknown): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

function decodeSegment(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/**
 * Que página da loja é este caminho; null quando o caminho não é desta loja
 * (no domínio próprio só abrem a raiz, as páginas da loja e as páginas legais).
 */
export function parseStorePagePath(pathname: string, store: PageMetaStore): StorePageRoute | null {
  const slug = line(store.store_slug);
  const path = ((pathname || "/").split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/";
  if (!slug || !isCustomDomainPathAllowed(path, slug, store.workspace_id)) return null;
  if (path === "/") return { kind: "store" };
  if (!path.startsWith("/store/")) return { kind: "page", path, section: path.slice(1) };
  const rest = path.split("/").slice(3);
  if (rest.length === 0) return { kind: "store" };
  if (rest[0] === STORE_CATEGORY_SEGMENT && rest[1]) return { kind: "category", slug: decodeSegment(rest[1]) };
  if (rest[0] === "product" && rest[1]) return { kind: "product", ref: decodeSegment(rest[1]) };
  const tail = `${rest.join("/")}/`;
  const isPrivate = STORE_PRIVATE_PATHS.some((p) => tail.startsWith(p.endsWith("/") ? p : `${p}/`));
  return isPrivate ? { kind: "private", path } : { kind: "page", path, section: rest[0]! };
}

/**
 * Endereço certo de uma ficha ou categoria quando o pedido é outro (endereço antigo, id,
 * maiúsculas ou barra no fim); null quando já é o certo.
 */
export function storePageRedirect(
  store: PageMetaStore,
  path: string,
  route: StorePageRoute,
  slug: string | null | undefined,
): string | null {
  if (!slug || (route.kind !== "product" && route.kind !== "category")) return null;
  const asked = route.kind === "product" ? route.ref : route.slug;
  if (asked === slug && !path.endsWith("/")) return null;
  const storeSlug = line(store.store_slug);
  return route.kind === "category"
    ? storeCategoryPath(storeSlug, slug)
    : `/store/${encodeURIComponent(storeSlug)}/product/${encodeURIComponent(slug)}`;
}

function imageMeta(url: string, width: string, height: string, alt: string | null): StorePageMeta["image"] {
  return { url, width, height, alt };
}

function storeImage(store: PageMetaStore): StorePageMeta["image"] {
  const banner = line(store.banner_url);
  const logo = line(store.logo_url);
  if (banner) return imageMeta(banner, "1200", "630", null);
  return logo ? imageMeta(logo, "800", "800", null) : null;
}

function storeFavicon(store: PageMetaStore): string {
  const config = store.product_page_config;
  return parseFaviconUrl(config && typeof config === "object" ? (config as Record<string, unknown>)["favicon_url"] : "");
}

/** Texto do título da página inicial escolhido pela loja (Definições da Loja → Branding). */
function homeTitleOf(store: PageMetaStore): unknown {
  const config = store.product_page_config;
  return config && typeof config === "object" ? (config as Record<string, unknown>)["seo_home_title"] : "";
}

function byPosition(a: PageMetaCategory, b: PageMetaCategory): number {
  return (a.position ?? 0) - (b.position ?? 0) || line(a.name).localeCompare(line(b.name), "pt");
}

/** Categorias visíveis com endereço, prontas a listar. */
function categoryLinks(store: PageMetaStore, categories: PageMetaCategory[], origin: string) {
  const slugs = storeCategorySlugs(categories, store.workspace_id);
  const url = (id: string) => `${origin}${storeCategoryPath(line(store.store_slug), slugs.get(id)!)}`;
  const children = (parentId: string | null) =>
    categories.filter((c) => slugs.has(c.id) && (c.parent_id || null) === parentId && line(c.name)).sort(byPosition);
  const link = (c: PageMetaCategory): PageMetaLink => ({ name: line(c.name), url: url(c.id) });
  return { slugs, url, children, link };
}

/** Id da categoria visível com este texto no endereço; null quando não existe. */
export function findCategoryIdBySlug(store: PageMetaStore, categories: PageMetaCategory[], slug: string): string | null {
  for (const [id, s] of storeCategorySlugs(categories, store.workspace_id)) if (s === slug) return id;
  return null;
}

function breadcrumb(items: PageMetaLink[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((i, n) => ({ "@type": "ListItem", position: n + 1, name: i.name, item: i.url })),
  };
}

/** Página de uma categoria visível: título, descrição, canonical, subcategorias e produtos. */
export function buildCategoryPageMeta(
  store: PageMetaStore,
  categories: PageMetaCategory[],
  categoryId: string,
  products: Array<{ id: string; name: string | null; store_slug: string | null }>,
  content: CategoryContent | null = null,
  /** Página da lista: `products` são só os desta página, `total` os da categoria toda. */
  list: { page: number; total: number } = { page: 1, total: products.length },
): StorePageMeta | null {
  const base = storePublicBase(store);
  const home = buildStorePageMeta(store, { kind: "store" });
  const category = categories.find((c) => c.id === categoryId);
  if (!base || !home || !category || !line(category.name)) return null;
  const nav = categoryLinks(store, categories, base.origin);
  if (!nav.slugs.has(categoryId)) return null;
  const storeName = line(store.store_name);
  const subcategories = nav.children(categoryId);
  const trail = categoryTrail(categories, categoryId).map(nav.link);
  const { page } = list;
  const pageLink = (n: number): PageMetaLink => ({ name: `Página ${n}`, url: storeListPageUrl(nav.url(categoryId), n) });
  const title = storeCategoryPageTitle(storeListPageName(line(category.name), page), storeName);
  const productLinks = products.map((p) => ({
    name: formatStoreTitle(line(p.name)),
    url: `${base.storeUrl}/product/${encodeURIComponent(line(p.store_slug) || p.id)}`,
  }));
  return {
    ...home,
    title,
    ogTitle: title,
    heading: storeListPageName(line(category.name), page),
    description: storeCategoryPageDescription(category, subcategories.map((c) => c.name), storeName),
    canonical: storeListPageUrl(nav.url(categoryId), page),
    // Categoria sem nenhum produto à venda: não vale a pena no Google enquanto estiver vazia.
    robots: products.length ? null : "noindex,follow",
    jsonLd: [breadcrumb([{ name: storeName, url: base.storeUrl }, ...trail])],
    links: [
      ...trail.slice(0, -1),
      ...subcategories.map(nav.link),
      ...productLinks,
      ...(page > 1 ? [pageLink(page - 1)] : []),
      ...(page < storeListPageCount(list.total) ? [pageLink(page + 1)] : []),
    ],
    // O texto da categoria fica só na primeira página, para não se repetir.
    ...(content && page === 1 ? { content } : {}),
  };
}

/** Categoria que não existe ou não está visível. */
export function buildMissingCategoryMeta(store: PageMetaStore, slug: string): StorePageMeta | null {
  const base = storePublicBase(store);
  const meta = buildStorePageMeta(store, { kind: "store" });
  if (!base || !meta) return null;
  return {
    ...meta,
    canonical: `${base.origin}${storeCategoryPath(line(store.store_slug), slug)}`,
    robots: "noindex,follow",
    jsonLd: [],
    status: 404,
  };
}

/** Página da loja (raiz e catálogo, outras páginas públicas, checkout). */
export function buildStorePageMeta(
  store: PageMetaStore,
  route: Exclude<StorePageRoute, { kind: "product" } | { kind: "category" }>,
  categories: PageMetaCategory[] = [],
): StorePageMeta | null {
  const base = storePublicBase(store);
  if (!base) return null;
  const storeName = line(store.store_name);
  const description = line(store.store_description) || STORE_FALLBACK_DESCRIPTION;
  const sectionTitle = route.kind === "page" ? SECTION_TITLES[route.section] : "";
  const canonical =
    route.kind === "store"
      ? base.storeUrl
      : `${base.origin}${route.path}`;
  const title = sectionTitle
    ? `${sectionTitle} | ${storeName}`
    : route.kind === "store"
      ? storeHomePageTitle(homeTitleOf(store), storeName)
      : storeName;
  const logo = line(store.logo_url);
  const nav = categoryLinks(store, categories, base.origin);
  const links = route.kind === "store" ? nav.children(null).flatMap((c) => [nav.link(c), ...nav.children(c.id).map(nav.link)]) : [];
  return {
    title,
    description,
    canonical,
    robots: route.kind === "private" ? "noindex,nofollow" : null,
    siteName: storeName,
    favicon: storeFavicon(store),
    ogTitle: title,
    ogType: "website",
    image: storeImage(store),
    properties: [],
    jsonLd:
      route.kind === "store"
        ? [
            {
              "@context": "https://schema.org",
              "@type": "Store",
              name: storeName,
              description: line(store.store_description),
              url: base.storeUrl,
              ...(logo ? { logo } : {}),
            },
          ]
        : [],
    ...(links.length ? { links } : {}),
  };
}

/** Ficha que não existe (ou já não está publicada): página da loja, sem indexar. */
export function buildMissingProductMeta(store: PageMetaStore, ref: string): StorePageMeta | null {
  const base = storePublicBase(store);
  const meta = buildStorePageMeta(store, { kind: "store" });
  if (!base || !meta) return null;
  return {
    ...meta,
    canonical: `${base.storeUrl}/product/${encodeURIComponent(ref)}`,
    robots: "noindex,follow",
    jsonLd: [],
    status: 404,
  };
}

/** Ficha de produto: mesmos dados que a página mostra depois de carregar. */
export function buildProductPageMeta(
  store: PageMetaStore,
  product: PageMetaProduct,
  categories: PageMetaCategory[] = [],
): StorePageMeta | null {
  const base = storePublicBase(store);
  const name = formatStoreTitle(line(product.name));
  if (!base || !name) return null;
  const storeName = line(store.store_name);
  // Título próprio da ficha, sempre com o nome da loja.
  const seoTitle = line(product.seo_title);
  const title = storeProductPageTitle(name, seoTitle, storeName);
  const defaultCanonical = `${base.storeUrl}/product/${encodeURIComponent(line(product.store_slug) || product.id)}`;
  // Só aceita o canonical da ficha se apontar para esta própria loja.
  const ownCanonical = line(product.canonical_url);
  const canonical = ownCanonical.startsWith(`${base.storeUrl}/`) ? ownCanonical : defaultCanonical;
  const description =
    storeProductPageDescription(product.seo_description, product.short_description, product.ai_short_description) || name;
  const images = (Array.isArray(product.images) ? product.images : []).filter(
    (u): u is string => typeof u === "string" && u.length > 0,
  );
  const primary = images[typeof product.primary_image_index === "number" ? product.primary_image_index : 0] || images[0] || "";
  // Fichas incompletas (sem descrição própria ou sem imagem) não são indexadas nem levam dados de produto.
  const isComplete = description !== name && description.length >= 40 && !!primary;

  const basePrice = Number(product.base_price);
  const hasPrice = product.price_on_request !== true && Number.isFinite(basePrice) && basePrice > 0;
  const price = hasPrice ? storeFeedPrice(basePrice) : null;
  const currency = line(product.currency) || "EUR";
  const brand = line(product.brand);
  const sku = line(product.sku);
  const mpn = line(product.mpn);
  const gtin = line(product.gtin) || line(product.barcode);
  const availability = schemaAvailability(
    storeAvailabilityDisplay(product, parseStoreAvailabilityDefault(store.product_page_config, store.delivery_business_days)),
  );
  const schemaType = ALLOWED_SCHEMA_TYPES.includes(line(product.schema_type)) ? line(product.schema_type) : "Product";

  const properties: [string, string][] = [];
  if (price) properties.push(["product:price:amount", price], ["product:price:currency", currency]);
  if (brand) properties.push(["product:brand", brand]);
  if (sku) properties.push(["product:retailer_item_id", sku]);

  const jsonLd: Record<string, unknown>[] = [];
  if (isComplete && price) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": schemaType,
      name,
      description,
      image: images,
      ...(sku ? { sku } : {}),
      ...(mpn ? { mpn } : {}),
      ...(gtin ? { gtin } : {}),
      ...(brand ? { brand: { "@type": "Brand", name: brand } } : {}),
      offers: { "@type": "Offer", price, priceCurrency: currency, availability, url: canonical },
    });
  }
  const nav = categoryLinks(store, categories, base.origin);
  const categoryId = product.store_category_id || "";
  const trail = nav.slugs.has(categoryId) ? categoryTrail(categories, categoryId).map(nav.link) : [];
  jsonLd.push(breadcrumb([{ name: storeName, url: base.storeUrl }, ...trail, { name, url: canonical }]));

  return {
    title,
    description,
    canonical,
    robots: isComplete ? null : "noindex,follow",
    siteName: storeName,
    favicon: storeFavicon(store),
    ogTitle: seoTitle ? title : name,
    ogType: "product",
    image: primary ? imageMeta(primary, "800", "800", description) : null,
    properties,
    jsonLd,
    ...(trail.length ? { links: trail } : {}),
  };
}

function imageType(url: string): string {
  const path = url.split("?")[0]!.toLowerCase();
  return path.endsWith(".png") ? "image/png" : path.endsWith(".webp") ? "image/webp" : "image/jpeg";
}

/** Etiquetas a pôr no <head> (as da plataforma são retiradas por quem serve a página). */
export function renderStorePageHead(meta: StorePageMeta): string {
  const tag = (attr: "name" | "property", key: string, content: string) =>
    `<meta ${attr}="${escapeHtml(key)}" content="${escapeHtml(content)}"/>`;
  const out = [
    `<title>${escapeHtml(meta.title)}</title>`,
    tag("name", "description", meta.description),
    ...(meta.robots ? [tag("name", "robots", meta.robots)] : []),
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}"/>`,
    // Quem serve a página só retira os ícones da plataforma quando estes vêm aqui.
    ...(meta.favicon
      ? ["icon", "apple-touch-icon"].map((rel) => `<link rel="${rel}" href="${escapeHtml(meta.favicon)}"/>`)
      : []),
    tag("property", "og:title", meta.ogTitle),
    tag("property", "og:description", meta.description),
    tag("property", "og:type", meta.ogType),
    tag("property", "og:url", meta.canonical),
    tag("property", "og:site_name", meta.siteName),
    tag("property", "og:locale", "pt_PT"),
  ];
  if (meta.image) {
    out.push(
      tag("property", "og:image", meta.image.url),
      tag("property", "og:image:width", meta.image.width),
      tag("property", "og:image:height", meta.image.height),
      tag("property", "og:image:type", imageType(meta.image.url)),
    );
    if (meta.image.alt) out.push(tag("property", "og:image:alt", meta.image.alt));
  }
  out.push(...meta.properties.map(([key, content]) => tag("property", key, content)));
  out.push(
    tag("name", "twitter:card", "summary_large_image"),
    tag("name", "twitter:title", meta.ogTitle),
    tag("name", "twitter:description", meta.description),
  );
  if (meta.image) out.push(tag("name", "twitter:image", meta.image.url));
  // «<» escapado para o JSON nunca fechar a etiqueta <script>.
  out.push(
    ...meta.jsonLd.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`),
  );
  return out.join("\n");
}

function renderInline(parts: CategoryInline[]): string {
  return parts
    .map((p) => (p.href ? `<a href="${escapeHtml(p.href)}">${escapeHtml(p.text)}</a>` : escapeHtml(p.text)))
    .join("");
}

function renderCategoryContent(content: CategoryContent): string {
  const text = content.blocks.map((b) => (b.type === "heading" ? `<h2>${renderInline(b.parts)}</h2>` : `<p>${renderInline(b.parts)}</p>`));
  const faq = content.faq.map((f) => `<h3>${escapeHtml(f.question)}</h3><p>${renderInline(f.answer)}</p>`);
  return [...text, ...(faq.length ? ["<h2>Perguntas frequentes</h2>", ...faq] : [])].join("");
}

/** Texto visível a quem não corre JavaScript (substitui o resumo da plataforma dentro de #root). */
export function renderStorePageBody(meta: StorePageMeta): string {
  const links = (meta.links || []).map((l) => `<li><a href="${escapeHtml(l.url)}">${escapeHtml(l.name)}</a></li>`).join("");
  return `<h1>${escapeHtml(meta.heading || meta.ogTitle)}</h1><p>${escapeHtml(meta.description)}</p>${links ? `<ul>${links}</ul>` : ""}${meta.content ? renderCategoryContent(meta.content) : ""}<p><a href="${escapeHtml(meta.canonical)}">${escapeHtml(meta.siteName)}</a></p>`;
}
