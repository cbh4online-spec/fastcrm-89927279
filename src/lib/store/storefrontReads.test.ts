import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { firstSlideImage } from "./storeBoot";
import { storefrontFromPath } from "./storefrontReads";

describe("storefrontFromPath", () => {
  it("lê a loja do endereço e distingue a página inicial", () => {
    expect(storefrontFromPath("/store/ajax")).toEqual({
      slug: "ajax",
      isHome: true,
    });
    expect(storefrontFromPath("/store/ajax/")).toEqual({
      slug: "ajax",
      isHome: true,
    });
    expect(storefrontFromPath("/store/ajax/categoria/alarmes")).toEqual({
      slug: "ajax",
      isHome: false,
    });
    expect(storefrontFromPath("/dashboard/store")).toBeNull();
    expect(storefrontFromPath("/store/%E0%A4%A")).toBeNull();
  });
});

describe("firstSlideImage", () => {
  const hero = [{ id: "hero", visible: true }];
  const slides = [
    { imageUrl: "https://x.pt/a.png", mobileImageUrl: "https://x.pt/m.png" },
  ];

  it("devolve as imagens do primeiro slide", () => {
    expect(firstSlideImage({ sections: hero, slides })).toEqual({
      desktop: "https://x.pt/a.png",
      mobile: "https://x.pt/m.png",
    });
    expect(
      firstSlideImage({
        sections: hero,
        slides: [{ imageUrl: "https://x.pt/a.png" }],
      })?.mobile,
    ).toBe("https://x.pt/a.png");
  });

  it("não pede nada quando o destaque não aparece ou não tem imagem", () => {
    expect(firstSlideImage(null)).toBeNull();
    expect(
      firstSlideImage({ sections: [{ id: "hero", visible: false }], slides }),
    ).toBeNull();
    expect(firstSlideImage({ slides })).toBeNull();
    expect(
      firstSlideImage({ sections: hero, slides: [{ title: "Só texto" }] }),
    ).toBeNull();
  });
});
