import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { buildPlanLineItems, resolveSeatCount } from "./planCheckoutItems.ts";

const plan = {
  stripe_price_id_monthly: "price_pack_m",
  stripe_price_id_annual: "price_pack_y",
  stripe_seat_price_id_monthly: "price_seat_m",
  stripe_seat_price_id_annual: "price_seat_y",
};

Deno.test("pack first, then seats, for the chosen interval", () => {
  assertEquals(buildPlanLineItems(plan, "year", 3).items, [
    { price: "price_pack_y", quantity: 1 },
    { price: "price_seat_y", quantity: 3 },
  ]);
  assertEquals(buildPlanLineItems(plan, "month", 1).items, [
    { price: "price_pack_m", quantity: 1 },
    { price: "price_seat_m", quantity: 1 },
  ]);
});

Deno.test("plans without seat prices keep the single pack line", () => {
  const legacy = { stripe_price_id_monthly: "price_pack_m", stripe_price_id_annual: null };
  assertEquals(buildPlanLineItems(legacy, "month", 5).items, [{ price: "price_pack_m", quantity: 1 }]);
  assertEquals(buildPlanLineItems(legacy, "year", 5).items, []);
});

Deno.test("seat count uses the request, else members, within 1..500", () => {
  assertEquals(resolveSeatCount(4, 2), 4);
  assertEquals(resolveSeatCount(undefined, 3), 3);
  assertEquals(resolveSeatCount(0, 0), 1);
  assertEquals(resolveSeatCount("7", 2), 2);
  assertEquals(resolveSeatCount(10_000, 2), 500);
});
