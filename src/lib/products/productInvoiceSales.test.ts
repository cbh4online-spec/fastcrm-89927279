import { describe, it, expect } from "vitest";
import {
  computeProductInvoiceSales,
  periodStart,
  lisbonToday,
  type ProductSaleLine,
} from "./productInvoiceSales";

const NOW = new Date("2026-12-09T09:30:00Z");

function line(
  invoice_id: string,
  issue_date: string,
  extra: Partial<ProductSaleLine> = {},
  inv: Partial<NonNullable<ProductSaleLine["invoice"]>> = {},
): ProductSaleLine {
  return {
    invoice_id,
    quantity: 1,
    unit_price: 69.7,
    discount_percent: 0,
    net_total: 0,
    ...extra,
    invoice: { status: "sent", document_type: "invoice", issue_date, ...inv },
  };
}

describe("computeProductInvoiceSales", () => {
  it("conta uma fatura emitida hoje nos 30 dias, 90 dias e 12 meses (caso AJ-KEYPAD-W)", () => {
    const r = computeProductInvoiceSales([line("inv-1", "2026-12-09")], NOW);
    for (const p of ["30d", "90d", "1y"] as const) {
      expect(r.periods[p].sales).toBe(1);
      expect(r.periods[p].revenue).toBe(69.7);
      expect(r.periods[p].avgTicket).toBe(69.7);
    }
    expect(r.lastSaleDate).toBe("2026-12-09");
  });

  it("separa os períodos pela data de emissão", () => {
    const r = computeProductInvoiceSales(
      [
        line("a", "2026-11-10"), // dia 30 (inclusive)
        line("b", "2026-11-09"), // dia 31 → só 90d/1y
        line("c", "2026-06-01"), // só 1y
        line("d", "2024-09-19"), // fora dos 12 meses
      ],
      NOW,
    );
    expect(r.periods["30d"].sales).toBe(1);
    expect(r.periods["90d"].sales).toBe(2);
    expect(r.periods["1y"].sales).toBe(3);
    expect(r.total.sales).toBe(4);
  });

  it("ignora rascunhos, anulados, proformas e notas de crédito", () => {
    const r = computeProductInvoiceSales(
      [
        line("draft", "2026-12-01", {}, { status: "draft" }),
        line("cancel", "2026-12-01", {}, { status: "cancelled" }),
        line("pro", "2026-12-01", {}, { document_type: "proforma" }),
        line("nc", "2026-12-01", {}, { document_type: "credit_note" }),
        line("fr", "2026-12-01", {}, { document_type: "receipt", status: "paid" }),
      ],
      NOW,
    );
    expect(r.periods["30d"].sales).toBe(1);
  });

  it("usa valores sem IVA e conta faturas distintas, não linhas", () => {
    const r = computeProductInvoiceSales(
      [
        line("x", "2026-12-01", { quantity: 2, unit_price: 50, discount_percent: 10 }), // 90
        line("x", "2026-12-01", { net_total: 55.61, unit_price: 55.61 }),
        line("y", "2026-12-02", { quantity: 1, unit_price: 20 }),
      ],
      NOW,
    );
    const b = r.periods["30d"];
    expect(b.sales).toBe(2);
    expect(b.units).toBe(4);
    expect(b.revenue).toBe(165.61);
    expect(b.avgTicket).toBe(82.81);
  });

  it("sem linhas devolve zeros", () => {
    const r = computeProductInvoiceSales([], NOW);
    expect(r.total).toEqual({ sales: 0, units: 0, revenue: 0, avgTicket: 0 });
    expect(r.lastSaleDate).toBeNull();
  });
});

describe("datas", () => {
  it("usa o dia de Lisboa", () => {
    expect(lisbonToday(new Date("2026-07-01T23:30:00Z"))).toBe("2026-07-02");
  });
  it("início do período inclui o dia de hoje", () => {
    expect(periodStart("2026-12-09", 30)).toBe("2026-11-10");
  });
});
