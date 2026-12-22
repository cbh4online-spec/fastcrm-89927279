/**
 * /llms.txt, /robots.txt e /sitemap.xml de UMA loja com domínio próprio.
 *
 * Tudo sai das definições da própria loja (store_settings) e do que a loja mostra:
 * nada é inventado (campo vazio = linha omitida) e nenhum texto da plataforma entra aqui.
 * Servido por store-public-files; src/lib/store/storePublicFiles.ts reexporta para os testes.
 * Sem dependências externas: corre em Deno e no browser.
 */
import { evaluateStorePurchase, parseStoreAvailabilityDefault, type AvailabilityFacts } from "./storeAvailability.ts";
import { storeCategoryPath, storeCategorySlugs } from "./storeCategoryPath.ts";
import { visibleCategoryIds } from "./storeCategoryVisibility.ts";
import { isPlatformHost, normalizeStoreHost } from "./storeHost.ts";
import { isIndexableProduct, storeBaseUrl, type SitemapProduct } from "./storeSitemap.ts";

export const STORE_PUBLIC_FILES = ["llms.txt", "robots.txt", "sitemap.xml"] as const;
export type StorePublicFile = (typeof STORE_PUBLIC_FILES)[number];

export interface PublicFilesStore {
  workspace_id: string;
  store_name: string | null;
  store_description?: string | null | undefined;
  store_slug: string | null;
  custom_domain: string | null;
  prices_include_vat?: boolean | null | undefined;
  vat_rate?: number | string | null | undefined;
  seller_legal_name?: string | null | undefined;
  seller_tax_id?: string | null | undefined;
  seller_address?: string | null | undefined;
  delivery_business_days?: number | null | undefined;
  /** store_settings.store_policies (contacto, devoluções, entregas, garantia). */
  store_policies?: unknown;
  /** store_settings.business_page ({ enabled }) — página «Empresas». */
  business_page?: unknown;
  product_page_config?: unknown;
}

export interface PublicFilesCategory {
  id: string;
  workspace_id: string;
  parent_id: string | null;
  name: string | null;
  slug?: string | null | undefined;
  position?: number | null | undefined;
  store_visible: boolean | null;
  is_active?: boolean | null | undefined;
}

export interface PublicFilesProduct extends SitemapProduct, AvailabilityFacts {
  store_category_id?: string | null | undefined;
}

export interface PublicFilesCategoryLink {
  id: string;
  name: string;
  url: string;
  isRoot: boolean;
  lastmod: string | null;
}

/** Páginas da loja que os motores de busca não devem seguir: checkout e área de cliente. */
export const STORE_PRIVATE_PATHS = [
  "checkout", "success", "cancel", "orders", "order/", "downloads", "wishlist",
  "loyalty", "referrals", "gift-cards", "recover/",
] as const;

/** Agentes nomeados no robots.txt (um só grupo: um grupo por bot anularia os Disallow). */
export const STORE_ROBOTS_AGENTS = [
  "*", "Googlebot", "Bingbot", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot",
  "Perplexity-User", "Google-Extended", "ClaudeBot", "Claude-Web", "anthropic-ai", "Applebot",
  "Applebot-Extended", "CCBot", "Amazonbot", "facebookexternalhit", "Twitterbot", "LinkedInBot",
] as const;

function line(v: unknown): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
}

function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function escapeXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]!));
}

function day(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

/**
 * Endereço base da loja no seu domínio próprio; null quando a loja não tem domínio próprio,
 * o domínio é da plataforma ou falta o nome/slug (nesse caso servem-se os ficheiros fixos).
 */
export function storePublicBase(store: PublicFilesStore): { origin: string; storeUrl: string } | null {
  const host = normalizeStoreHost(store.custom_domain);
  const slug = line(store.store_slug);
  if (!host || isPlatformHost(host) || !slug || !line(store.store_name)) return null;
  const origin = storeBaseUrl({ ...store, custom_domain: store.custom_domain }, "");
  return { origin, storeUrl: `${origin}/store/${encodeURIComponent(slug)}` };
}

/** Fichas que entram nos ficheiros: indexáveis (descrição + imagem) e à venda agora (nunca esgotadas). */
export function listedStoreProducts(store: PublicFilesStore, products: PublicFilesProduct[]): PublicFilesProduct[] {
  const storeDefault = parseStoreAvailabilityDefault(store.product_page_config, store.delivery_business_days);
  return products.filter(
    (p) => p.workspace_id === store.workspace_id && isIndexableProduct(p) && evaluateStorePurchase(p, 1, storeDefault).ok,
  );
}

/** Categorias visíveis na loja com pelo menos uma ficha listada (contando as subcategorias). */
export function storeCategoryLinks(
  store: PublicFilesStore,
  categories: PublicFilesCategory[],
  listed: PublicFilesProduct[],
): PublicFilesCategoryLink[] {
  const base = storePublicBase(store);
  if (!base) return [];
  const visible = visibleCategoryIds(categories, store.workspace_id);
  const slugs = storeCategorySlugs(categories, store.workspace_id);
  const byId = new Map(categories.map((c) => [c.id, c]));
  const latest = new Map<string, string | null>();
  for (const p of listed) {
    let id = p.store_category_id || null;
    const seen = new Set<string>();
    while (id && visible.has(id) && !seen.has(id)) {
      seen.add(id);
      const prev = latest.get(id);
      const mine = p.updated_at || null;
      latest.set(id, prev === undefined ? mine : mine && (!prev || mine > prev) ? mine : prev);
      id = byId.get(id)?.parent_id || null;
    }
  }
  return categories
    .filter((c) => latest.has(c.id) && slugs.has(c.id) && line(c.name))
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || line(a.name).localeCompare(line(b.name), "pt"))
    .map((c) => ({
      id: c.id,
      name: line(c.name),
      url: `${base.origin}${storeCategoryPath(line(store.store_slug), slugs.get(c.id)!)}`,
      isRoot: !c.parent_id,
      lastmod: day(latest.get(c.id)),
    }));
}

export function buildStoreRobotsTxt(store: PublicFilesStore): string | null {
  const base = storePublicBase(store);
  if (!base) return null;
  const storePath = `/store/${encodeURIComponent(line(store.store_slug))}`;
  return [
    `# ${line(store.store_name)} — robots.txt`,
    "# Um só grupo para todos os agentes (pesquisa e assistentes de IA).",
    ...STORE_ROBOTS_AGENTS.map((a) => `User-agent: ${a}`),
    "Allow: /",
    "# Checkout e área de cliente",
    ...STORE_PRIVATE_PATHS.map((p) => `Disallow: ${storePath}/${p}`),
    "Disallow: /client",
    "Disallow: /dashboard",
    "Disallow: /auth",
    "Disallow: /reset-password",
    "",
    `Sitemap: ${base.origin}/sitemap.xml`,
    "",
  ].join("\n");
}

function mdText(s: string): string {
  return s.replace(/[[\]]/g, "");
}

export function buildStoreLlmsTxt(
  store: PublicFilesStore,
  categories: PublicFilesCategory[],
  products: PublicFilesProduct[],
): string | null {
  const base = storePublicBase(store);
  if (!base) return null;
  const policies = obj(store.store_policies);
  const contact = obj(policies["contact"]);
  const returns = obj(policies["returns"]);
  const hasBusinessPage = obj(store.business_page)["enabled"] === true;
  const listed = listedStoreProducts(store, products);
  const mainCategories = storeCategoryLinks(store, categories, listed).filter((c) => c.isRoot);

  const out: string[] = [`# ${line(store.store_name)}`, ""];
  const description = line(store.store_description);
  if (description) out.push(`> ${description}`, "");

  const facts: string[] = [];
  const seller = line(store.seller_legal_name);
  if (seller) {
    const nif = line(store.seller_tax_id);
    const address = line(store.seller_address);
    facts.push(`- Quem vende: ${seller}${nif ? ` (NIF ${nif})` : ""}${address ? `, ${address}` : ""}.`);
  }
  // «O que vende» é o resumo acima (descrição da loja); aqui só factos que o complementam.
  facts.push(
    hasBusinessPage
      ? `- A quem vende: particulares e empresas (pedido de orçamento para empresas em ${base.storeUrl}/empresas).`
      : "- A quem vende: particulares.",
  );
  const vat = Number(store.vat_rate);
  if (Number.isFinite(vat) && vat > 0 && typeof store.prices_include_vat === "boolean") {
    const rate = String(vat).replace(".", ",");
    facts.push(
      store.prices_include_vat
        ? `- Preços: os preços apresentados incluem IVA à taxa de ${rate}%.`
        : `- Preços: os preços apresentados não incluem IVA (acresce IVA à taxa de ${rate}%).`,
    );
  }
  const delivery = line(obj(policies["delivery_terms"])["text"]);
  if (delivery) facts.push(`- Entregas e portes: ${delivery}`);
  const returnsText = [line(returns["text"]), line(returns["costs"])].filter(Boolean).join(" ");
  if (returnsText) facts.push(`- Devoluções: ${returnsText}`);
  const warranty = line(obj(policies["warranty"])["text"]);
  if (warranty) facts.push(`- Garantia: ${warranty}`);
  const contactParts = [line(contact["email"]), line(contact["phone"])].filter(Boolean);
  if (contactParts.length) facts.push(`- Contacto: ${contactParts.join(" · ")}`);
  out.push(...facts, "");

  out.push("## Loja", "", `- [${mdText(line(store.store_name))}](${base.storeUrl}): catálogo completo, com preço e disponibilidade em cada produto.`);
  if (hasBusinessPage) out.push(`- [Empresas](${base.storeUrl}/empresas): pedido de orçamento para empresas.`);
  out.push(`- [Condições de venda](${base.storeUrl}/terms): entregas, devoluções, garantia e dados do vendedor.`, "");

  if (mainCategories.length) {
    out.push("## Categorias", "", ...mainCategories.map((c) => `- [${mdText(c.name)}](${c.url})`), "");
  }
  return out.join("\n");
}

export interface StoreSitemapUrl {
  loc: string;
  /** Só de uma data real da página (última alteração de uma ficha); ausente = omitido. */
  lastmod: string | null;
}

export function buildStoreSitemapUrls(
  store: PublicFilesStore,
  categories: PublicFilesCategory[],
  products: PublicFilesProduct[],
): StoreSitemapUrl[] | null {
  const base = storePublicBase(store);
  if (!base) return null;
  const listed = listedStoreProducts(store, products);
  const newest = listed.reduce<string | null>((acc, p) => (p.updated_at && (!acc || p.updated_at > acc) ? p.updated_at : acc), null);
  return [
    { loc: base.storeUrl, lastmod: day(newest) },
    ...storeCategoryLinks(store, categories, listed).map((c) => ({ loc: c.url, lastmod: c.lastmod })),
    ...listed.map((p) => ({
      loc: `${base.storeUrl}/product/${encodeURIComponent(line(p.store_slug) || p.id)}`,
      lastmod: day(p.updated_at),
    })),
  ].slice(0, 50000);
}

export function buildStoreSitemapXml(
  store: PublicFilesStore,
  categories: PublicFilesCategory[],
  products: PublicFilesProduct[],
): string | null {
  const urls = buildStoreSitemapUrls(store, categories, products);
  if (!urls) return null;
  const body = urls
    .map((u) => `  <url>\n    <loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ""}\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function buildStorePublicFile(
  file: StorePublicFile,
  store: PublicFilesStore,
  categories: PublicFilesCategory[],
  products: PublicFilesProduct[],
): string | null {
  if (file === "robots.txt") return buildStoreRobotsTxt(store);
  if (file === "llms.txt") return buildStoreLlmsTxt(store, categories, products);
  return buildStoreSitemapXml(store, categories, products);
}
