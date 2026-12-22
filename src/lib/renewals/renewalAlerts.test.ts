/* eslint-disable @typescript-eslint/no-explicit-any -- dados de teste sem tipos gerados */
import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import {
  buildRenewalAlerts,
  overdueContractIds,
  type AlertContract,
} from "./renewalAlerts";
import { describeContractSync, describeSync } from "./stripeSync";
import { describeRenewalEvent } from "./eventDescription";
import { itemsValuePerPeriod } from "./contractValue";

const now = new Date("2026-12-22T15:00:00Z");
const contract = (over: Partial<AlertContract> = {}): AlertContract => ({
  id: "c1",
  status: "active",
  next_renewal_date: "2027-01-10",
  dunning_attempts: 0,
  stripe_subscription_id: null,
  currency: "EUR",
  contact: { name: "Ana" },
  ...over,
});
const item = (over: any = {}) => ({
  id: "i1",
  contract_id: "c1",
  name: "Plano",
  status: "active",
  next_renewal_date: "2027-01-10",
  item_type: "subscription",
  meta_json: {},
  ...over,
});
const types = (c: AlertContract, items: any[] = []) =>
  buildRenewalAlerts([c], items, now).map((a) => a.type);

describe("alertas de renovação", () => {
  it("contrato do Stripe em dia com item desatualizado não está em atraso", () => {
    expect(
      types(contract({ stripe_subscription_id: "sub_1" }), [
        item({ status: "overdue", next_renewal_date: "2026-07-29" }),
      ]),
    ).toEqual([]);
  });
  it("pausados, cancelados e com cancelamento marcado não estão em atraso", () => {
    for (const status of ["paused", "cancelled", "expired"] as const)
      expect(
        types(contract({ status, next_renewal_date: "2026-10-01" })),
      ).toEqual([]);
    expect(
      types(
        contract({
          next_renewal_date: "2026-10-01",
          alert_settings: { stripe_cancel_at: "2027-01-01" },
        }),
      ),
    ).toEqual([]);
  });
  it("um só alerta por contrato, com o atraso maior", () => {
    const alerts = buildRenewalAlerts(
      [contract({ next_renewal_date: "2026-12-12" })],
      [
        item({ next_renewal_date: "2026-12-12" }),
        item({ id: "i2", next_renewal_date: "2026-12-02" }),
      ],
      now,
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      type: "overdue",
      daysUntil: -20,
      companyName: "Ana",
    });
    expect([...overdueContractIds(alerts)]).toEqual(["c1"]);
  });
  it("vence hoje não é atraso", () => {
    expect(types(contract({ next_renewal_date: "2026-12-22" }))).toEqual([
      "upcoming_7",
    ]);
  });
  it("fatura por pagar no Stripe substitui o alerta de datas", () => {
    const open = {
      id: "in",
      number: null,
      amount: 39.9,
      currency: "EUR",
      status: "open",
      attempts: 2,
      due_date: null,
      url: null,
      count: 1,
    };
    expect(
      types(
        contract({
          stripe_subscription_id: "s",
          next_renewal_date: "2026-12-01",
          stripe_state: { open_invoice: open } as any,
        }),
      ),
    ).toEqual(["payment_failed"]);
  });
});

it("valor por período: conta o atraso e converte o anual", () => {
  const items = [
    {
      status: "overdue",
      unit_price: 39.9,
      qty: 1,
      renewal_interval: "monthly",
    },
    { status: "active", unit_price: 120, qty: 1, renewal_interval: "yearly" },
    { status: "cancelled", unit_price: 9, qty: 1, renewal_interval: "monthly" },
  ] as any;
  expect(itemsValuePerPeriod(items, "monthly")).toBe(49.9);
});

describe("mensagens da sincronização", () => {
  const ok = {
    contract_id: "c1",
    ok: true,
    next_renewal_date: "2026-12-29",
    payments_added: 0,
    invoices_added: 0,
  };
  it("só diz concluída quando ficou tudo gravado", () => {
    const base = { synced: 1, failed: 0, auto_linked: 0, results: [ok] };
    expect(describeSync(base)).toMatchObject({
      tone: "success",
      title: "Sincronização concluída",
    });
    expect(describeSync({ ...base, failed: 1 }).title).toBe(
      "Sincronização incompleta",
    );
    expect(describeSync({ ...base, partial: true, pending: 3 })).toMatchObject({
      tone: "warning",
      description: expect.stringContaining("3 por sincronizar"),
    });
    expect(
      describeSync({
        synced: 0,
        failed: 1,
        auto_linked: 0,
        results: [{ contract_id: "c1", ok: false, error: "chave inválida" }],
      }),
    ).toMatchObject({
      tone: "error",
      description: expect.stringContaining("chave inválida"),
    });
  });
  it("contrato: pago, por pagar e com erro", () => {
    const d = (r: any) =>
      describeContractSync({
        synced: 1,
        failed: 0,
        auto_linked: 0,
        results: [r],
      });
    expect(d(ok)).toMatchObject({
      tone: "success",
      title: "Sincronizado: renova a 29/12/2026",
    });
    expect(
      d({ ...ok, open_invoice: { amount: 39.9, currency: "EUR", attempts: 1 } })
        .title,
    ).toContain("Fatura por pagar");
    expect(d({ contract_id: "c1", ok: false, error: "x" })).toMatchObject({
      tone: "error",
      description: "x",
    });
  });
});

it("o histórico não mostra dados técnicos", () => {
  const e = describeRenewalEvent({
    event_type: "cancelled",
    payload_json: {
      source: "stripe_sync",
      stripe_subscription_id: "sub_1",
      canceled_at: 1,
    },
  });
  expect(e).toEqual({ title: "Cancelado", detail: "Lido no Stripe" });
});
