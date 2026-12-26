import { describe, expect, it, vi } from "vitest";
import {
  buildStoreStatusEmail,
  sendStoreStatusEmail,
  type StoreStatusOrder,
} from "../../../supabase/functions/_shared/storeOrderStatusEmail";

const order: StoreStatusOrder = {
  id: "o1",
  workspace_id: "ws",
  status: "shipped",
  order_number: "1002",
  customer_name: "Ana <b>",
  customer_email: "ana@example.com",
  items: [{ name: "Sensor", quantity: 2, unit_price: 10 }],
  total: 20,
  tracking_number: "CT1",
  tracking_carrier: "ctt",
  tracking_url: "https://ctt.example/?a=1&b=2",
};

function setup(refuse = false) {
  const events: Array<Record<string, unknown>> = [];
  const settings: Record<string, unknown> = {
    store_settings: {
      store_name: "Vigia Total",
      notification_email: "loja@example.com",
    },
    marketing_settings: { sender_domain: "loja.example" },
  };
  const supabase = {
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data: settings[table], error: null }),
        insert: async (row: Record<string, unknown>) => {
          events.push(row);
          return { error: null };
        },
        then: (resolve: (v: unknown) => void) =>
          resolve({ data: [...events], error: null }),
      };
      return query;
    },
  };
  const send = vi.fn(async (_payload: Record<string, unknown>) => ({
    error: refuse ? { statusCode: 403 } : null,
  }));
  return { supabase, events, send, resend: { emails: { send } } };
}

describe("email de estado da encomenda", () => {
  it("envia uma vez com o remetente da loja e volta a avisar só com rastreio novo", async () => {
    const { supabase, resend, send } = setup();
    const noTracking = { ...order, tracking_number: null };
    expect(
      await sendStoreStatusEmail(supabase, resend, noTracking, "shipped"),
    ).toEqual({ sent: true, status: "shipped" });
    expect(
      await sendStoreStatusEmail(supabase, resend, noTracking, "shipped"),
    ).toEqual({ sent: false, reason: "already_sent" });
    expect(
      (await sendStoreStatusEmail(supabase, resend, order, "shipped")).sent,
    ).toBe(true);
    expect(
      (await sendStoreStatusEmail(supabase, resend, order, "shipped")).sent,
    ).toBe(false);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0]?.[0]).toMatchObject({
      from: "Vigia Total <encomendas@loja.example>",
      reply_to: "loja@example.com",
      to: ["ana@example.com"],
    });
  });

  it("uma recusa não fica registada como enviada, para se poder repetir", async () => {
    const { supabase, resend, events } = setup(true);
    expect(
      await sendStoreStatusEmail(supabase, resend, order, "shipped"),
    ).toEqual({ sent: false, reason: "refused" });
    expect(events).toHaveLength(0);
  });

  it("não envia um estado diferente do gravado nem sem email", async () => {
    const { supabase, resend, send } = setup();
    expect(
      await sendStoreStatusEmail(supabase, resend, order, "refunded"),
    ).toEqual({ sent: false, reason: "status_mismatch" });
    expect(
      await sendStoreStatusEmail(
        supabase,
        resend,
        { ...order, customer_email: null },
        "shipped",
      ),
    ).toEqual({ sent: false, reason: "no_email" });
    expect(send).not.toHaveBeenCalled();
  });

  it("escapa os textos e só aceita ligações de rastreio http(s)", () => {
    const { html, subject } = buildStoreStatusEmail(order);
    expect(subject).toContain("#1002");
    expect(html).toContain("Ana &lt;b&gt;");
    expect(html).toContain('href="https://ctt.example/?a=1&amp;b=2"');
    const unsafe = buildStoreStatusEmail({
      ...order,
      tracking_url: "javascript:alert(1)",
    }).html;
    expect(unsafe).not.toContain("javascript:");
    expect(unsafe).toContain("CT1");
  });
});
