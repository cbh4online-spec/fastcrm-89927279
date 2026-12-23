import { describe, expect, it } from "vitest";
import {
  computeGroupFinancials, groupClientKey, groupClientsCsv, groupPeriodRange, invoiceFiscalKey, normalizeTaxId, type GroupInvoice,
} from "./groupFinancials";

const inv = (over: Partial<GroupInvoice>): GroupInvoice => ({
  id: Math.random().toString(36).slice(2), workspace_id: "ws-a", status: "paid", document_type: "invoice",
  client_name: "Cliente", client_tax_id: null, client_email: null,
  subtotal: 100, total: 123, amount_paid: 123, issue_date: "2026-03-10", currency: "EUR", ...over,
});
const names = { "ws-a": "Mymia Hub", "ws-b": "Metodopare", "ws-c": "JCDF" };

describe("normalizeTaxId e groupClientKey", () => {
  it("normaliza o NIF e ignora o de consumidor final", () => {
    expect(normalizeTaxId("PT 509 123 456")).toBe("509123456");
    expect(normalizeTaxId("509.123.456")).toBe("509123456");
    expect(normalizeTaxId("999999990")).toBeNull();
    expect(normalizeTaxId("")).toBeNull();
    expect(normalizeTaxId("ESB12345678")).toBe("ESB12345678");
  });
  it("unifica por NIF, depois por email, e nunca só pelo nome entre workspaces", () => {
    expect(groupClientKey(inv({ client_tax_id: "PT509123456", client_email: "a@x.pt" }))).toBe("nif:509123456");
    expect(groupClientKey(inv({ client_email: " Ana@X.pt " }))).toBe("email:ana@x.pt");
    expect(groupClientKey(inv({ client_name: "José  Élia", workspace_id: "ws-a" })))
      .not.toBe(groupClientKey(inv({ client_name: "José  Élia", workspace_id: "ws-b" })));
    expect(groupClientKey(inv({ client_tax_id: "999999990", client_name: "Ana" }))).toBe("nome:ws-a:ana");
  });
});

describe("computeGroupFinancials", () => {
  it("soma por workspace, sem IVA, e ignora rascunhos, anuladas e proformas", () => {
    const r = computeGroupFinancials([
      inv({ workspace_id: "ws-a", subtotal: 100, total: 123, amount_paid: 123 }),
      inv({ workspace_id: "ws-a", subtotal: 200, total: 246, amount_paid: 0, status: "sent" }),
      inv({ workspace_id: "ws-b", subtotal: 50, total: 61.5, amount_paid: 20, status: "partially_paid" }),
      inv({ workspace_id: "ws-b", subtotal: 999, status: "draft" }),
      inv({ workspace_id: "ws-b", subtotal: 999, status: "cancelled" }),
      inv({ workspace_id: "ws-b", subtotal: 999, document_type: "proforma" }),
    ], { workspaceNames: names });
    expect(r.totals.net).toBe(350);
    expect(r.totals.received).toBe(143);
    expect(r.totals.outstanding).toBe(287.5);
    expect(r.totals.invoices).toBe(3);
    expect(r.byWorkspace.map((w) => [w.name, w.net, w.invoices])).toEqual([
      ["Mymia Hub", 300, 2], ["Metodopare", 50, 1], ["JCDF", 0, 0],
    ]);
    expect(r.byWorkspace[0]!.share).toBeCloseTo(300 / 350);
  });

  it("notas de crédito abatem ao faturado", () => {
    const r = computeGroupFinancials([
      inv({ subtotal: 100, total: 123, amount_paid: 123 }),
      inv({ subtotal: 40, total: 49.2, amount_paid: 49.2, document_type: "credit_note" }),
    ], { workspaceNames: names });
    expect(r.totals.net).toBe(60);
    expect(r.totals.received).toBe(73.8);
  });

  it("junta o mesmo cliente de workspaces diferentes pelo NIF", () => {
    const r = computeGroupFinancials([
      inv({ workspace_id: "ws-a", client_name: "Salão Lux", client_tax_id: "509123456", subtotal: 100, issue_date: "2026-01-05" }),
      inv({ workspace_id: "ws-b", client_name: "Salão Lux, Lda", client_tax_id: "PT509123456", subtotal: 300, issue_date: "2026-04-02" }),
      inv({ workspace_id: "ws-b", client_name: "Outra", client_email: "o@x.pt", subtotal: 10 }),
    ], { workspaceNames: names });
    expect(r.totals.clients).toBe(2);
    const lux = r.clients[0];
    expect(lux!.name).toBe("Salão Lux, Lda");
    expect(lux!.net).toBe(400);
    expect(lux!.invoices).toBe(2);
    expect(lux!.lastInvoiceDate).toBe("2026-04-02");
    expect(lux!.workspaces.map((w) => [w.name, w.net])).toEqual([["Metodopare", 300], ["Mymia Hub", 100]]);
    // O mesmo cliente conta uma vez no total do grupo e uma vez em cada workspace
    expect(r.byWorkspace.find((w) => w.workspaceId === "ws-a")?.clients).toBe(1);
    expect(r.byWorkspace.find((w) => w.workspaceId === "ws-b")?.clients).toBe(2);
  });

  it("identifica e, se pedido, exclui a faturação entre empresas do grupo", () => {
    const data = [
      inv({ workspace_id: "ws-a", client_tax_id: "509123456", subtotal: 100 }),
      inv({ workspace_id: "ws-a", client_tax_id: "PT 513 000 111", subtotal: 500 }), // fatura a outra empresa do grupo
    ];
    const opts = { workspaceNames: names, groupTaxIds: ["513000111", null] };
    const kept = computeGroupFinancials(data, opts);
    expect(kept.totals.net).toBe(600);
    expect(kept.internal).toEqual({ net: 500, invoices: 1, excluded: false });
    const excluded = computeGroupFinancials(data, { ...opts, excludeInternal: true });
    expect(excluded.totals.net).toBe(100);
    expect(excluded.internal).toEqual({ net: 500, invoices: 1, excluded: true });
  });

  it("agrupa por mês e deixa de fora outras moedas", () => {
    const r = computeGroupFinancials([
      inv({ workspace_id: "ws-a", subtotal: 100, issue_date: "2026-03-10" }),
      inv({ workspace_id: "ws-b", subtotal: 50, issue_date: "2026-03-28" }),
      inv({ workspace_id: "ws-a", subtotal: 70, issue_date: "2026-02-01" }),
      inv({ workspace_id: "ws-a", subtotal: 999, currency: "USD" }),
    ], { workspaceNames: names });
    expect(r.byMonth).toEqual([
      { month: "2026-03", net: 150, byWorkspace: { "ws-a": 100, "ws-b": 50 } },
      { month: "2026-02", net: 70, byWorkspace: { "ws-a": 70 } },
    ]);
    expect(r.otherCurrencyInvoices).toBe(1);
    expect(r.totals.net).toBe(220);
  });
});

describe("faturas repetidas entre workspaces", () => {
  it("conta uma só vez a mesma fatura (mesmo ATCUD) em dois workspaces e fica a cópia fora do consolidador", () => {
    const r = computeGroupFinancials([
      inv({ id: "a", workspace_id: "ws-a", saft_atcud: "JF8K-166", invoice_number: "FT FAC4/166", subtotal: 615 }),
      inv({ id: "b", workspace_id: "ws-b", saft_atcud: "JF8K-166", invoice_number: "FT FAC4/166", subtotal: 615 }),
      inv({ id: "c", workspace_id: "ws-a", saft_atcud: "JF8K-167", subtotal: 100 }),
    ], { workspaceNames: names, deprioritizeWorkspaceId: "ws-a" });
    expect(r.totals.net).toBe(715);
    expect(r.totals.invoices).toBe(2);
    expect(r.duplicates).toEqual({ copies: 1, net: 615, pairs: ["Metodopare e Mymia Hub"] });
    expect(r.byWorkspace.find((w) => w.workspaceId === "ws-b")?.net).toBe(615);
    expect(r.byWorkspace.find((w) => w.workspaceId === "ws-a")?.net).toBe(100);
  });
  it("sem ATCUD usa o hash SAF-T, e depois NIF do emitente + número + data + valor", () => {
    const taxIds = { "ws-a": "509625690", "ws-b": "PT509625690", "ws-c": null };
    const base = { invoice_number: "FT 1/10", issue_date: "2026-03-10", subtotal: 50 };
    expect(invoiceFiscalKey(inv({ ...base, saft_hash: "abc" }), taxIds)).toBe("hash:ABC");
    expect(invoiceFiscalKey(inv({ ...base, workspace_id: "ws-a" }), taxIds))
      .toBe(invoiceFiscalKey(inv({ ...base, workspace_id: "ws-b" }), taxIds));
    // Workspace sem NIF nunca se junta a outro só pelo número
    expect(invoiceFiscalKey(inv({ ...base, workspace_id: "ws-c" }), taxIds))
      .not.toBe(invoiceFiscalKey(inv({ ...base, workspace_id: "ws-a" }), taxIds));
  });
  it("não junta faturas diferentes nem cópias no mesmo workspace sem chave fiscal", () => {
    const r = computeGroupFinancials([
      inv({ id: "x", workspace_id: "ws-a", saft_atcud: "A-1", subtotal: 10 }),
      inv({ id: "y", workspace_id: "ws-b", saft_atcud: "A-2", subtotal: 10 }),
      inv({ id: "z1", workspace_id: "ws-c", invoice_number: null, subtotal: 5 }),
      inv({ id: "z2", workspace_id: "ws-c", invoice_number: null, subtotal: 5 }),
    ], { workspaceNames: names });
    expect(r.totals.net).toBe(30);
    expect(r.duplicates.copies).toBe(0);
  });
});

describe("groupPeriodRange e groupClientsCsv", () => {
  it("calcula os intervalos a partir do dia de hoje", () => {
    expect(groupPeriodRange("this_year", "2026-12-02")).toEqual({ from: "2026-01-01", to: "2026-12-31" });
    expect(groupPeriodRange("last_year", "2026-12-02")).toEqual({ from: "2025-01-01", to: "2025-12-31" });
    expect(groupPeriodRange("this_month", "2026-12-02")).toEqual({ from: "2026-12-01", to: "2026-12-02" });
    expect(groupPeriodRange("last_12_months", "2026-12-02")).toEqual({ from: "2026-01-01", to: "2026-12-02" });
    expect(groupPeriodRange("last_12_months", "2026-02-15")).toEqual({ from: "2025-03-01", to: "2026-02-15" });
    expect(groupPeriodRange("all", "2026-12-02")).toEqual({ from: null, to: null });
  });
  it("exporta CSV com vírgula decimal e aspas quando necessário", () => {
    const r = computeGroupFinancials([inv({ client_name: 'Lux; "Salão"', client_tax_id: "509123456", subtotal: 1234.5, total: 1518.44, amount_paid: 0, status: "sent" })], { workspaceNames: names });
    const lines = groupClientsCsv(r.clients).split("\n");
    expect(lines[0]!.split(";")[0]).toBe("Cliente");
    expect(lines[1]).toBe('"Lux; ""Salão""";509123456;;1234,50;0,00;1518,44;1;2026-03-10;Mymia Hub');
  });
});
