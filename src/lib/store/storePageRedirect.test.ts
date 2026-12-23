import { describe, expect, it } from "vitest";
import {
  parseStorePagePath,
  storePageRedirect,
  type PageMetaStore,
} from "./storePageMeta";

const store: PageMetaStore = {
  workspace_id: "11111111-1111-4111-8111-111111111111",
  store_name: "Vigia Total",
  store_description: null,
  store_slug: "ajax",
  custom_domain: "vigiatotal.com",
  logo_url: null,
  banner_url: null,
  delivery_business_days: null,
  product_page_config: null,
};
const redirect = (path: string, slug: string | null) =>
  storePageRedirect(store, path, parseStorePagePath(path, store)!, slug);

describe("storePageRedirect", () => {
  it("encaminha o endereço antigo de uma ficha para o atual", () => {
    expect(
      redirect("/store/ajax/product/sf-b029g-3ke", "camara-ip-sf-b029g-3ke"),
    ).toBe("/store/ajax/product/camara-ip-sf-b029g-3ke");
  });

  it("encaminha maiúsculas e a barra no fim", () => {
    expect(redirect("/store/ajax/product/AJ-HUB2-B", "aj-hub2-b")).toBe(
      "/store/ajax/product/aj-hub2-b",
    );
    expect(redirect("/store/ajax/product/aj-hub2-b/", "aj-hub2-b")).toBe(
      "/store/ajax/product/aj-hub2-b",
    );
    expect(redirect("/store/ajax/categoria/Sirenes", "sirenes")).toBe(
      "/store/ajax/categoria/sirenes",
    );
  });

  it("não encaminha o endereço certo, fichas inexistentes nem outras páginas", () => {
    expect(redirect("/store/ajax/product/aj-hub2-b", "aj-hub2-b")).toBeNull();
    expect(redirect("/store/ajax/categoria/sirenes", "sirenes")).toBeNull();
    expect(redirect("/store/ajax/product/nao-existe", null)).toBeNull();
    expect(redirect("/store/ajax/cart/", "x")).toBeNull();
  });
});
