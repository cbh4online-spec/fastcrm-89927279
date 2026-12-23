import { describe, expect, it, vi } from "vitest";
import {
  IFTHENPAY_MBWAY_URL,
  IFTHENPAY_MB_URL,
  ifthenpayReadyFor,
  makeIfthenpayOrderId,
  normalizeMbwayPhone,
  parseCallbackAmount,
  parseIfthenpayExpiryDate,
  paymentExpiry,
  publicPaymentView,
  requestIfthenpayPayment,
  resolveStorePaymentProvider,
} from "../../../supabase/functions/_shared/storeIfthenpay";

describe("resolveStorePaymentProvider", () => {
  it("formato antigo (booleano) continua a ser Stripe", () => {
    expect(resolveStorePaymentProvider({ mbway: true, multibanco: true }, "mbway")).toEqual({ ok: true, provider: "stripe" });
    expect(resolveStorePaymentProvider({}, "stripe_card")).toEqual({ ok: true, provider: "stripe" });
  });

  it("formato novo escolhe o fornecedor por método", () => {
    const pm = { mbway: { enabled: true, provider: "ifthenpay" }, multibanco: { enabled: true, provider: "stripe" } };
    expect(resolveStorePaymentProvider(pm, "mbway")).toEqual({ ok: true, provider: "ifthenpay" });
    expect(resolveStorePaymentProvider(pm, "multibanco")).toEqual({ ok: true, provider: "stripe" });
  });

  it("método desligado, ausente ou inventado é recusado", () => {
    expect(resolveStorePaymentProvider({ mbway: { enabled: false, provider: "ifthenpay" } }, "mbway").ok).toBe(false);
    expect(resolveStorePaymentProvider({ mbway: false }, "mbway").ok).toBe(false);
    expect(resolveStorePaymentProvider(null, "multibanco").ok).toBe(false);
    expect(resolveStorePaymentProvider({}, "bitcoin").ok).toBe(false);
    expect(resolveStorePaymentProvider({}, "bank_transfer").ok).toBe(false);
    expect(resolveStorePaymentProvider({ bank_transfer: true }, "bank_transfer")).toEqual({ ok: true, provider: "manual" });
  });
});

describe("regras puras", () => {
  it("normalizeMbwayPhone aceita só telemóveis portugueses", () => {
    expect(normalizeMbwayPhone("912 345 678")).toBe("912345678");
    expect(normalizeMbwayPhone("+351 912345678")).toBe("912345678");
    expect(normalizeMbwayPhone("00351912345678")).toBe("912345678");
    expect(normalizeMbwayPhone("212345678")).toBeNull();
    expect(normalizeMbwayPhone("+34 612345678")).toBeNull();
    expect(normalizeMbwayPhone(null)).toBeNull();
  });

  it("validade: MB WAY 10 min; Multibanco data da Ifthenpay, senão expiry_days (1–30, 3 por omissão)", () => {
    const now = new Date("2026-12-14T10:00:00Z");
    expect(paymentExpiry("mbway", now).toISOString()).toBe("2026-12-14T10:10:00.000Z");
    expect(paymentExpiry("multibanco", now, { providerExpiry: "17-12-2026" }).toISOString()).toBe("2026-12-17T22:59:59.000Z");
    expect(paymentExpiry("multibanco", now).toISOString()).toBe("2026-12-17T10:00:00.000Z");
    expect(paymentExpiry("multibanco", now, { expiryDays: 90 }).toISOString()).toBe("2027-01-13T10:00:00.000Z");
    expect(parseIfthenpayExpiryDate("2026-12-17")).toBeNull();
  });

  it("parseCallbackAmount só aceita valores monetários", () => {
    expect(parseCallbackAmount("135.00")).toBe(135);
    expect(parseCallbackAmount("135,5")).toBe(135.5);
    for (const bad of ["", "abc", "-1", "1.234", "1e3", null, undefined]) expect(parseCallbackAmount(bad)).toBeNull();
  });

  it("makeIfthenpayOrderId tem no máximo 15 caracteres alfanuméricos", () => {
    const id = makeIfthenpayOrderId(() => 0.5, 1797260400000);
    expect(id).toMatch(/^LJ[0-9A-Z]{1,13}$/);
    expect(id.length).toBeLessThanOrEqual(15);
  });

  it("ifthenpayReadyFor exige conta ativa, método ligado e chave", () => {
    const s = { is_active: true, enabled_methods: ["multibanco"], mb_key: "K", mbway_key: "W" };
    expect(ifthenpayReadyFor(s, "multibanco")).toBe(true);
    expect(ifthenpayReadyFor(s, "mbway")).toBe(false);
    expect(ifthenpayReadyFor({ ...s, is_active: false }, "multibanco")).toBe(false);
    expect(ifthenpayReadyFor({ ...s, mb_key: " " }, "multibanco")).toBe(false);
    expect(ifthenpayReadyFor(null, "multibanco")).toBe(false);
  });

  it("publicPaymentView nunca devolve chaves nem o telemóvel completo", () => {
    const v = publicPaymentView({ method: "mbway", status: "pending", amount: 10, mbway_phone: "912345678", mb_referencia: "x" });
    expect(JSON.stringify(v)).not.toContain("912345678");
    expect(v).toMatchObject({ phone_hint: "••• ••• 678" });
    expect(v).not.toHaveProperty("reference");
    const mb = publicPaymentView({ method: "multibanco", status: "pending", amount: 10, mb_entidade: "11604", mb_referencia: "123" });
    expect(mb).toMatchObject({ entity: "11604", reference: "123" });
  });
});

const res = (ok: boolean, status: number, body: unknown) => ({ ok, status, json: async () => body });

describe("requestIfthenpayPayment (fetch simulado)", () => {
  const settings = { is_active: true, mb_key: "MB-KEY", mbway_key: "MBW-KEY", expiry_days: 3 };

  it("Multibanco: envia o valor do servidor e devolve entidade/referência", async () => {
    const fetchFn = vi.fn().mockResolvedValue(res(true, 200, { Entity: "11604", Reference: "123456789", ExpiryDate: "17-12-2026", Status: "0" }));
    const r = await requestIfthenpayPayment(fetchFn, "multibanco", settings, { orderId: "LJ1", amount: 135, description: "Encomenda" });
    expect(r).toMatchObject({ ok: true, providerExpiry: "17-12-2026", row: { mb_entidade: "11604", mb_referencia: "123456789" } });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe(IFTHENPAY_MB_URL);
    expect(JSON.parse(init.body)).toMatchObject({ mbKey: "MB-KEY", orderId: "LJ1", amount: "135.00", expiryDays: 3 });
    expect(JSON.stringify(r)).not.toContain("MB-KEY");
  });

  it("MB WAY: sucesso só com Status 000", async () => {
    const fetchFn = vi.fn().mockResolvedValue(res(true, 200, { Status: "000", RequestId: "R1" }));
    const r = await requestIfthenpayPayment(fetchFn, "mbway", settings, { orderId: "LJ1", amount: 9.9, description: "x", phone: "+351912345678" });
    expect(r).toMatchObject({ ok: true, row: { mbway_request_id: "R1", mbway_phone: "912345678" } });
    expect(fetchFn.mock.calls[0][0]).toBe(IFTHENPAY_MBWAY_URL);
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toMatchObject({ amount: "9.90", mobileNumber: "912345678" });
  });

  it("falhas: estado recusado, HTTP de erro, rede e telemóvel inválido", async () => {
    expect((await requestIfthenpayPayment(vi.fn().mockResolvedValue(res(true, 200, { Status: "122", Message: "Recusado" })), "mbway", settings,
      { orderId: "LJ1", amount: 1, description: "x", phone: "912345678" })).ok).toBe(false);
    expect((await requestIfthenpayPayment(vi.fn().mockResolvedValue(res(false, 500, {})), "multibanco", settings,
      { orderId: "LJ1", amount: 1, description: "x" })).ok).toBe(false);
    expect((await requestIfthenpayPayment(vi.fn().mockRejectedValue(new Error("timeout")), "multibanco", settings,
      { orderId: "LJ1", amount: 1, description: "x" }))).toMatchObject({ ok: false, error: "timeout" });
    const never = vi.fn();
    expect((await requestIfthenpayPayment(never, "mbway", settings, { orderId: "LJ1", amount: 1, description: "x", phone: "212345678" })).ok).toBe(false);
    expect(never).not.toHaveBeenCalled();
  });
});
