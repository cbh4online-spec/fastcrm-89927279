import { describe, expect, it } from "vitest";
import { computePlanPrice, formatEur } from "./planPriceDisplay";

const start = { monthly_price: 49, annual_price: 468, seat_price_monthly: 24, seat_price_annual: 228 };

describe("computePlanPrice", () => {
  it("adds the per-user price for every workspace member", () => {
    expect(computePlanPrice(start, "month", 3)).toEqual({ pack: 49, seat: 24, seats: 3, total: 121 });
    expect(computePlanPrice(start, "year", 3)).toEqual({ pack: 468, seat: 228, seats: 3, total: 1152 });
  });

  it("keeps the pack price alone for plans without a per-user price", () => {
    expect(computePlanPrice({ monthly_price: 79, annual_price: 790 }, "month", 5).total).toBe(79);
  });

  it("counts at least one user", () => {
    expect(computePlanPrice(start, "month", 0).total).toBe(73);
  });
});

describe("formatEur", () => {
  it("prints whole euros without decimals", () => {
    expect(formatEur(121)).toBe("121€");
    expect(formatEur(12.5)).toBe("12,50€");
  });
});
