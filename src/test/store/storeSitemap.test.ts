import { describe, expect, it } from "vitest";
import { buildStoreSitemapEntries, isIndexableProduct, storeBaseUrl } from "../../../supabase/functions/_shared/storeSitemap";

const desc = "Kit de alarme profissional com central, detetor com câmara e comando.";

describe("storeSitemap", () => {
  it("usa o domínio próprio quando existe", () => {
    expect(storeBaseUrl({ workspace_id: "w", store_slug: "ajax", custom_domain: "https://VigiaTotal.com/" }, "https://fastcrm.metodopare.ai"))
      .toBe("https://vigiatotal.com");
    expect(storeBaseUrl({ workspace_id: "w", store_slug: "ajax", custom_domain: null }, "https://fastcrm.metodopare.ai/"))
      .toBe("https://fastcrm.metodopare.ai");
  });

  it("só aceita fichas com descrição própria e imagem (como o ProductSeoHead)", () => {
    expect(isIndexableProduct({ id: "1", workspace_id: "w", name: "X", store_slug: null, short_description: desc, images: ["a.jpg"] })).toBe(true);
    expect(isIndexableProduct({ id: "2", workspace_id: "w", name: "X", store_slug: null, short_description: "curta", images: ["a.jpg"] })).toBe(false);
    expect(isIndexableProduct({ id: "3", workspace_id: "w", name: "X", store_slug: null, short_description: desc, images: [] })).toBe(false);
  });

  it("gera a loja e as fichas, e ignora lojas sem fichas indexáveis", () => {
    const entries = buildStoreSitemapEntries(
      [
        { workspace_id: "w1", store_slug: "ajax", custom_domain: null },
        { workspace_id: "w2", store_slug: "vazia", custom_domain: null },
      ],
      [
        { id: "p1", workspace_id: "w1", name: "Kit", store_slug: "kit-ajax", short_description: desc, images: ["a.jpg"], updated_at: "2026-12-04T10:00:00Z" },
        { id: "p2", workspace_id: "w1", name: "Sem foto", store_slug: null, short_description: desc, images: [] },
        { id: "p3", workspace_id: "w2", name: "Curta", store_slug: null, short_description: "curta", images: ["b.jpg"] },
      ],
      "https://fastcrm.metodopare.ai",
      "2026-12-10",
    );
    expect(entries.map((e) => e.loc)).toEqual([
      "https://fastcrm.metodopare.ai/store/ajax",
      "https://fastcrm.metodopare.ai/store/ajax/product/kit-ajax",
    ]);
    expect(entries[0].lastmod).toBe("2026-12-04");
  });
});
