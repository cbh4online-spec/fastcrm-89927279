import { describe, expect, it } from "vitest";
import {
  isRiskyNewLimit, nextFreeSlot, parseSendHealth, parseSendPreview, pauseSummary, pauseUntil, previewLine,
  effectiveNewLimit, rampInfo, restrictionAlreadyRecorded, responseRate, validateLimits,
} from "./sendControl";

const ok = {
  state: "ok", shared_number: true, new_daily_limit: 10, new_min_gap_seconds: 300, cold_gap_days: 7,
  followup_daily_limit: 20, new_used_today: 4, new_used_today_workspace: 3, followup_used_today: 2,
  followup_used_today_workspace: 2, next_new_at: null, paused: false, paused_until: null, paused_indefinitely: false,
  pause_blocks_replies: false, pause_reason: null, can_manage: false,
  started_7d: 20, replied_7d: 5, optouts_7d: 1, waiting_due: 3, waiting_total: 58,
};

describe("leitura do estado", () => {
  it("aceita a resposta do servidor e recusa uma resposta incompleta em vez de mostrar zero", () => {
    expect(parseSendHealth(ok)).toMatchObject({ new_used_today: 4, waiting_total: 58 });
    expect(parseSendHealth({ state: "not_applicable" })).toEqual({ state: "not_applicable" });
    const { new_used_today: _omit, ...broken } = ok;
    expect(() => parseSendHealth(broken)).toThrow();
    expect(() => parseSendHealth(null)).toThrow();
    expect(() => parseSendPreview({ state: "whatever" })).toThrow();
  });
});

describe("pausa", () => {
  const now = new Date("2026-12-22T11:00:00Z");
  it("uma pausa manual não dispensa registar a restrição", () => {
    const paused = { paused: true, paused_indefinitely: true };
    expect(restrictionAlreadyRecorded({ ...paused, pause_source: "manual" })).toBe(false);
    expect(restrictionAlreadyRecorded({ ...paused, pause_source: "restriction" })).toBe(true);
    expect(restrictionAlreadyRecorded({ ...paused, pause_source: "auto_no_delivery" })).toBe(true);
    expect(restrictionAlreadyRecorded({ ...paused, paused_indefinitely: false, pause_source: "restriction" })).toBe(false);
  });
  it("24 horas, 3 dias, 7 dias ou até retomar", () => {
    expect(pauseUntil("24h", now)).toBe("2026-12-23T11:00:00.000Z");
    expect(pauseUntil("3d", now)).toBe("2026-12-25T11:00:00.000Z");
    expect(pauseUntil("7d", now)).toBe("2026-12-29T11:00:00.000Z");
    expect(pauseUntil("manual", now)).toBe("infinity");
  });
  it("a faixa diz o motivo, o fim e se as respostas continuam", () => {
    expect(pauseSummary({ ...ok })).toBeNull();
    const normal = pauseSummary({ ...ok, paused: true, paused_until: "2026-12-25T11:00:00Z", pause_reason: "O número foi restringido" })!;
    expect(normal.title).toBe("Envios de WhatsApp em pausa até 25/12/2026, 11h00");
    expect(normal.detail).toContain("Motivo: O número foi restringido.");
    expect(normal.detail).toContain("Respostas a quem escreveu nas últimas 24 horas continuam a sair.");
    const total = pauseSummary({ ...ok, paused: true, paused_indefinitely: true, pause_blocks_replies: true })!;
    expect(total.title).toBe("Envios de WhatsApp em pausa até serem retomados");
    expect(total.detail).toBe("Motivo não indicado. Nenhuma mensagem sai, nem respostas.");
  });
});

describe("painel", () => {
  it("sem conversas iniciadas não há taxa (não é 0%)", () => {
    expect(responseRate(0, 0)).toBeNull();
    expect(responseRate(20, 5)).toBe(25);
  });
  it("aviso de risco acima de 20 conversas novas por dia", () => {
    expect(isRiskyNewLimit(20)).toBe(false);
    expect(isRiskyNewLimit(21)).toBe(true);
  });
  it("limites fora do intervalo são recusados antes de chegar ao servidor", () => {
    const base = { newDailyLimit: 10, newMinGapMinutes: 5, coldGapDays: 7, followupDailyLimit: 20 };
    expect(validateLimits(base)).toBeNull();
    expect(validateLimits({ ...base, newDailyLimit: 201 })).toMatch(/Conversas novas por dia/);
    expect(validateLimits({ ...base, newMinGapMinutes: 0 })).toMatch(/Intervalo/);
    expect(validateLimits({ ...base, coldGapDays: 1.5 })).toMatch(/inteiro/);
  });
});

describe("diálogo de envio", () => {
  it("conversa nova mostra a contagem do dia", () => {
    expect(previewLine({ state: "allowed", kind: "new", used: 4, limit: 10 })).toEqual({ text: "Conversa nova: 4 de 10 hoje.", tone: "info" });
  });
  it("limite atingido, espera, contacto recente, oposição e resposta", () => {
    expect(previewLine({ state: "daily_limit", kind: "new", used: 10, limit: 10, retry_at: "2026-12-23T00:00:00Z" })).toEqual({
      text: "Conversa nova: 10 de 10 hoje. O limite de hoje foi atingido.", tone: "warning" });
    expect(previewLine({ state: "wait", kind: "new", used: 4, limit: 10, retry_at: "2026-12-22T11:05:00Z" })!.text).toContain("livre às 11h05");
    expect(previewLine({ state: "recent_contact", kind: "new", retry_at: "2026-12-27T09:53:00Z" })!.text).toContain("27/12/2026, 09h53");
    expect(previewLine({ state: "opted_out" })!.tone).toBe("blocked");
    expect(previewLine({ state: "allowed", kind: "reply" })!.text).toMatch(/^Resposta/);
    expect(previewLine({ state: "not_applicable" })).toBeNull();
  });
  it("próxima hora livre: arredonda aos 5 minutos e fica entre as 8h00 e as 22h00 de Lisboa", () => {
    const now = new Date("2026-12-22T11:00:00Z");
    expect(nextFreeSlot("2026-12-22T11:03:20Z", now)).toEqual({ date: "2026-12-22", time: "11:05" });
    expect(nextFreeSlot("2026-12-22T10:00:00Z", now)).toEqual({ date: "2026-12-22", time: "11:05" }); // já passou: 5 min a partir de agora
    expect(nextFreeSlot("2026-12-23T00:00:00Z", now)).toEqual({ date: "2026-12-23", time: "08:00" }); // limite diário
    expect(nextFreeSlot("2026-12-22T22:30:00Z", now)).toEqual({ date: "2026-12-23", time: "08:00" });
    expect(nextFreeSlot("2026-07-01T06:30:00Z", new Date("2026-07-01T06:00:00Z"))).toEqual({ date: "2026-07-01", time: "08:00" }); // 07h30 em Lisboa no verão
    expect(nextFreeSlot(null, now)).toBeNull();
  });
});

describe("subida gradual", () => {
  const now = new Date("2026-12-29T12:00:00Z");
  const base = { ramp_limit: 10, ramp_next_raise_at: "2026-12-29T09:00:00Z", new_daily_limit: 30, started_7d: 20, replied_7d: 5, paused: false };

  it("sem subida em curso não mostra nada, e o limite em vigor é o definido", () => {
    expect(rampInfo({ ...base, ramp_limit: null }, now)).toBeNull();
    expect(effectiveNewLimit({ new_daily_limit: 30 })).toBe(30);
    expect(effectiveNewLimit({ new_daily_limit: 30, new_effective_limit: 10 })).toBe(10);
  });

  it("sobe 5 quando passou uma semana e a resposta é de pelo menos 20%", () => {
    expect(rampInfo(base, now)).toMatchObject({ limit: 10, nextLimit: 15, canRaise: true });
    expect(rampInfo({ ...base, started_7d: 20, replied_7d: 4 }, now)?.canRaise).toBe(true);
  });

  it("não sobe antes da semana, com resposta abaixo de 20%, sem conversas ou em pausa", () => {
    expect(rampInfo({ ...base, ramp_next_raise_at: "2026-12-30T09:00:00Z" }, now)).toMatchObject({ canRaise: false });
    expect(rampInfo({ ...base, replied_7d: 3 }, now)?.canRaise).toBe(false);
    expect(rampInfo({ ...base, replied_7d: 3 }, now)?.text).toContain("15%");
    expect(rampInfo({ ...base, started_7d: 0, replied_7d: 0 }, now)?.canRaise).toBe(false);
    expect(rampInfo({ ...base, paused: true }, now)?.canRaise).toBe(false);
  });

  it("nunca propõe mais do que o limite definido", () => {
    expect(rampInfo({ ...base, ramp_limit: 15, new_daily_limit: 18 }, now)?.nextLimit).toBe(18);
    expect(rampInfo({ ...base, ramp_limit: 15, new_daily_limit: 15 }, now)).toBeNull();
    expect(rampInfo({ ...base, ramp_limit: 15, new_daily_limit: 10 }, now)).toBeNull();
  });
});
