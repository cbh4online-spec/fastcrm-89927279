import { beforeEach, describe, expect, it } from "vitest";
import { applyStoreFavicon, parseFaviconUrl } from "./storeFavicon";
import { buildStorePageMeta, renderStorePageHead } from "./storePageMeta";

const ICON = "https://exemplo.pt/favicon-1.png";
const PLATFORM =
  '<link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48"><link rel="apple-touch-icon" href="/favicon-192.png">';

describe("ícone do separador da loja", () => {
  beforeEach(() => {
    document.head.innerHTML = PLATFORM;
  });

  it("só aceita endereços https sem caracteres que saiam da etiqueta", () => {
    expect(parseFaviconUrl(` ${ICON} `)).toBe(ICON);
    for (const bad of [
      null,
      1,
      "",
      "http://a.pt/x.png",
      "javascript:alert(1)",
      "/x.png",
      'https://a.pt/"><script>',
    ]) {
      expect(parseFaviconUrl(bad)).toBe("");
    }
  });

  it("troca os ícones da plataforma e repõe-nos ao sair da loja", () => {
    const restore = applyStoreFavicon(ICON);
    const links = Array.from(document.head.querySelectorAll("link"));
    expect(links.map((l) => l.getAttribute("href"))).toEqual([ICON, ICON]);
    expect(links[0]?.hasAttribute("sizes")).toBe(false);
    restore();
    expect(document.head.innerHTML).toBe(PLATFORM);
  });

  it("cria as etiquetas quando a página não tem nenhuma", () => {
    document.head.innerHTML = "";
    const restore = applyStoreFavicon(ICON);
    expect(document.head.querySelectorAll("link")).toHaveLength(2);
    restore();
    expect(document.head.innerHTML).toBe("");
  });

  it("vai no HTML inicial do domínio próprio só quando a loja tem ícone", () => {
    const store = {
      workspace_id: "ws-1",
      store_name: "Loja",
      store_description: null,
      store_slug: "loja",
      custom_domain: "loja.pt",
    };
    const head = (config: unknown) =>
      renderStorePageHead(
        buildStorePageMeta(
          { ...store, product_page_config: config },
          { kind: "store" },
        )!,
      );
    expect(head({ favicon_url: ICON })).toContain(
      `<link rel="icon" href="${ICON}"/>`,
    );
    expect(head({ favicon_url: ICON })).toContain(
      `<link rel="apple-touch-icon" href="${ICON}"/>`,
    );
    expect(head({})).not.toContain('rel="icon"');
  });
});
