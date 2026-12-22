import { readFileSync, readdirSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import {
  resetShortStoreSlugForTests,
  shortenStoreUrls,
  shortStoreRewrite,
  STORE_SHORT_SECTIONS,
  toInternalStorePath,
  toShortStorePath,
  visibleStoreUrl,
} from "./storeShortPath";
import { storeConsentKey } from "./storeConsent";

const O = "https://vigiatotal.com";

describe("caminhos curtos da loja", () => {
  it("traduz nos dois sentidos", () => {
    for (const [short, long] of [
      ["/", "/store/ajax"],
      ["/categoria/sirenes", "/store/ajax/categoria/sirenes"],
      ["/product/hub-2", "/store/ajax/product/hub-2"],
      ["/checkout", "/store/ajax/checkout"],
    ] as const) {
      expect(toInternalStorePath(short, "ajax")).toBe(long);
      expect(toShortStorePath(long, "ajax")).toBe(short);
    }
  });
  it("não mexe no que não é desta loja", () => {
    expect(toInternalStorePath("/login", "ajax")).toBe("/login");
    expect(toInternalStorePath("/store/ajax/orders", "ajax")).toBe(
      "/store/ajax/orders",
    );
    for (const p of [
      "/store/ajax-2/product/x",
      "/store/ajax/desconhecida",
      "/dashboard",
    ])
      expect(toShortStorePath(p, "ajax")).toBe(p);
  });
  it("a lista cobre todas as páginas de /store/<loja> e é igual à do Worker", () => {
    const routes = readdirSync("src/routes/store/$workspaceSlug", {
      withFileTypes: true,
    })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    expect([...STORE_SHORT_SECTIONS]).toEqual(routes.sort());
    const worker = readFileSync("cloudflare-worker-store-domain.js", "utf8");
    const list = /const STORE_SECTIONS = \[([^\]]+)\]/.exec(worker)![1]!;
    expect(list.match(/"([^"]+)"/g)!.map((s) => s.slice(1, -1))).toEqual([
      ...STORE_SHORT_SECTIONS,
    ]);
  });
});

describe("shortenStoreUrls", () => {
  const s = (t: string) => shortenStoreUrls(t, O, "ajax");
  it("encurta HTML, JSON-LD, sitemap e robots.txt", () => {
    expect(s(`<loc>${O}/store/ajax</loc>`)).toBe(`<loc>${O}/</loc>`);
    expect(s(`<loc>${O}/store/ajax/product/x</loc>`)).toBe(
      `<loc>${O}/product/x</loc>`,
    );
    expect(s('<a href="/store/ajax/categoria/sirenes">')).toBe(
      '<a href="/categoria/sirenes">',
    );
    expect(s(`"url":"${O}/store/ajax","x":1`)).toBe(`"url":"${O}/","x":1`);
    expect(
      s("Disallow: /store/ajax/order/\nDisallow: /store/ajax/orders"),
    ).toBe("Disallow: /order/\nDisallow: /orders");
  });
  it("não toca noutros sites, imagens nem noutras lojas", () => {
    for (const t of [
      "https://cdn.pt/store/ajax/product/x.jpg",
      `${O}/store/ajax-2/product/x`,
      `${O}/store/ajax/desconhecida`,
    ])
      expect(s(t)).toBe(t);
  });
});

describe("no browser", () => {
  afterEach(() => {
    document.head.innerHTML = "";
    window.history.replaceState(null, "", "/");
    resetShortStoreSlugForTests();
  });
  it("sem a etiqueta do Worker, nada muda", () => {
    resetShortStoreSlugForTests();
    expect(shortStoreRewrite()).toBeUndefined();
    const url = `${window.location.origin}/store/ajax/categoria/x`;
    expect(visibleStoreUrl(url)).toBe(url);
  });
  it("com a etiqueta, encurta os endereços e mantém a chave dos cookies da loja", () => {
    document.head.innerHTML = '<meta name="store-root" content="ajax">';
    resetShortStoreSlugForTests();
    window.history.replaceState(null, "", "/categoria/x");
    expect(storeConsentKey()).toBe("store_cookie_consent:ajax");
    expect(
      visibleStoreUrl(`${window.location.origin}/store/ajax/categoria/x?a=1`),
    ).toBe(`${window.location.origin}/categoria/x?a=1`);
    expect(visibleStoreUrl("https://outro.pt/store/ajax/categoria/x")).toBe(
      "https://outro.pt/store/ajax/categoria/x",
    );
  });
});
