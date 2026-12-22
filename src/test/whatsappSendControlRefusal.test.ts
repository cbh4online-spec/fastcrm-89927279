import { describe, expect, it } from "vitest";
import {
  parseSendDecision, readSendRefusal, reserveSend, sendMayProceed, sendOrigin, sendRefusalBody, sendRefusalMessage, settleSend,
} from "../../supabase/functions/_shared/whatsappSendControl";
import { SendControlRefusedError, refusalRetryAt, throwIfSendRefused } from "@/lib/whatsapp/sendControlRefusal";
import { controlHoldActive, withControlHold } from "@/lib/whatsapp/sendControlHold";

const rpcClient = (answer: { data: unknown; error: { message?: string } | null } | Error) => {
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  return {
    calls,
    rpc: async (fn: string, args: Record<string, unknown>) => {
      calls.push({ fn, args });
      if (answer instanceof Error) throw answer;
      return answer;
    },
  };
};

describe("decisão de envio", () => {
  it("só segue com reserva aceite ou sem número Z-API", () => {
    expect(sendMayProceed(parseSendDecision({ state: "allowed", kind: "new", reservation_id: "r1" }))).toBe(true);
    expect(sendMayProceed(parseSendDecision({ state: "not_applicable" }))).toBe(true);
    for (const state of ["paused", "daily_limit", "wait", "recent_contact", "opted_out", "invalid_target"]) {
      expect(sendMayProceed(parseSendDecision({ state }))).toBe(false);
    }
  });

  it("resposta ilegível, estado desconhecido ou «permitido» sem reserva recusam o envio", () => {
    for (const raw of [null, "allowed", {}, { state: "ok" }, { state: "allowed" }, { state: "allowed", reservation_id: "" }]) {
      expect(parseSendDecision(raw).state).toBe("unavailable");
      expect(sendMayProceed(parseSendDecision(raw))).toBe(false);
    }
  });

  it("erro ou exceção da base de dados recusa o envio", async () => {
    expect((await reserveSend(rpcClient({ data: null, error: { message: "boom" } }), { workspaceId: "w", target: "351912000001", origin: "inbox" })).state).toBe("unavailable");
    expect((await reserveSend(rpcClient(new Error("network")), { workspaceId: "w", target: "351912000001", origin: "inbox" })).state).toBe("unavailable");
  });

  it("a reserva leva o espaço, o destino, a origem e se é grupo", async () => {
    const client = rpcClient({ data: { state: "allowed", kind: "group", reservation_id: "r9" }, error: null });
    const d = await reserveSend(client, { workspaceId: "w1", target: "120363-group", origin: "Scheduled Send!", isGroup: true });
    expect(d).toMatchObject({ state: "allowed", reservationId: "r9" });
    expect(client.calls[0]).toEqual({ fn: "whatsapp_send_reserve", args: { p_workspace_id: "w1", p_phone: "120363-group", p_origin: "scheduled_send_", p_is_group: true } });
    expect(sendOrigin("  ", "direct")).toBe("direct");
  });

  it("o resultado só é registado quando há reserva", async () => {
    const client = rpcClient({ data: true, error: null });
    await settleSend(client, { state: "not_applicable" }, "sent");
    expect(client.calls).toHaveLength(0);
    await settleSend(client, { state: "allowed", reservationId: "r1" }, "failed", "http_400");
    expect(client.calls[0]).toEqual({ fn: "whatsapp_send_settle", args: { p_reservation_id: "r1", p_result: "failed", p_error_code: "http_400" } });
  });
});

describe("recusa mostrada a quem envia", () => {
  it("diz o motivo e a hora de Lisboa, sem alternativa pelo WhatsApp Web", () => {
    const body = sendRefusalBody({ state: "paused", kind: "new", retryAt: "2026-12-23T11:05:00Z" });
    expect(body).toMatchObject({ code: "SEND_CONTROL", fallback: false, control: { state: "paused", kind: "new", retryAt: "2026-12-23T11:05:00Z" } });
    expect(body.error).toBe("Os envios de WhatsApp deste número estão em pausa até 23/12, 11h05. A mensagem não foi enviada.");
    expect(sendRefusalMessage({ state: "paused", retryAt: null })).toContain("até serem retomados");
    expect(sendRefusalMessage({ state: "daily_limit", kind: "new", used: 10, limit: 10 })).toContain("conversas novas de hoje foi atingido (10 de 10)");
    expect(sendRefusalMessage({ state: "daily_limit", kind: "followup", used: 20, limit: 20 })).toContain("seguimentos");
    expect(sendRefusalMessage({ state: "wait", kind: "new", retryAt: "2026-07-01T09:30:00Z" })).toContain("a partir das 10h30");
  });

  it("o ecrã reconhece a recusa e distingue-a de uma falha de envio", () => {
    const body = sendRefusalBody({ state: "daily_limit", kind: "new", used: 10, limit: 10, retryAt: "2026-12-23T00:00:00Z" });
    expect(readSendRefusal(body)?.control.state).toBe("daily_limit");
    expect(readSendRefusal({ error: "Falha ao enviar via Z-API", code: "PROVIDER_ERROR" })).toBeNull();
    expect(() => throwIfSendRefused({ success: true })).not.toThrow();
    let caught: unknown;
    try { throwIfSendRefused(body); } catch (e) { caught = e; }
    expect(caught).toBeInstanceOf(SendControlRefusedError);
    expect((caught as SendControlRefusedError).numberWide).toBe(true);
    expect(new SendControlRefusedError(sendRefusalBody({ state: "recent_contact" })).numberWide).toBe(false);
  });
});

describe("mensagem da fila à espera", () => {
  const now = new Date("2026-12-22T12:00:00Z");
  it("volta a tentar à hora do servidor, ou 15 minutos depois quando não há hora", () => {
    expect(refusalRetryAt("2026-12-22T13:00:00Z", now)).toBe("2026-12-22T13:00:00.000Z");
    expect(refusalRetryAt(null, now)).toBe("2026-12-22T12:15:00.000Z");
    expect(refusalRetryAt("2026-12-22T11:00:00Z", now)).toBe("2026-12-22T12:15:00.000Z");
  });

  it("a linha fica por reservar e só é tentada depois da hora indicada", () => {
    const meta = withControlHold({ dispatch: "browser", browser_state: "sending", browser_claimed_at: "x", entity_id: "e1" }, "paused", "2026-12-22T13:00:00.000Z");
    expect(meta).toEqual({ dispatch: "browser", entity_id: "e1", send_control: { state: "paused", retry_at: "2026-12-22T13:00:00.000Z" } });
    expect(controlHoldActive(meta["send_control"], now)).toBe(true);
    expect(controlHoldActive(meta["send_control"], new Date("2026-12-22T13:00:01Z"))).toBe(false);
    expect(controlHoldActive(undefined, now)).toBe(false);
    expect(controlHoldActive({ retry_at: "lixo" }, now)).toBe(false);
  });
});

import { providerRestrictionSignal, reportProviderRefusal } from "../../supabase/functions/_shared/whatsappSendControl";

describe("erro da Z-API que indica restrição", () => {
  it("reconhece restrição, banimento, bloqueio do número e spam", () => {
    expect(providerRestrictionSignal(403, { error: "Your account is restricted right now" })).toBe("restricted_http_403");
    expect(providerRestrictionSignal(400, { message: "Number banned from WhatsApp" })).toBe("banned_http_400");
    expect(providerRestrictionSignal(400, { error: "A conta WhatsApp foi bloqueada" })).toBe("blocked_http_400");
    expect(providerRestrictionSignal(0, "message flagged as spam")).toBe("spam_http_0");
  });

  it("número desligado, número inválido ou erro sem texto não são restrição", () => {
    expect(providerRestrictionSignal(400, { error: "You are not connected." })).toBeNull();
    expect(providerRestrictionSignal(400, { error: "Phone number does not exist" })).toBeNull();
    expect(providerRestrictionSignal(500, null)).toBeNull();
    expect(providerRestrictionSignal(500, {})).toBeNull();
  });

  it("só pede a pausa automática quando há sinal, e uma falha da base de dados não rebenta o envio", async () => {
    const quiet = rpcClient({ data: true, error: null });
    expect(await reportProviderRefusal(quiet, "ws", 400, { error: "You are not connected." })).toBe(false);
    expect(quiet.calls).toHaveLength(0);
    const hit = rpcClient({ data: true, error: null });
    expect(await reportProviderRefusal(hit, "ws", 403, { error: "account restricted" })).toBe(true);
    expect(hit.calls[0]).toMatchObject({ fn: "whatsapp_send_report_restriction", args: { p_workspace_id: "ws", p_signal: "restricted_http_403" } });
    expect(await reportProviderRefusal(rpcClient(new Error("down")), "ws", 403, { error: "account restricted" })).toBe(false);
  });
});
