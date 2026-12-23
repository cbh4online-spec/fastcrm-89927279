import { describe, expect, it } from "vitest";
import { storeCategoryHref } from "./categoryUrlParam";
import {
  categoryTrail,
  descendantCategoryIds,
  slugifyCategoryName,
  storeCategorySlugs,
} from "./storeCategoryPath";
import {
  buildCategoryPageMeta,
  buildMissingCategoryMeta,
  buildMissingProductMeta,
  buildProductPageMeta,
  buildStorePageMeta,
  findCategoryIdBySlug,
  parseStorePagePath,
  renderStorePageBody,
  renderStorePageHead,
  type PageMetaCategory,
  type PageMetaProduct,
  type PageMetaStore,
} from "./storePageMeta";

const WS = "11111111-1111-4111-8111-111111111111";
const cat = (
  id: string,
  name: string,
  extra: Partial<PageMetaCategory> = {},
): PageMetaCategory => ({
  id,
  workspace_id: WS,
  parent_id: null,
  name,
  slug: null,
  description: null,
  position: 0,
  store_visible: true,
  is_active: true,
  ...extra,
});
const CATS = [
  cat("a", "Videovigilância", { slug: "videovigilancia" }),
  cat("b", "Câmaras IP e Wi-Fi", {
    parent_id: "a",
    description: "Câmaras para ver no telemóvel.",
  }),
  cat("c", "Sirenes"),
  cat("d", "Sirenes", { parent_id: "a" }),
  cat("h", "Interna", { slug: "interna", store_visible: false }),
];
const store = {
  workspace_id: WS,
  store_name: "Vigia Total",
  store_description: "Loja de segurança",
  store_slug: "ajax",
  custom_domain: "vigiatotal.com",
  logo_url: null,
  banner_url: null,
  delivery_business_days: null,
  product_page_config: null,
} as unknown as PageMetaStore;
const ORIGIN = "https://vigiatotal.com";

describe("endereços das categorias", () => {
  it("tira acentos e símbolos do nome", () => {
    expect(slugifyCategoryName("Câmaras IP e Wi-Fi")).toBe(
      "camaras-ip-e-wi-fi",
    );
  });
  it("usa o slug guardado, evita repetidos e deixa de fora as escondidas", () => {
    const slugs = storeCategorySlugs(CATS, WS);
    expect(slugs.get("a")).toBe("videovigilancia");
    expect(slugs.get("c")).toBe("sirenes");
    expect(slugs.get("d")).toBe("sirenes-videovigilancia");
    expect(slugs.has("h")).toBe(false);
    expect(new Set(slugs.values()).size).toBe(slugs.size);
  });
  it("não depende da ordem em que as categorias chegam", () => {
    expect([...storeCategorySlugs([...CATS].reverse(), WS)].sort()).toEqual(
      [...storeCategorySlugs(CATS, WS)].sort(),
    );
  });
  it("caminho e categorias de baixo", () => {
    expect(categoryTrail(CATS, "b").map((c) => c.id)).toEqual(["a", "b"]);
    expect(descendantCategoryIds(CATS, "a").sort()).toEqual(["a", "b", "d"]);
  });
  it("link da loja mantém os outros parâmetros; sem slug usa ?category=", () => {
    const slugs = storeCategorySlugs(CATS, WS);
    const params = new URLSearchParams("utm_source=meta&category=c");
    expect(storeCategoryHref("ajax", slugs, params, "a")).toBe(
      "/store/ajax/categoria/videovigilancia?utm_source=meta",
    );
    expect(
      storeCategoryHref("ajax", undefined, new URLSearchParams(), "a"),
    ).toBe("/store/ajax?category=a");
    expect(storeCategoryHref(undefined, undefined, params, "a")).toBe(
      "?utm_source=meta&category=a",
    );
  });
});

describe("página de categoria antes do JavaScript", () => {
  const products = [{ id: "p1", name: "Câmara X", store_slug: "camara-x" }];
  it("tem título, descrição, canonical, H1 e links próprios", () => {
    const route = parseStorePagePath(
      "/store/ajax/categoria/camaras-ip-e-wi-fi",
      store,
    );
    expect(route).toEqual({ kind: "category", slug: "camaras-ip-e-wi-fi" });
    const id = findCategoryIdBySlug(store, CATS, "camaras-ip-e-wi-fi")!;
    const meta = buildCategoryPageMeta(store, CATS, id, products)!;
    expect(meta.canonical).toBe(
      `${ORIGIN}/store/ajax/categoria/camaras-ip-e-wi-fi`,
    );
    expect(meta.title).toContain("Câmaras IP e Wi-Fi");
    expect(meta.title).toContain("Vigia Total");
    expect(meta.description).toContain("Câmaras para ver no telemóvel.");
    expect(meta.robots).toBeNull();
    const body = renderStorePageBody(meta);
    expect(body).toContain("<h1>Câmaras IP e Wi-Fi</h1>");
    expect(body).toContain(`href="${ORIGIN}/store/ajax/product/camara-x"`);
    expect(renderStorePageHead(meta)).toContain(
      `<link rel="canonical" href="${meta.canonical}"`,
    );
  });
  it("vazia não se indexa; inexistente ou escondida responde 404", () => {
    expect(buildCategoryPageMeta(store, CATS, "c", [])!.robots).toBe(
      "noindex,follow",
    );
    expect(findCategoryIdBySlug(store, CATS, "interna")).toBeNull();
    expect(buildMissingCategoryMeta(store, "interna")).toMatchObject({
      status: 404,
      robots: "noindex,follow",
    });
    expect(buildMissingProductMeta(store, "nao-existe")).toMatchObject({
      status: 404,
    });
  });
});

describe("página inicial e ficha", () => {
  it("usa o título escolhido e liga às categorias visíveis", () => {
    const meta = buildStorePageMeta(
      {
        ...store,
        product_page_config: { seo_home_title: "Alarmes e câmaras" },
      } as PageMetaStore,
      { kind: "store" },
      CATS,
    )!;
    expect(meta.title).toBe("Alarmes e câmaras | Vigia Total");
    expect(meta.links!.map((l) => l.url)).toContain(
      `${ORIGIN}/store/ajax/categoria/videovigilancia`,
    );
    expect(JSON.stringify(meta.links)).not.toContain("interna");
    expect(buildStorePageMeta(store, { kind: "store" })!.title).toBe(
      "Vigia Total",
    );
  });
  it("a ficha leva o caminho completo da categoria", () => {
    const product = {
      id: "p1",
      name: "Câmara X",
      store_slug: "camara-x",
      store_category_id: "b",
      base_price: 10,
      currency: "EUR",
    } as unknown as PageMetaProduct;
    const json = JSON.stringify(
      buildProductPageMeta(store, product, CATS)!.jsonLd,
    );
    expect(json).toContain("/categoria/videovigilancia");
    expect(json).toContain("/categoria/camaras-ip-e-wi-fi");
  });
});
