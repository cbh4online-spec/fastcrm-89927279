import { describe, expect, it } from "vitest";
import {
  buildMissingProductMeta,
  buildProductPageMeta,
  buildStorePageMeta,
  parseStorePagePath,
  renderStorePageBody,
  renderStorePageHead,
  type PageMetaProduct,
  type PageMetaStore,
} from "@/lib/store/storePageMeta";
import { storeFeedPrice } from "../../../supabase/functions/_shared/storeFeedPrice";

const store: PageMetaStore = {
  workspace_id: "w-vigia",
  store_name: "Vigia Total",
  store_description: "Sistemas de alarme sem fios Ajax para casas e empresas.",
  store_slug: "ajax",
  custom_domain: "vigiatotal.com",
  banner_url: "https://cdn.example/banner.png",
};

const product: PageMetaProduct = {
  id: "fdf17525-a838-457a-8fbf-d8df02515d2d",
  name: "Câmara IP Bullet X-Security XS-IPB025S-5PW-TIOC",
  store_slug: "xs-ipb025s-5pw-tioc",
  short_description: "Câmara de videovigilância IP bullet de 5 MP com tecnologia TIOC e áudio bidirecional.",
  base_price: 101.24,
  currency: "EUR",
  images: ["https://cdn.example/a.png", "https://cdn.example/b.jpg"],
  primary_image_index: 0,
  sku: "XS-IPB025S-5PW-TIOC",
  brand: "X-Security",
  gtin: null,
  barcode: "8435325498256",
  schema_type: "Product",
  stock_status: "available",
  track_stock: false,
};

const jsonLdOf = (head: string) =>
  [...head.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

describe("metadados das páginas da loja com domínio próprio", () => {
  it("ficha: título com produto e loja, canonical e og:url no domínio da loja, JSON-LD Product com preço do feed", () => {
    const head = renderStorePageHead(buildProductPageMeta(store, product)!);
    const url = "https://vigiatotal.com/store/ajax/product/xs-ipb025s-5pw-tioc";
    expect(head).toContain("<title>Câmara IP Bullet X-Security XS-IPB025S-5PW-TIOC | Vigia Total</title>");
    expect(head).toContain(`<link rel="canonical" href="${url}"/>`);
    expect(head).toContain(`<meta property="og:url" content="${url}"/>`);
    expect(head).toContain('<meta property="og:title" content="Câmara IP Bullet X-Security XS-IPB025S-5PW-TIOC"/>');
    expect(head).toContain('<meta property="og:image" content="https://cdn.example/a.png"/>');
    expect(head).toContain('<meta property="og:site_name" content="Vigia Total"/>');
    expect(head).toContain('<meta name="description" content="Câmara de videovigilância IP bullet');
    expect(head).not.toContain('name="robots"');
    expect(head).not.toMatch(/fastcrm/i);

    const ld = jsonLdOf(head).find((j) => j["@type"] === "Product");
    expect(ld.offers).toEqual({
      "@type": "Offer",
      price: storeFeedPrice(101.24),
      priceCurrency: "EUR",
      availability: "https://schema.org/InStock",
      url,
    });
    expect(ld.offers.price).toBe("101.24");
    expect(ld.brand).toEqual({ "@type": "Brand", name: "X-Security" });
    // gtin: usa o código de barras quando o campo gtin está vazio
    expect(ld.gtin).toBe("8435325498256");
    expect(ld.sku).toBe("XS-IPB025S-5PW-TIOC");
  });

  it("ficha sem código de barras não leva gtin; esgotada publica OutOfStock", () => {
    const meta = buildProductPageMeta(store, { ...product, barcode: null, track_stock: true, stock_quantity: 0 })!;
    const ld = jsonLdOf(renderStorePageHead(meta)).find((j) => j["@type"] === "Product");
    expect(ld).not.toHaveProperty("gtin");
    expect(ld.offers.availability).toBe("https://schema.org/OutOfStock");
  });

  it("ficha «preço sob consulta» ou incompleta não publica dados de produto", () => {
    const onRequest = renderStorePageHead(buildProductPageMeta(store, { ...product, price_on_request: true })!);
    expect(jsonLdOf(onRequest).some((j) => j["@type"] === "Product")).toBe(false);
    expect(onRequest).not.toContain("product:price:amount");

    const thin = buildProductPageMeta(store, { ...product, short_description: null, images: [] })!;
    expect(thin.robots).toBe("noindex,follow");
    expect(jsonLdOf(renderStorePageHead(thin)).some((j) => j["@type"] === "Product")).toBe(false);
  });

  it("ficha: só aceita canonical próprio dentro da mesma loja", () => {
    const other = buildProductPageMeta(store, { ...product, canonical_url: "https://outra.pt/store/ajax/product/x" })!;
    expect(other.canonical).toBe("https://vigiatotal.com/store/ajax/product/xs-ipb025s-5pw-tioc");
    const own = buildProductPageMeta(store, { ...product, canonical_url: "https://vigiatotal.com/store/ajax/product/novo" })!;
    expect(own.canonical).toBe("https://vigiatotal.com/store/ajax/product/novo");
  });

  it("loja: título e descrição da loja, na raiz e em /store/<slug>", () => {
    for (const path of ["/", "/store/ajax", "/store/ajax/"]) {
      const route = parseStorePagePath(path, store)!;
      expect(route.kind).toBe("store");
      const head = renderStorePageHead(buildStorePageMeta(store, route as { kind: "store" })!);
      expect(head).toContain("<title>Vigia Total</title>");
      expect(head).toContain('<meta name="description" content="Sistemas de alarme sem fios Ajax para casas e empresas."/>');
      expect(head).toContain('<link rel="canonical" href="https://vigiatotal.com/store/ajax"/>');
      expect(jsonLdOf(head)[0]["@type"]).toBe("Store");
      expect(head).not.toMatch(/fastcrm/i);
    }
  });

  it("categoria visível: título e canonical da categoria", () => {
    const meta = buildStorePageMeta(store, { kind: "store" }, { id: "c1", name: "Alarmes" })!;
    expect(meta.title).toBe("Alarmes | Vigia Total");
    expect(meta.canonical).toBe("https://vigiatotal.com/store/ajax?category=c1");
  });

  it("caminhos: ficha, checkout (não indexar), outras páginas e caminhos de fora da loja", () => {
    expect(parseStorePagePath("/store/ajax/product/kit%20a", store)).toEqual({ kind: "product", ref: "kit a" });
    expect(parseStorePagePath("/store/w-vigia/success", store)?.kind).toBe("private");
    const checkout = parseStorePagePath("/store/ajax/checkout", store)!;
    expect(checkout.kind).toBe("private");
    expect(buildStorePageMeta(store, checkout as { kind: "private"; path: string })!.robots).toBe("noindex,nofollow");
    const terms = parseStorePagePath("/store/ajax/terms", store)!;
    const termsMeta = buildStorePageMeta(store, terms as { kind: "page"; path: string; section: string })!;
    expect(termsMeta.title).toBe("Condições de venda | Vigia Total");
    expect(termsMeta.canonical).toBe("https://vigiatotal.com/store/ajax/terms");
    expect(parseStorePagePath("/store/outra-loja/product/x", store)).toBeNull();
    expect(parseStorePagePath("/dashboard", store)).toBeNull();
  });

  it("ficha inexistente: página da loja sem indexar; loja sem domínio próprio não gera nada", () => {
    const missing = buildMissingProductMeta(store, "nao-existe")!;
    expect(missing.robots).toBe("noindex,follow");
    expect(missing.title).toBe("Vigia Total");
    expect(buildProductPageMeta({ ...store, custom_domain: "fastcrm.metodopare.ai" }, product)).toBeNull();
    expect(buildStorePageMeta({ ...store, custom_domain: null }, { kind: "store" })).toBeNull();
  });

  it("texto da loja nunca sai como HTML nem fecha o <script>", () => {
    const meta = buildProductPageMeta(store, {
      ...product,
      name: 'Kit "Pro" <b>',
      short_description: 'Descrição com </script><script>alert(1)</script> e "aspas" suficientemente longa.',
    })!;
    const head = renderStorePageHead(meta);
    expect(head).toContain("<title>Kit &quot;Pro&quot; &lt;b&gt; | Vigia Total</title>");
    expect(head).not.toContain("</script><script>alert");
    expect(head.match(/<\/script>/g)!.length).toBe(jsonLdOf(head).length);
    expect(renderStorePageBody(meta)).toContain("<h1>Kit &quot;Pro&quot; &lt;b&gt;</h1>");
  });

  it("usa o título e a descrição que a ficha usa (título próprio, descrição do AI Commerce, nome arrumado)", () => {
    const own = buildProductPageMeta(store, { ...product, seo_title: "Câmara IP X-Security 5MP TIOC" })!;
    expect(own.title).toBe("Câmara IP X-Security 5MP TIOC | Vigia Total");
    expect(buildProductPageMeta(store, { ...product, seo_title: "Câmara 5MP — Vigia Total" })!.title).toBe("Câmara 5MP — Vigia Total");

    const ai = buildProductPageMeta(store, {
      ...product,
      short_description: null,
      ai_short_description: "Câmara IP bullet de 5 MP com dissuasão ativa e áudio bidirecional.",
    })!;
    expect(ai.robots).toBeNull();
    expect(ai.description).toContain("dissuasão ativa");
    expect(ai.jsonLd.some((j) => j["@type"] === "Product")).toBe(true);

    const tidy = buildProductPageMeta(store, { ...product, name: "Detector de movimento Ajax -" })!;
    expect(tidy.ogTitle).toBe("Detetor de movimento Ajax");
  });
});
