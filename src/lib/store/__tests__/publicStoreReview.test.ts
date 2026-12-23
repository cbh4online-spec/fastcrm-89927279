import { describe, expect, it } from "vitest";
import { fetchAllRows } from "../../supabase/fetchAllRows";
import { lineDeliveryDetail } from "../../../hooks/useStoreCartOffers";

describe("pesquisa completa do catálogo", () => {
  it("não termina aos 150 nem ao limite de linhas da API", async () => {
    const products = Array.from({ length: 1105 }, (_, i) => ({ product_id: String(i) }));
    const { rows } = await fetchAllRows<{ product_id: string }>((withCount) => ({
      range: async (from: number, to: number) => ({
        data: products.slice(from, Math.min(to + 1, from + 150)),
        count: withCount ? products.length : null,
        error: null,
      }),
    }), { key: (row) => row.product_id });
    expect(rows).toEqual(products);
    expect(rows[1104]?.product_id).toBe("1104");
  });
});

describe("prazos atuais no carrinho", () => {
  it("uma licença sem prazo atual não reutiliza o prazo antigo guardado", () => {
    expect(lineDeliveryDetail({ productId: "licenca", availabilityDetail: "Prazo 3 dias" }, {})).toBeNull();
  });
  it("um produto físico mantém o prazo atual", () => {
    expect(lineDeliveryDetail({ productId: "camara" }, { camara: "Prazo 3 dias" })).toBe("Prazo 3 dias");
  });
});