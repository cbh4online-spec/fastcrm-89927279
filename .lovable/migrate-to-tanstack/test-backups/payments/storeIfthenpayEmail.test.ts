import { describe, expect, it } from "vitest";
import {
  buildIfthenpayPaymentEmail,
  formatEuro,
  formatLisbonDateTime,
  formatMbReference,
} from "../../../supabase/functions/_shared/storeIfthenpayEmail";

describe("formatação", () => {
  it("referência em grupos de 3 e euros à portuguesa", () => {
    expect(formatMbReference("123456789")).toBe("123 456 789");
    expect(formatEuro(103.9)).toBe("103,90 €");
  });
  it("data em hora de Lisboa (inverno = UTC)", () => {
    expect(formatLisbonDateTime("2026-12-17T10:05:00Z")).toBe("17/12/2026, 10:05");
    expect(formatLisbonDateTime("lixo")).toBe("");
  });
});

describe("buildIfthenpayPaymentEmail", () => {
  it("Multibanco: entidade, referência, valor e prazo", () => {
    const e = buildIfthenpayPaymentEmail({
      orderNumber: "1042",
      customerName: "Ana",
      storeName: "Móveis Baratos",
      payment: { method: "multibanco", amount: 103.9, entity: "12345", reference: "123456789", expires_at: "2026-12-17T10:05:00Z" },
    })!;
    expect(e.subject).toBe("Referência Multibanco da encomenda #1042 — Móveis Baratos");
    for (const part of ["Entidade: 12345", "Referência: 123 456 789", "Valor: 103,90 €", "Pagar até: 17/12/2026, 10:05"]) {
      expect(e.text).toContain(part);
    }
    expect(e.html).toContain("123 456 789");
    expect(e.html).toContain("Olá Ana,");
  });

  it("Multibanco sem referência não gera email", () => {
    expect(buildIfthenpayPaymentEmail({
      orderNumber: "1", payment: { method: "multibanco", amount: 10, entity: "12345", reference: null },
    })).toBeNull();
  });

  it("MB WAY: só mostra o fim do telemóvel e o prazo", () => {
    const e = buildIfthenpayPaymentEmail({
      orderNumber: "7",
      payment: { method: "mbway", amount: 20, phone_hint: "••• ••• 789", expires_at: "2026-12-14T10:15:00Z" },
    })!;
    expect(e.subject).toContain("MB WAY");
    expect(e.text).toContain("20,00 €");
    expect(e.text).toContain("••• ••• 789");
    expect(e.text).toContain("14/12/2026, 10:15");
    expect(e.text).toContain("Olá,");
  });

  it("escapa nomes vindos do cliente ou da loja", () => {
    const e = buildIfthenpayPaymentEmail({
      orderNumber: "9",
      customerName: "<script>x</script>",
      storeName: "A & B",
      payment: { method: "multibanco", amount: 5, entity: "1", reference: "2" },
    })!;
    expect(e.html).not.toContain("<script>");
    expect(e.html).toContain("&lt;script&gt;");
    expect(e.html).toContain("A &amp; B");
  });

  it("outros métodos não geram email", () => {
    expect(buildIfthenpayPaymentEmail({ orderNumber: "1", payment: { method: "stripe_card", amount: 1 } })).toBeNull();
  });
});
