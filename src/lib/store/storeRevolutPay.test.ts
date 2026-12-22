import { describe, expect, it } from "vitest";
import { revolutPayAvailable } from "./storeRevolutPay";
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

  it("só é oferecido nas moedas de uma conta Stripe da UE", () => {
    const available = (currency: string | null) =>
      revolutPayAvailable({ currency, recurring: false });
    expect(available("eur")).toBe(true);
    expect(available(null)).toBe(true);
    expect(available("GBP")).toBe(false);
    expect(available("USD")).toBe(false);
  });

  it("não é oferecido em subscrições", () => {
    expect(revolutPayAvailable({ currency: "EUR", recurring: true })).toBe(
      false,
    );
  });
});
