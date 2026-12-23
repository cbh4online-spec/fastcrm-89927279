import { describe, expect, it } from "vitest";
import { adsPeriodRange, adsTotals, monthKey, parseAdsRows, parseEurInput, shiftMonth } from "@/lib/ads/adsResults";

describe("anúncios: investimento e resultados", () => {
  it("lê o valor escrito em euros como o utilizador o escreve", () => {
    expect(parseEurInput("300")).toBe(300);
    expect(parseEurInput("1.250,50 €")).toBe(1250.5);
    expect(parseEurInput("12.5")).toBe(12.5);
    expect(parseEurInput("-3")).toBeNull();
    expect(parseEurInput("abc")).toBeNull();
    expect(parseEurInput("")).toBeNull();
  });

  it("períodos e meses", () => {
    const today = new Date(2026, 10, 30);
    expect(adsPeriodRange("this_month", today)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(adsPeriodRange("last_month", today)).toEqual({ from: "2026-10-01", to: "2026-10-31" });
    expect(adsPeriodRange("this_year", today).from).toBe("2026-01-01");
    expect(monthKey(today)).toBe("2026-11-01");
    expect(shiftMonth("2026-01-01", -1)).toBe("2025-12-01");
  });

  it("totais: custo por lead, por venda e retorno só com investimento", () => {
    const rows = parseAdsRows({ rows: [
      { label: "Iniciação Jan 2027", spend: "300", leads: 168, contacted: 100, waiting_24h: 3, won: 4, revenue: "2400", hot: 10, warm: 20, cold: 5 },
      { label: "Alisamento Mar 2027", spend: 100, leads: 2, contacted: 1, won: 0, revenue: 0 },
      { label: "Sem investimento", spend: 0, leads: 5, won: 1, revenue: 500 },
      { nope: true },
    ] });
    expect(rows).toHaveLength(3);
    const totals = adsTotals(rows);
    expect(totals).toMatchObject({ spend: 400, leads: 175, won: 5, revenue: 2900, costPerLead: 2.29, costPerSale: 80, roas: 7.25 });
    expect(adsTotals([]).roas).toBeNull();
  });
});
