import { describe, expect, it } from "vitest";
import { addMonthsYmd, manualPaymentMethodLabel, suggestNextRenewalDate, validateManualPayment, type ManualPaymentDraft } from "./manualPaymentRegistration";

describe("addMonthsYmd", () => {
  it("mantém o dia e ajusta ao fim do mês", () => {
    expect(addMonthsYmd("2026-12-06", 1)).toBe("2027-01-06");
    expect(addMonthsYmd("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonthsYmd("2026-11-30", 12)).toBe("2027-11-30");
    expect(addMonthsYmd("lixo", 1)).toBeNull();
  });
});

describe("suggestNextRenewalDate", () => {
  it("avança um período a partir da data de renovação atual", () => {
    expect(suggestNextRenewalDate({ interval: "monthly", startDate: "2026-01-10", currentRenewalDate: "2026-12-10", paidOn: "2026-12-06" })).toBe("2027-01-10");
    expect(suggestNextRenewalDate({ interval: "yearly", startDate: "2025-12-01", currentRenewalDate: "2026-12-01", paidOn: "2026-12-06" })).toBe("2027-12-01");
    expect(suggestNextRenewalDate({ interval: "quarterly", startDate: "2026-01-01", currentRenewalDate: "2026-12-15", paidOn: "2026-12-06" })).toBe("2027-03-15");
  });

  it("um pagamento muito atrasado nunca deixa a renovação vencida", () => {
    expect(suggestNextRenewalDate({ interval: "monthly", startDate: "2026-01-05", currentRenewalDate: "2026-09-05", paidOn: "2026-12-06" })).toBe("2027-01-05");
  });

  it("sem data atual parte do dia do pagamento; intervalo personalizado repete a duração", () => {
    expect(suggestNextRenewalDate({ interval: "semi_annual", startDate: null, currentRenewalDate: null, paidOn: "2026-12-06" })).toBe("2027-06-06");
    expect(suggestNextRenewalDate({ interval: "custom", startDate: "2026-11-01", currentRenewalDate: "2026-12-16", paidOn: "2026-12-06" })).toBe("2027-01-30");
  });
});

describe("validateManualPayment", () => {
  const base: ManualPaymentDraft = { amount: 120, paidOn: "2026-12-06", method: "bank_transfer", advance: true, nextRenewalDate: "2027-01-06", reference: "", notes: "" };
  it("aceita um registo completo", () => {
    expect(validateManualPayment(base, "2026-12-06")).toBeNull();
    expect(validateManualPayment({ ...base, advance: false, nextRenewalDate: "" }, "2026-12-06")).toBeNull();
  });
  it("recusa valores, datas e meios inválidos", () => {
    expect(validateManualPayment({ ...base, amount: 0 }, "2026-12-06")).toMatch(/valor/);
    expect(validateManualPayment({ ...base, paidOn: "2026-12-07" }, "2026-12-06")).toMatch(/futuro/);
    expect(validateManualPayment({ ...base, method: "other" }, "2026-12-06")).toMatch(/nota/);
    expect(validateManualPayment({ ...base, nextRenewalDate: "2026-12-06" }, "2026-12-06")).toMatch(/depois/);
  });
  it("dá nome aos meios", () => {
    expect(manualPaymentMethodLabel("mbway")).toBe("MB WAY");
    expect(manualPaymentMethodLabel(undefined)).toBe("Manual");
  });
});
