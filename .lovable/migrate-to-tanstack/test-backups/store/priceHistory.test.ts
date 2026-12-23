import { describe, expect, it } from "vitest";
import { formatEuro, validPriceHistory } from "@/lib/store/priceHistory";

describe("validPriceHistory", () => {
  it("ignora preços a zero, vazios ou inválidos", () => {
    const rows = [
      { price: 0, recorded_at: "2026-07-30" },
      { price: "540", recorded_at: "2026-09-16" },
      { price: null, recorded_at: "2026-10-01" },
      { price: 513.19, recorded_at: "2026-12-04" },
    ];
    expect(validPriceHistory(rows).map((r) => Number(r.price))).toEqual([540, 513.19]);
  });

  it("formata em euros à portuguesa", () => {
    expect(formatEuro(513.19).replace(/\s/g, " ")).toBe("513,19 €");
  });
});
