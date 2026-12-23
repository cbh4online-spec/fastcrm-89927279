import { describe, it, expect } from "vitest";
import { netFromGross } from "@/utils/productPricing";

describe("margens sobre o valor sem IVA", () => {
  it("19,90 € c/IVA 23%, custo 5 €, operacional 25% do preço → 69,1% e 44,1%", () => {
    const price = netFromGross(19.9, 23);
    const gross = price - 5;
    const contrib = gross - price * 0.25;
    expect(price).toBe(16.18);
    expect(((gross / price) * 100).toFixed(1)).toBe("69.1");
    expect(((contrib / price) * 100).toFixed(1)).toBe("44.1");
  });
});
