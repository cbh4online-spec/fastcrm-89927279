import { describe, expect, it } from "vitest";
import { buildProductFeedXml } from "../../../supabase/functions/_shared/storeProductFeed";
import { storeCategoryHref } from "./categoryUrlParam";
import {
  parseStoreListPage,
  STORE_LIST_PAGE_SIZE,
  storeListPageCount,
  storeListPageUrl,
} from "./storeListPage";
import {
  buildCategoryPageMeta,
  type PageMetaCategory,
  type PageMetaStore,
} from "./storePageMeta";

const WS = "11111111-1111-4111-8111-111111111111";
const store: PageMetaStore = {
  workspace_id: WS,
  store_name: "Vigia Total",
  store_description: null,
  store_slug: "ajax",
  custom_domain: "vigiatotal.com",
  logo_url: null,
  banner_url: null,
  delivery_business_days: null,
  product_page_config: null,
};
const category: PageMetaCategory = {
  id: "c",
  workspace_id: WS,
  parent_id: null,
  name: "Sirenes",
  slug: null,
  description: null,
  position: 0,
  store_visible: true,
  is_active: true,
};
const products = [{ id: "p1", name: "Sirene", store_slug: "sirene-x" }];
const URL_BASE = "https://vigiatotal.com/store/ajax/categoria/sirenes";
const page = (n: number, total: number) =>
  buildCategoryPageMeta(
    store,
    [category],
    "c",
    products,
    { sections: [], faq: [] } as never,
    { page: n, total },
  )!;
const pageLinks = (n: number, total: number) =>
  page(n, total)
    .links!.filter((l) => l.name.startsWith("Página"))
    .map((l) => l.url);

describe("páginas de uma categoria", () => {
  it("lê só números de página válidos", () => {
    expect(
      ["2", "15", "1", "0", "-1", "2a", "", null].map(parseStoreListPage),
    ).toEqual([2, 15, 1, 1, 1, 1, 1, 1]);
  });

  it("a primeira página nunca leva o parâmetro", () => {
    expect(storeListPageUrl("/x", 1)).toBe("/x");
    expect(storeListPageUrl("/x", 2)).toBe("/x?page=2");
    expect(storeListPageCount(STORE_LIST_PAGE_SIZE)).toBe(1);
    expect(storeListPageCount(STORE_LIST_PAGE_SIZE + 1)).toBe(2);
    expect(storeListPageCount(0)).toBe(1);
  });

  it("cada página tem canonical e título próprios e liga às vizinhas", () => {
    const total = STORE_LIST_PAGE_SIZE * 3;
    expect(page(1, total).canonical).toBe(URL_BASE);
    expect(page(2, total).canonical).toBe(`${URL_BASE}?page=2`);
    expect(page(2, total).title).toBe("Sirenes, página 2 | Vigia Total");
    expect(pageLinks(1, total)).toEqual([`${URL_BASE}?page=2`]);
    expect(pageLinks(2, total)).toEqual([URL_BASE, `${URL_BASE}?page=3`]);
    expect(pageLinks(3, total)).toEqual([`${URL_BASE}?page=2`]);
    expect(pageLinks(1, 10)).toEqual([]);
  });

  it("o texto da categoria fica só na primeira página", () => {
    expect(page(1, 100).content).toBeTruthy();
    expect(page(2, 100).content).toBeUndefined();
  });

  it("mudar de categoria não leva a página da lista", () => {
    const params = new URLSearchParams("page=3&utm_source=meta");
    expect(
      storeCategoryHref("ajax", new Map([["c", "sirenes"]]), params, "c"),
    ).toBe("/store/ajax/categoria/sirenes?utm_source=meta");
  });
});

describe("endereços nos feeds", () => {
  const link = (custom_domain: string | null, product_page_config: unknown) =>
    /<g:link>([^<]+)/.exec(
      buildProductFeedXml({
        slug: "ajax",
        settings: {
          workspace_id: WS,
          store_name: "Vigia Total",
          custom_domain,
          hide_out_of_stock: false,
          product_page_config,
        },
        products: [
          {
            id: "p1",
            name: "Sirene",
            sku: "X",
            store_slug: "sirene-x",
            base_price: 10,
          },
        ] as never,
        categories: [],
        shippingMethods: [],
      }).xml,
    )?.[1];

  it("usa os curtos só na loja que os tem ligados no domínio próprio", () => {
    const on = { short_addresses: true };
    expect(link("vigiatotal.com", on)).toBe(
      "https://vigiatotal.com/product/sirene-x",
    );
    expect(link("vigiatotal.com", {})).toBe(
      "https://vigiatotal.com/store/ajax/product/sirene-x",
    );
    expect(link(null, on)).toContain("/store/ajax/product/sirene-x");
  });
});
