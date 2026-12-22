import { describe, expect, it } from "vitest";
import { revolutPaySupportsCurrency } from "./storeRevolutPay";
import {
  buildStorePaymentMethods,
  enabledStorePaymentMethods,
  publicPaymentLabels,
} from "./storePaymentMethods";
import { resolveStorePaymentProvider } from "../../../supabase/functions/_shared/storeIfthenpay";

describe("Revolut Pay na loja", () => {
  it("está desligado por omissão e só é aceite com a definição ligada", () => {
    expect(enabledStorePaymentMethods({ klarna: true }).revolut_pay).toBe(
      false,
    );
    expect(resolveStorePaymentProvider({}, "revolut_pay").ok).toBe(false);
    expect(
      resolveStorePaymentProvider({ revolut_pay: true }, "revolut_pay"),
    ).toEqual({ ok: true, provider: "stripe" });
  });

  it("é guardado e mostrado ao cliente quando ligado", () => {
    const saved = buildStorePaymentMethods(
      { ...enabledStorePaymentMethods({}), revolut_pay: true },
      { mbway: "stripe", multibanco: "stripe" },
    );
    expect(saved["revolut_pay"]).toBe(true);
    expect(publicPaymentLabels(saved)).toContain("Revolut Pay");
  });

  it("só é oferecido nas moedas que a Stripe aceita", () => {
    expect(revolutPaySupportsCurrency("eur")).toBe(true);
    expect(revolutPaySupportsCurrency(null)).toBe(true);
    expect(revolutPaySupportsCurrency("USD")).toBe(false);
  });
});
