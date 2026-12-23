/* eslint-disable @typescript-eslint/no-explicit-any -- dados de teste sem tipos gerados */
import { describe, expect, it, vi } from "vitest";
import {
  compareWithStripe,
  invoiceAmounts,
  invoiceSubscriptionId,
  stripeRisk,
  syncStripeContract,
  unpaidInvoices,
} from "../../supabase/functions/_shared/stripeRenewalSync";
import { handleRenewalEvent } from "../../supabase/functions/_shared/stripeRenewalWebhook";
import {
  addMonths,
  itemsDue,
  linesWithVatIncluded,
  nextPeriodDate,
} from "../../supabase/functions/_shared/renewalPeriod";
import { fakeSupabase } from "./helpers/fakeSupabase";

const ts = (d: string) => Date.parse(`${d}T12:00:00Z`) / 1000;
const line = {
  quantity: 1,
  current_period_end: ts("2026-12-29"),
  price: {
    unit_amount: 3990,
    currency: "eur",
    product: "prod_1",
    recurring: { interval: "month", interval_count: 1 },
  },
};
const activeSub = {
  id: "sub_1",
  status: "active",
  customer: "cus_1",
  currency: "eur",
  items: { data: [line] },
};
const paidInvoice = {
  id: "in_paid",
  number: "A-1",
  status: "paid",
  created: ts("2026-11-29"),
  total: 3990,
  total_excluding_tax: 3244,
  amount_paid: 3990,
  amount_remaining: 0,
  currency: "eur",
  customer_name: "Cliente",
  status_transitions: { paid_at: ts("2026-11-29") },
};
const openInvoice = {
  id: "in_open",
  number: "A-2",
  status: "open",
  created: ts("2026-12-29"),
  total: 3990,
  amount_due: 3990,
  amount_remaining: 3990,
  attempt_count: 1,
  currency: "eur",
};

function setup({
  sub = activeSub as any,
  invoices = [paidInvoice] as any[],
  items,
  contract = {},
}: { sub?: any; invoices?: any[]; items?: any[]; contract?: any } = {}) {
  const db = fakeSupabase(
    {
      renewal_contracts: [
        {
          id: "c1",
          workspace_id: "w1",
          status: "active",
          renewal_interval: "monthly",
          stripe_subscription_id: "sub_1",
          contact_id: "p1",
          company_id: null,
          owner_user_id: null,
          alert_settings: { stripe_cancel_at: "antigo", outra: 1 },
          dunning_attempts: 2,
          risk_level: "high",
          next_renewal_date: "2026-11-29",
          ...contract,
        },
      ],
      renewal_items: items ?? [
        {
          id: "i1",
          contract_id: "c1",
          name: "Plano",
          qty: 1,
          unit_price: 39.9,
          renewal_interval: "monthly",
          status: "overdue",
          next_renewal_date: "2026-07-29",
        },
      ],
      workspace_members: [
        { workspace_id: "w1", user_id: "dono", role: "owner" },
      ],
      contacts: [{ id: "p1", tags: ["stripe"] }],
    },
    {
      unique: {
        renewal_payment_events: [
          ["contract_id", "stripe_invoice_id", "event_type"],
          ["stripe_event_id"],
        ],
        invoices: [
          ["workspace_id", "external_id"],
          ["workspace_id", "invoice_number"],
        ],
        renewal_webhook_events: [["stripe_event_id"]],
      },
      rpc: (name, a, t) => {
        if (name !== "renewal_apply_period")
          return { error: { message: "função desconhecida" } };
        t.renewal_contracts.find(
          (c: any) => c.id === a.p_contract_id,
        )!.next_renewal_date = a.p_next_renewal_date;
        if (a.p_paid)
          t.renewal_items.forEach((i: any) =>
            Object.assign(i, {
              status: "active",
              next_renewal_date: a.p_next_renewal_date,
            }),
          );
        return {};
      },
    },
  );
  const forbidden = vi.fn();
  const stripe = {
    subscriptions: {
      retrieve: vi.fn(async () => sub),
      cancel: forbidden,
      update: forbidden,
    },
    invoices: { list: vi.fn(async () => ({ data: invoices })), pay: forbidden },
    customers: {
      retrieve: vi.fn(async () => ({
        id: "cus_1",
        name: "Cliente",
        email: "a@b.pt",
      })),
    },
    products: { retrieve: vi.fn(async () => ({ name: "Plano Pro" })) },
  };
  const run = () =>
    syncStripeContract({ db, stripe, workspaceId: "w1", contractId: "c1" });
  return {
    db,
    stripe,
    run,
    forbidden,
    contract: () => db.tables.renewal_contracts![0]!,
    item: () => db.tables.renewal_items![0]!,
  };
}

describe("sincronização de um contrato", () => {
  it("pago: contrato e item avançam, risco e tentativas voltam ao normal, faltas nos alertas são completadas", async () => {
    const t = setup();
    const r = await t.run();
    expect(r).toMatchObject({
      ok: true,
      paid: true,
      next_renewal_date: "2026-12-29",
      payments_added: 1,
      invoices_added: 1,
      warnings: [],
      price_mismatch: null,
    });
    expect(t.contract()).toMatchObject({
      next_renewal_date: "2026-12-29",
      risk_level: "low",
      dunning_attempts: 0,
      stripe_state: { status: "active", open_invoice: null },
    });
    expect(t.contract().alert_settings).toEqual({
      thresholds: [30, 15, 7, 1],
      notify_user: true,
      notify_client: false,
      outra: 1,
    });
    expect(t.item()).toMatchObject({
      status: "active",
      next_renewal_date: "2026-12-29",
    });
  });

  it("a fatura fica com o IVA separado e com o proprietário como autor numa execução automática", async () => {
    const t = setup();
    await t.run();
    expect(t.db.tables.invoices![0]).toMatchObject({
      subtotal: 32.44,
      tax_amount: 7.46,
      total: 39.9,
      amount_paid: 39.9,
      created_by: "dono",
      status: "paid",
    });
    expect(t.db.tables.invoice_items![0]).toMatchObject({
      unit_price: 32.44,
      tax_rate: 23,
      total: 32.44,
    });
  });

  it("repetir não cria nada de novo", async () => {
    const t = setup();
    await t.run();
    const r = await t.run();
    expect(r).toMatchObject({
      payments_added: 0,
      invoices_added: 0,
      warnings: [],
    });
    expect(t.db.tables.renewal_payment_events).toHaveLength(1);
    expect(t.db.tables.invoices).toHaveLength(1);
  });

  it("fatura por pagar: o item continua em atraso e fica registada a falha", async () => {
    const t = setup({
      sub: { ...activeSub, status: "past_due" },
      invoices: [openInvoice, paidInvoice],
    });
    const r = await t.run();
    expect(r).toMatchObject({
      paid: false,
      failures_added: 1,
      open_invoice: { id: "in_open", amount: 39.9, attempts: 1 },
    });
    expect(t.contract()).toMatchObject({
      risk_level: "medium",
      dunning_attempts: 1,
      next_renewal_date: "2026-12-29",
    });
    expect(t.item()).toMatchObject({
      status: "overdue",
      next_renewal_date: "2026-07-29",
    });
  });

  it("paga depois de falhar: guarda o pagamento sem apagar a falha", async () => {
    const invoices: any[] = [openInvoice];
    const t = setup({ invoices });
    await t.run();
    invoices[0] = {
      ...openInvoice,
      status: "paid",
      amount_paid: 3990,
      amount_remaining: 0,
      status_transitions: { paid_at: ts("2026-12-30") },
    };
    expect(await t.run()).toMatchObject({ paid: true, payments_added: 1 });
    expect(
      t.db.tables.renewal_payment_events!.map((e: any) => e.event_type),
    ).toEqual(["payment_failed", "payment_succeeded"]);
  });

  it("cancelamento marcado: sem próxima renovação, com a data de fim e risco alto", async () => {
    const t = setup({
      sub: { ...activeSub, cancel_at_period_end: true, cancel_at: null },
    });
    expect(await t.run()).toMatchObject({
      next_renewal_date: null,
      cancel_scheduled_at: "2026-12-29T12:00:00.000Z",
    });
    expect(t.contract()).toMatchObject({
      status: "active",
      risk_level: "high",
      next_renewal_date: null,
      stripe_state: { cancel_at: "2026-12-29T12:00:00.000Z" },
    });
  });

  it("cancelada no Stripe: contrato cancelado, um só evento, e nunca escreve no Stripe", async () => {
    const t = setup({
      sub: { ...activeSub, status: "canceled", ended_at: ts("2026-12-01") },
    });
    await t.run();
    await t.run();
    expect(t.contract().status).toBe("cancelled");
    expect(t.db.tables.renewal_events).toHaveLength(1);
    expect(t.forbidden).not.toHaveBeenCalled();
  });

  it("contrato sem itens recebe os da subscrição", async () => {
    const t = setup({ items: [] });
    expect((await t.run()).items_created).toBe(1);
    expect(t.item()).toMatchObject({
      name: "Plano Pro",
      unit_price: 39.9,
      contract_id: "c1",
    });
  });

  it("preço diferente é avisado e nunca alterado", async () => {
    const t = setup({
      items: [
        {
          id: "i1",
          contract_id: "c1",
          name: "Plano",
          qty: 1,
          unit_price: 32.44,
          renewal_interval: "monthly",
          status: "active",
        },
      ],
    });
    expect((await t.run()).price_mismatch).toEqual({
      stripe: 39.9,
      crm: 32.44,
    });
    expect(t.item().unit_price).toBe(32.44);
  });

  it("uma escrita recusada aparece no resultado; o contrato fica certo na mesma", async () => {
    const t = setup();
    t.db.failWrites.add("renewal_payment_events");
    const r = await t.run();
    expect(r.payments_added).toBe(0);
    expect(r.warnings.join()).toContain("escrita recusada");
    expect(t.contract().next_renewal_date).toBe("2026-12-29");
  });

  it("falha quando o contrato não pode ser atualizado", async () => {
    const t = setup();
    t.db.failWrites.add("renewal_contracts");
    await expect(t.run()).rejects.toThrow(/atualizar o contrato/);
  });

  it("número de fatura já usado por outra fatura é avisado", async () => {
    const t = setup();
    t.db.tables.invoices = [
      {
        id: "x",
        workspace_id: "w1",
        invoice_number: "A-1",
        external_id: "outra",
        total: 5,
      },
    ];
    expect((await t.run()).warnings.join()).toContain(
      "já existe outra fatura com este número",
    );
  });
});

describe("regras", () => {
  it("IVA: a taxa escolhida devolve o mesmo total ao cêntimo", () => {
    for (const [total, net, rate] of [
      [3990, 3244, 23],
      [1060, 1000, 6],
      [1130, 1000, 13],
      [1500, 1500, 0],
    ] as const) {
      const a = invoiceAmounts({ total, total_excluding_tax: net });
      expect(a.taxRate).toBe(rate);
      expect(
        Math.round((a.net + Math.round(a.net * a.taxRate) / 100) * 100),
      ).toBe(total);
    }
    expect(invoiceAmounts({ total: 3990 })).toEqual({
      net: 39.9,
      tax: 0,
      total: 39.9,
      taxRate: 0,
    });
  });
  it("incobrável antiga não conta quando houve um pagamento depois", () => {
    const old = {
      id: "u",
      status: "uncollectible",
      created: 1,
      amount_remaining: 10,
    };
    expect(unpaidInvoices([old, { status: "paid", created: 2 }])).toEqual([]);
    expect(unpaidInvoices([old])).toEqual([old]);
  });
  it("risco", () => {
    expect(stripeRisk({ status: "active" }, []).risk).toBe("low");
    expect(
      stripeRisk({ status: "active" }, [{ status: "open", attempt_count: 0 }])
        .risk,
    ).toBeUndefined();
    expect(
      stripeRisk({ status: "past_due" }, [
        { status: "open", attempt_count: 2 },
      ]),
    ).toEqual({ risk: "high", failedAttempts: 2 });
  });
  it("lê a subscrição da fatura nas duas versões da API", () => {
    expect(
      invoiceSubscriptionId({
        parent: { subscription_details: { subscription: "sub_a" } },
      }),
    ).toBe("sub_a");
    expect(invoiceSubscriptionId({ subscription: { id: "sub_b" } })).toBe(
      "sub_b",
    );
    expect(invoiceSubscriptionId({})).toBeNull();
  });
  it("periodicidade diferente é avisada", () => {
    expect(
      compareWithStripe(activeSub, { renewal_interval: "yearly" }, [])
        .interval_mismatch,
    ).toEqual({ stripe: "monthly", crm: "yearly" });
  });
});

describe("avisos do Stripe", () => {
  const event = (type: string, object: any, id = "evt_1") => ({
    id,
    type,
    data: { object },
  });
  const deps = (t: ReturnType<typeof setup>) => ({
    db: t.db,
    syncContract: vi.fn(() => t.run()),
  });
  const inv = {
    ...paidInvoice,
    parent: { subscription_details: { subscription: "sub_1" } },
  };

  it("fatura paga: sincroniza e avisa o responsável uma vez, mesmo com avisos repetidos", async () => {
    const t = setup({ contract: { owner_user_id: "u1" } });
    const d = deps(t);
    expect(await handleRenewalEvent(event("invoice.paid", inv), d)).toBe(
      "processed",
    );
    expect(await handleRenewalEvent(event("invoice.paid", inv), d)).toBe(
      "duplicate",
    );
    expect(
      await handleRenewalEvent(
        event("invoice.payment_succeeded", inv, "evt_2"),
        d,
      ),
    ).toBe("processed");
    expect(d.syncContract).toHaveBeenCalledTimes(2);
    expect(t.db.tables.notifications).toHaveLength(1);
    expect(t.db.tables.invoices).toHaveLength(1);
  });

  it("três falhas não cancelam a subscrição nem o contrato", async () => {
    const failed = { ...openInvoice, attempt_count: 3, parent: inv.parent };
    const t = setup({
      sub: { ...activeSub, status: "past_due" },
      invoices: [failed],
      contract: { owner_user_id: "u1" },
    });
    await handleRenewalEvent(event("invoice.payment_failed", failed), deps(t));
    expect(t.forbidden).not.toHaveBeenCalled();
    expect(t.contract()).toMatchObject({
      status: "active",
      risk_level: "high",
      dunning_attempts: 3,
    });
    expect(t.db.tables.notifications![0]!.title).toMatch(/^Pagamento falhado/);
  });

  it("um aviso que falhou volta a ser tratado", async () => {
    const t = setup();
    const syncContract = vi
      .fn()
      .mockRejectedValueOnce(new Error("sem rede"))
      .mockImplementation(() => t.run());
    await expect(
      handleRenewalEvent(event("invoice.paid", inv), {
        db: t.db,
        syncContract,
      }),
    ).rejects.toThrow("sem rede");
    expect(t.db.tables.renewal_webhook_events![0]).toMatchObject({
      last_error: "sem rede",
    });
    expect(
      await handleRenewalEvent(event("invoice.paid", inv), {
        db: t.db,
        syncContract,
      }),
    ).toBe("processed");
  });

  it("checkout só liga quando o contrato é do workspace indicado", async () => {
    const t = setup({ contract: { stripe_subscription_id: null } });
    t.db.tables.renewal_payment_links = [
      {
        id: "l1",
        stripe_session_id: "cs_1",
        contract_id: "c1",
        status: "pending",
      },
    ];
    const session = {
      id: "cs_1",
      subscription: "sub_1",
      customer: "cus_1",
      payment_status: "paid",
      amount_total: 3990,
      currency: "eur",
    };
    expect(
      await handleRenewalEvent(
        event("checkout.session.completed", {
          ...session,
          metadata: { contract_id: "c1", workspace_id: "outro" },
        }),
        deps(t),
      ),
    ).toBe("ignored");
    expect(t.contract().stripe_subscription_id).toBeNull();
    expect(
      await handleRenewalEvent(
        event(
          "checkout.session.completed",
          { ...session, metadata: { contract_id: "c1", workspace_id: "w1" } },
          "evt_2",
        ),
        deps(t),
      ),
    ).toBe("processed");
    expect(t.contract().stripe_subscription_id).toBe("sub_1");
    expect(t.db.tables.renewal_payment_links[0]!.status).toBe("paid");
    expect(t.db.tables.workspace_subscriptions).toBeUndefined();
  });

  it("ignora avisos de outras áreas e de subscrições sem contrato", async () => {
    const t = setup();
    expect(
      await handleRenewalEvent(event("charge.succeeded", {}), deps(t)),
    ).toBe("ignored");
    expect(
      await handleRenewalEvent(
        event("customer.subscription.updated", { id: "sub_x" }),
        deps(t),
      ),
    ).toBe("ignored");
  });
});

describe("renovação confirmada à mão", () => {
  it("datas", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(nextPeriodDate("yearly", "2026-12-12")).toBe("2027-12-12");
    expect(nextPeriodDate("custom", "2026-12-12")).toBeNull();
    expect(nextPeriodDate("custom", "2026-12-12", "2027-02-01")).toBe(
      "2027-02-01",
    );
    expect(nextPeriodDate("monthly", "2026-12-12", "2026-12-01")).toBeNull();
  });
  it("preços com IVA incluído: a fatura fica pelo preço do item, ao cêntimo", () => {
    expect(linesWithVatIncluded([{ qty: 1, unit_price: 15 }])).toMatchObject({
      subtotal: 12.2,
      tax: 2.81,
      total: 15,
    });
    for (let price = 1; price <= 20000; price += 7) {
      const items = [
        { qty: 1, unit_price: price / 100 },
        { qty: 3, unit_price: 9.99 },
      ];
      const a = linesWithVatIncluded(items);
      const net = Math.round(a.lines.reduce((s, l) => s + l.total, 0) * 100);
      // As mesmas contas que a base de dados faz com as linhas
      const total =
        net + Math.round((net * 23) / 100) - Math.round(a.discount * 100);
      expect(total).toBe(price + 2997);
      expect(a.discount).toBeLessThanOrEqual(0.01);
    }
  });
  it("um item anual só entra no mês em que vence", () => {
    const items = [
      { id: "m", renewal_interval: "monthly", next_renewal_date: "2026-07-12" },
      { id: "a", renewal_interval: "yearly", next_renewal_date: "2027-03-01" },
      { id: "b", renewal_interval: "yearly", next_renewal_date: "2026-12-01" },
    ];
    expect(
      itemsDue(items, "monthly", "2026-12-12", "2027-01-12").map((d) => [
        d.item.id,
        d.next,
      ]),
    ).toEqual([
      ["m", "2027-01-12"],
      ["b", "2027-12-01"],
    ]);
  });
});
