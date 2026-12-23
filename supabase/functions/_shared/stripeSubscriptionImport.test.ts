import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { buildContractFromSubscription, mapStripeInterval, taxIdIsCompany } from "./stripeSubscriptionImport.ts";

Deno.test("maps Stripe billing intervals to renewal intervals", () => {
  assertEquals(mapStripeInterval("month", 1), "monthly");
  assertEquals(mapStripeInterval("month", 3), "quarterly");
  assertEquals(mapStripeInterval("month", 6), "semi_annual");
  assertEquals(mapStripeInterval("month", 12), "yearly");
  assertEquals(mapStripeInterval("year", 1), "yearly");
  assertEquals(mapStripeInterval("week", 1), "custom");
  assertEquals(mapStripeInterval("year", 2), "custom");
  assertEquals(mapStripeInterval(undefined, undefined), "custom");
});

Deno.test("only company tax ids justify creating a company", () => {
  assertEquals(taxIdIsCompany("509123456"), true);
  assertEquals(taxIdIsCompany("PT 509 123 456"), true);
  assertEquals(taxIdIsCompany("ESB12345678"), true);
  assertEquals(taxIdIsCompany("212345678"), false);
  assertEquals(taxIdIsCompany("PT123456789"), false);
  assertEquals(taxIdIsCompany("12345678"), false);
  assertEquals(taxIdIsCompany(""), false);
  assertEquals(taxIdIsCompany(null), false);
});

Deno.test("builds contract and items from an active monthly subscription", () => {
  const { contract, items } = buildContractFromSubscription({
    id: "sub_1", status: "active", customer: "cus_1", currency: "eur",
    start_date: Date.UTC(2026, 10, 15) / 1000,
    items: { data: [{
      quantity: 2, current_period_end: Date.UTC(2026, 11, 15) / 1000,
      price: { unit_amount: 2990, product: "prod_1", recurring: { interval: "month", interval_count: 1 } },
    }] },
  }, { prod_1: "myMIA Professional" });
  assertEquals(contract.stripe_subscription_id, "sub_1");
  assertEquals(contract.stripe_customer_id, "cus_1");
  assertEquals(contract.billing_type, "stripe");
  assertEquals(contract.status, "active");
  assertEquals(contract.renewal_interval, "monthly");
  assertEquals(contract.currency, "EUR");
  assertEquals(contract.start_date, "2026-11-15");
  assertEquals(contract.next_renewal_date, "2026-12-15");
  assertEquals(contract.auto_renew, true);
  assertEquals(items.length, 1);
  assertEquals(items[0].name, "myMIA Professional");
  assertEquals(items[0].qty, 2);
  assertEquals(items[0].unit_price, 29.9);
  assertEquals(items[0].renewal_interval, "monthly");
});

Deno.test("past due keeps the contract active and flags risk; scheduled cancel stops auto renew", () => {
  const pastDue = buildContractFromSubscription({
    id: "sub_2", status: "past_due", customer: { id: "cus_2" },
    items: { data: [{ price: { unit_amount: 1000, nickname: "Plano anual", recurring: { interval: "year", interval_count: 1 } } }] },
  });
  assertEquals(pastDue.contract.status, "active");
  assertEquals(pastDue.contract.risk_level, "high");
  assertEquals(pastDue.contract.stripe_customer_id, "cus_2");
  assertEquals(pastDue.items[0].name, "Plano anual");
  assertEquals(pastDue.items[0].renewal_interval, "yearly");

  const cancelling = buildContractFromSubscription({
    id: "sub_3", status: "active", customer: "cus_3", cancel_at_period_end: true,
    items: { data: [{ current_period_end: Date.UTC(2026, 11, 31) / 1000, price: { unit_amount: 500, recurring: { interval: "month" } } }] },
  });
  assertEquals(cancelling.contract.auto_renew, false);
  assertEquals(cancelling.contract.next_renewal_date, null);
  assertEquals(cancelling.contract.alert_settings, { stripe_cancel_at: "period_end" });
  assertEquals(cancelling.items[0].name, "Subscrição Stripe");
});
