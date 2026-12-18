import { describe, expect, it } from "vitest";
import { checkStripeField } from "@/lib/payments/stripeKeyValidation";

const LIVE_SK = "sk_live_51Habcdefghijklmnop";
const LIVE_RK = "rk_live_51Habcdefghijklmnop";
const LIVE_PK = "pk_live_51Habcdefghijklmnop";
const WHSEC = "whsec_abcdefghijklmnop1234";

describe("checkStripeField", () => {
  it("aceita valores certos em produção", () => {
    expect(checkStripeField("secret", LIVE_SK, false)).toEqual({ error: null, warning: null });
    expect(checkStripeField("secret", LIVE_RK, false)).toEqual({ error: null, warning: null });
    expect(checkStripeField("publishable", LIVE_PK, false)).toEqual({ error: null, warning: null });
    expect(checkStripeField("webhook", WHSEC, false)).toEqual({ error: null, warning: null });
  });

  it("campo vazio não dá erro", () => {
    expect(checkStripeField("webhook", "  ", true).error).toBeNull();
  });

  it("recusa o URL do webhook colado no lugar do segredo", () => {
    const r = checkStripeField("webhook", "https://x.supabase.co/functions/v1/store-webhook", false);
    expect(r.error).toMatch(/URL/);
  });

  it("recusa chaves trocadas", () => {
    expect(checkStripeField("secret", LIVE_PK, false).error).toMatch(/publicável/);
    expect(checkStripeField("publishable", LIVE_SK, false).error).toMatch(/secreta/);
    expect(checkStripeField("secret", WHSEC, false).error).toMatch(/webhook/);
  });

  it("avisa quando o modo não bate com a chave", () => {
    expect(checkStripeField("secret", LIVE_SK, true).warning).toMatch(/produção/);
    expect(checkStripeField("publishable", "pk_test_51Habcdefghijklmnop", false).warning).toMatch(/teste/);
  });
});
