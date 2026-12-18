import { describe, expect, it } from "vitest";
import { customerBillingFromInput, isValidPtNif, normalizeCustomerNif } from "../../../supabase/functions/_shared/storeCustomerTax";

describe("NIF do cliente no checkout", () => {
  it("normaliza prefixo PT e espaços", () => {
    expect(normalizeCustomerNif(" PT 509 625 690 ")).toBe("509625690");
  });

  it("valida o dígito de controlo", () => {
    expect(isValidPtNif("509625690")).toBe(true);
    expect(isValidPtNif("509625691")).toBe(false);
    expect(isValidPtNif("12345")).toBe(false);
  });

  it("sem NIF não guarda dados de faturação", () => {
    expect(customerBillingFromInput("", "Empresa")).toEqual({ ok: true, billing: null });
  });

  it("NIF válido guarda NIF e empresa", () => {
    expect(customerBillingFromInput("509625690", " Simples & Divertido ")).toEqual({
      ok: true,
      billing: { tax_id: "509625690", company: "Simples & Divertido" },
    });
  });

  it("NIF inválido é recusado", () => {
    expect(customerBillingFromInput("123456788", null)).toEqual({ ok: false, error: "NIF inválido" });
  });
});
