import { describe, expect, it } from "vitest";
import {
  buildStoreLlmsTxt,
  buildStorePublicFile,
  buildStoreRobotsTxt,
  buildStoreSitemapUrls,
  buildStoreSitemapXml,
  type PublicFilesCategory,
  type PublicFilesProduct,
  type PublicFilesStore,
} from "@/lib/store/storePublicFiles";

const W = "w-vigia";
const desc = "Kit de alarme profissional com central, detetor com câmara e comando.";

const store: PublicFilesStore = {
  workspace_id: W,
  store_name: "Vigia Total",
  store_description: "Sistemas de alarme sem fios Ajax para casas e empresas.",
  store_slug: "ajax",
  custom_domain: "vigiatotal.com",
  prices_include_vat: true,
  vat_rate: 23,
  seller_legal_name: "Simples & Divertido, Lda.",
  seller_tax_id: "509625690",
  seller_address: "Rua Gil Vicente, n.º 36, 2785-064 São Domingos de Rana",
  store_policies: {
    contact: { email: "loja@vigiatotal.com", phone: "+351 925 990 747" },
    delivery_terms: { text: "Portugal Continental: portes de 5,90 €, grátis em encomendas a partir de 100 €." },
    returns: { text: "Pode devolver qualquer produto no prazo de 14 dias.", costs: "Custos de devolução a cargo do cliente." },
  },
  business_page: { enabled: true },
};

const categories: PublicFilesCategory[] = [
  { id: "c-alarmes", workspace_id: W, parent_id: null, name: "Alarmes", position: 1, store_visible: true, is_active: true },
  { id: "c-detetores", workspace_id: W, parent_id: "c-alarmes", name: "Detetores", position: 1, store_visible: true, is_active: true },
  { id: "c-oculta", workspace_id: W, parent_id: null, name: "Interna", position: 2, store_visible: false, is_active: true },
  { id: "c-vazia", workspace_id: W, parent_id: null, name: "Sem produtos", position: 3, store_visible: true, is_active: true },
  { id: "c-outra", workspace_id: "outro", parent_id: null, name: "De outra loja", position: 0, store_visible: true, is_active: true },
];

const product = (over: Partial<PublicFilesProduct>): PublicFilesProduct => ({
  id: "p",
  workspace_id: W,
  name: "Produto",
  store_slug: null,
  short_description: desc,
  images: ["a.jpg"],
  updated_at: "2026-12-04T10:00:00Z",
  stock_status: "available",
  track_stock: true,
  stock_quantity: 5,
  stock_reserved: 0,
  store_category_id: "c-detetores",
  ...over,
});

const products: PublicFilesProduct[] = [
  product({ id: "p1", store_slug: "kit-ajax", updated_at: "2026-12-10T09:00:00Z" }),
  product({ id: "p2", store_slug: "esgotado", stock_quantity: 0 }),
  product({ id: "p3", store_slug: "marcado-esgotado", stock_status: "out_of_stock" }),
  product({ id: "p4", store_slug: "reservado", stock_quantity: 2, stock_reserved: 2 }),
  product({ id: "p5", store_slug: "sem-foto", images: [] }),
  product({ id: "p6", store_slug: "indisponivel", store_availability: { mode: "unavailable" } }),
  product({ id: "p7", store_slug: "oculta", store_category_id: "c-oculta", updated_at: null }),
  product({ id: "p8", workspace_id: "outro", store_slug: "de-outra-loja", store_category_id: "c-outra" }),
];

describe("ficheiros públicos da loja com domínio próprio", () => {
  it("llms.txt: nome, vendedor, público, IVA, portes, devoluções, contacto e categorias no domínio da loja", () => {
    const txt = buildStoreLlmsTxt(store, categories, products)!;
    expect(txt.startsWith("# Vigia Total\n")).toBe(true);
    expect(txt).toContain("> Sistemas de alarme sem fios Ajax para casas e empresas.");
    expect(txt).toContain("Quem vende: Simples & Divertido, Lda. (NIF 509625690)");
    expect(txt).toContain("A quem vende: particulares e empresas");
    expect(txt).toContain("incluem IVA à taxa de 23%");
    expect(txt).toContain("grátis em encomendas a partir de 100 €");
    expect(txt).toContain("no prazo de 14 dias");
    expect(txt).toContain("Contacto: loja@vigiatotal.com · +351 925 990 747");
    expect(txt).toContain("- [Alarmes](https://vigiatotal.com/store/ajax?category=c-alarmes)");
    // só categorias principais, visíveis e com fichas à venda
    expect(txt).not.toContain("Detetores");
    expect(txt).not.toContain("Interna");
    expect(txt).not.toContain("Sem produtos");
    expect(txt).not.toContain("De outra loja");
    expect(txt).not.toMatch(/fastcrm|instala/i);
    for (const url of txt.match(/https?:\/\/[^\s)]+/g) ?? []) expect(url.startsWith("https://vigiatotal.com/")).toBe(true);
  });

  it("llms.txt: nada é inventado quando a loja não indicou o dado", () => {
    const txt = buildStoreLlmsTxt(
      { workspace_id: W, store_name: "Loja Nova", store_slug: "nova", custom_domain: "lojanova.pt" },
      [],
      [],
    )!;
    expect(txt).toContain("# Loja Nova");
    expect(txt).toContain("A quem vende: particulares.");
    expect(txt).not.toMatch(/IVA|Devoluções|Entregas|Contacto|Quem vende|## Categorias/);
  });

  it("robots.txt: permite a loja e os assistentes de IA, bloqueia checkout e área de cliente", () => {
    const txt = buildStoreRobotsTxt(store)!;
    for (const bot of ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Google-Extended", "ClaudeBot"]) {
      expect(txt).toContain(`User-agent: ${bot}\n`);
    }
    expect(txt).toContain("User-agent: *\n");
    expect(txt).toContain("\nAllow: /\n");
    expect(txt).toContain("Disallow: /store/ajax/checkout");
    expect(txt).toContain("Disallow: /store/ajax/orders");
    expect(txt).toContain("Disallow: /client");
    expect(txt).toContain("\nSitemap: https://vigiatotal.com/sitemap.xml\n");
    expect(txt.match(/^Sitemap:/gm)).toHaveLength(1);
    // um só grupo: nenhuma linha em branco entre os agentes e as regras
    expect(txt.split("\nSitemap:")[0].trim()).not.toContain("\n\n");
    expect(txt).not.toMatch(/fastcrm/i);
  });

  it("sitemap.xml: loja, categorias com fichas e só fichas à venda, tudo no domínio próprio", () => {
    const urls = buildStoreSitemapUrls(store, categories, products)!;
    expect(urls.map((u) => u.loc)).toEqual([
      "https://vigiatotal.com/store/ajax",
      "https://vigiatotal.com/store/ajax?category=c-alarmes",
      "https://vigiatotal.com/store/ajax?category=c-detetores",
      "https://vigiatotal.com/store/ajax/product/kit-ajax",
      "https://vigiatotal.com/store/ajax/product/oculta",
    ]);
    // datas só das fichas; sem data real não há <lastmod>
    expect(urls[0].lastmod).toBe("2026-12-10");
    expect(urls[4].lastmod).toBeNull();

    const xml = buildStoreSitemapXml(store, categories, products)!;
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    const locs = Array.from(doc.querySelectorAll("loc")).map((n) => n.textContent || "");
    expect(locs).toHaveLength(5);
    expect(locs.every((l) => l.startsWith("https://vigiatotal.com/"))).toBe(true);
    expect(xml).not.toMatch(/esgotado|reservado|sem-foto|indisponivel|de-outra-loja/);
    expect(doc.querySelectorAll("lastmod")).toHaveLength(4);
  });

  it("«Por encomenda» vende sem stock e entra; domínio com www e maiúsculas é normalizado", () => {
    const urls = buildStoreSitemapUrls(
      { ...store, custom_domain: "https://WWW.VigiaTotal.com/" },
      categories,
      [product({ id: "p9", store_slug: "por-encomenda", stock_quantity: 0, store_availability: { mode: "made_to_order" } })],
    )!;
    expect(urls.map((u) => u.loc)).toContain("https://www.vigiatotal.com/store/ajax/product/por-encomenda");
  });

  it("sem domínio próprio, com domínio da plataforma ou sem nome: não gera nada (ficam os ficheiros fixos)", () => {
    for (const custom_domain of [null, "", "fastcrm.metodopare.ai", "fastcrm.lovable.app"]) {
      for (const file of ["llms.txt", "robots.txt", "sitemap.xml"] as const) {
        expect(buildStorePublicFile(file, { ...store, custom_domain }, categories, products)).toBeNull();
      }
    }
    expect(buildStoreRobotsTxt({ ...store, store_name: " " })).toBeNull();
    expect(buildStoreLlmsTxt({ ...store, store_slug: null }, categories, products)).toBeNull();
  });
});
