import { describe, expect, it } from "vitest";
import {
  isCompanyPurchase,
  isRecurringBilling,
  klarnaProblem,
} from "./storeKlarna";
import {
  buildStorePaymentMethods,
  enabledStorePaymentMethods,
  publicPaymentLabels,
} from "./storePaymentMethods";
import { resolveStorePaymentProvider } from "../../../supabase/functions/_shared/storeIfthenpay";

describe("Klarna na loja", () => {
  it("aceita um particular em Portugal até 4 000 €", () => {
    expect(
      klarnaProblem({ total: 4000, currency: "EUR", country: "PT" }),
    ).toBeNull();
    expect(klarnaProblem({ total: 120 })).toBeNull();
    expect(klarnaProblem({ total: 4000.01, country: "PT" })).toContain("4000");
    expect(klarnaProblem({ total: 0 })).not.toBeNull();
    expect(klarnaProblem({ total: NaN })).not.toBeNull();
  });

  it("recusa empresas, subscrições, outras moedas e países sem Klarna", () => {
    expect(klarnaProblem({ total: 100, company: "Exemplo, Lda" })).toContain(
      "particulares",
    );
    expect(klarnaProblem({ total: 100, recurring: true })).toContain(
      "subscrições",
    );
    expect(klarnaProblem({ total: 100, currency: "USD" })).toContain("euros");
    expect(klarnaProblem({ total: 100, country: "BR" })).toContain("país");
  });

  it("distingue NIF de particular e de empresa", () => {
    expect(isCompanyPurchase("123456789", "")).toBe(false);
    expect(isCompanyPurchase("PT 451234567", "")).toBe(false);
    expect(isCompanyPurchase("509625690", "")).toBe(true);
    expect(isCompanyPurchase("", "  ")).toBe(false);
  });

  it("está desligada por omissão e só o servidor com a definição ligada a aceita", () => {
    expect(enabledStorePaymentMethods({ mbway: true }).klarna).toBe(false);
    expect(resolveStorePaymentProvider({}, "klarna").ok).toBe(false);
    expect(resolveStorePaymentProvider({ klarna: true }, "klarna")).toEqual({
      ok: true,
      provider: "stripe",
    });
  });

  it("guarda a Klarna sem mudar os outros métodos e mostra só os nomes aceites", () => {
    const saved = buildStorePaymentMethods(
      {
        stripe_card: true,
        mbway: true,
        multibanco: false,
        klarna: true,
        revolut_pay: false,
        bank_transfer: false,
      },
      { mbway: "stripe", multibanco: "stripe" },
    );
    expect(saved).toEqual({
      stripe_card: true,
      mbway: true,
      multibanco: false,
      klarna: true,
      revolut_pay: false,
      bank_transfer: false,
    });
    expect(publicPaymentLabels(saved)).toEqual([
      "Visa",
      "Mastercard",
      "MB WAY",
      "Klarna",
    ]);
    expect(publicPaymentLabels(null)).toEqual(["Visa", "Mastercard"]);
  });
});

describe("subscrições no carrinho", () => {
  it("reconhece os dois tipos de cobrança recorrente que o checkout do servidor recusa", () => {
    expect(isRecurringBilling("recurring")).toBe(true);
    expect(isRecurringBilling("subscription")).toBe(true);
    expect(isRecurringBilling("one_time")).toBe(false);
    expect(isRecurringBilling(null)).toBe(false);
  });
});
