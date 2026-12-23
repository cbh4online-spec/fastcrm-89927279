import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

const { rpc, from } = vi.hoisted(() => ({
  rpc: vi.fn(async () => ({ data: [], error: null })),
  from: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc, from } }));

import {
  productMainImage,
  renderStoreBoot,
  type StoreBoot,
} from "../../../supabase/functions/_shared/storeBoot";
import { readStoreBoot, resetStoreBootForTests } from "./storeBoot";
import {
  prefetchStorefront,
  publicStoreSettingsQuery,
  publicStoreTemplateQuery,
  resolveStoreQuery,
} from "./storefrontReads";

const boot: StoreBoot = {
  at: 1_000,
  workspaceId: "ws-1",
  slug: "loja",
  settings: { store_name: "Loja </script><script>alert(1)</script>" },
  template: { sections: [] },
};

afterEach(() => {
  document.head.innerHTML = "";
  resetStoreBootForTests();
  vi.clearAllMocks();
});

describe("renderStoreBoot", () => {
  it("os dados voltam iguais e nunca fecham a etiqueta", () => {
    const html = renderStoreBoot(boot, null);
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    document.head.innerHTML = html;
    expect(readStoreBoot()).toEqual(boot);
  });

  it("antecipa só a imagem do tamanho do ecrã", () => {
    document.head.innerHTML = renderStoreBoot(boot, {
      desktop: "https://x.pt/a.png?a=1&b=2",
      mobile: "https://x.pt/m.png",
    });
    const links = [...document.head.querySelectorAll("link")];
    expect(links.map((l) => [l.getAttribute("href"), l.media])).toEqual([
      ["https://x.pt/m.png", "(max-width: 639px)"],
      ["https://x.pt/a.png?a=1&b=2", "(min-width: 640px)"],
    ]);
  });
});

describe("productMainImage", () => {
  it("usa a imagem principal e recusa endereços que não sejam https", () => {
    const images = ["https://x.pt/1.png", "https://x.pt/2.png"];
    expect(productMainImage({ images, primary_image_index: 1 })?.desktop).toBe(
      "https://x.pt/2.png",
    );
    expect(productMainImage({ images, primary_image_index: 9 })?.desktop).toBe(
      "https://x.pt/1.png",
    );
    expect(productMainImage({ images: ["javascript:alert(1)"] })).toBeNull();
    expect(productMainImage(undefined)).toBeNull();
  });
});

describe("prefetchStorefront com os dados do HTML", () => {
  it("enche a cache sem ir buscar a loja, as definições nem o template", async () => {
    document.head.innerHTML = renderStoreBoot(boot, null);
    const client = new QueryClient();
    await prefetchStorefront(client, {
      hostname: "loja.pt",
      pathname: "/",
    });
    expect(client.getQueryData(resolveStoreQuery("loja").queryKey)).toEqual({
      workspaceId: "ws-1",
      slug: "loja",
    });
    const settings = publicStoreSettingsQuery("ws-1").queryKey;
    expect(client.getQueryData(settings)).toEqual(boot.settings);
    // Com a idade verdadeira, para a página os voltar a pedir.
    expect(client.getQueryState(settings)?.dataUpdatedAt).toBe(1_000);
    expect(
      client.getQueryData(publicStoreTemplateQuery("ws-1").queryKey),
    ).toEqual(boot.template);
    expect(from).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("dados estragados contam como não terem vindo", () => {
    document.head.innerHTML = `<script type="application/json" id="store-boot">{"at":</script>`;
    expect(readStoreBoot()).toBeNull();
  });
});
