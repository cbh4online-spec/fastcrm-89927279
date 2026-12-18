import { describe, expect, it, vi } from "vitest";
import { buildSequenceAutoMessage, callSequenceRpcWithRetry, isMissingSequenceAutoRpc, parseSequenceAutoClaim, sequenceAutoStatus, sequenceNameUnusable } from "@/lib/tasks/sequenceAutoSend";

const claimed = { state: "claimed", log_id: "log", task_id: "task", entity_type: "lead", entity_id: "lead", name: "Marta Costa", email: null, company_name: null, phone: "351900000001", body: "Olá {{primeiro_nome}}" };

describe("Reserva de mensagens automáticas de sequência", () => {
  it("só aceita uma reserva completa", () => {
    expect(parseSequenceAutoClaim(claimed)?.phone).toBe("351900000001");
    expect(parseSequenceAutoClaim({ ...claimed, state: "wait" })).toBeNull();
    expect(parseSequenceAutoClaim({ ...claimed, phone: " " })).toBeNull();
    expect(parseSequenceAutoClaim({ ...claimed, body: null })).toBeNull();
    expect(parseSequenceAutoClaim({ ...claimed, entity_type: "company" })).toBeNull();
    expect(parseSequenceAutoClaim(null)).toBeNull();
  });
  it("reconhece a função ainda por criar na base de dados", () => {
    expect(isMissingSequenceAutoRpc({ code: "PGRST202" })).toBe(true);
    expect(isMissingSequenceAutoRpc({ message: "Could not find the function public.sequence_auto_claim_next" })).toBe(true);
    expect(isMissingSequenceAutoRpc({ code: "42501", message: "Workspace access denied" })).toBe(false);
    expect(isMissingSequenceAutoRpc(null)).toBe(false);
  });
});

describe("Texto das mensagens automáticas", () => {
  it("preenche o primeiro nome", () => expect(buildSequenceAutoMessage(claimed)).toEqual({ ok: true, text: "Olá Marta" }));
  it("não sai com um nome provisório ou vazio", () => {
    for (const name of ["Sem nome", "Sem nome 2", "", null]) expect(buildSequenceAutoMessage({ ...claimed, name }).ok).toBe(false);
  });
  it("não trata a pessoa por um primeiro nome que não é uma palavra simples", () => {
    for (const name of ["T.A Cabeleireiros & Estética", "T H O N   E D U A R D O", "𝓝𝓮𝓾𝔃𝓪 𝓣𝓸𝓻𝓻𝓪𝓭𝓸"]) expect(sequenceNameUnusable(name, claimed.body)).toBe(true);
    for (const name of ["Érica Sylos", "Brünna Santos | UGC Creator", "Ci Martins", "Maria-João Silva"]) expect(sequenceNameUnusable(name, claimed.body)).toBe(false);
  });
  it("uma mensagem sem variáveis de nome sai com qualquer nome", () => expect(buildSequenceAutoMessage({ ...claimed, name: "Sem nome", body: "Olá, tudo bem?" })).toEqual({ ok: true, text: "Olá, tudo bem?" }));
  it("com o nome completo aceita nomes que não servem como primeiro nome", () => expect(buildSequenceAutoMessage({ ...claimed, name: "T.A Cabeleireiros", body: "Olá {{nome}}" })).toEqual({ ok: true, text: "Olá T.A Cabeleireiros" }));
  it("não sai com dados em falta nem variáveis por preencher", () => {
    expect(buildSequenceAutoMessage({ ...claimed, body: "Olá {{primeiro_nome}}, da {{empresa}}" }).ok).toBe(false);
    expect(buildSequenceAutoMessage({ ...claimed, body: "Às {{horario_proposto}}" }).ok).toBe(false);
    expect(buildSequenceAutoMessage({ ...claimed, body: "Olá {{apelido}}" }).ok).toBe(false);
    expect(buildSequenceAutoMessage({ ...claimed, body: "   " }).ok).toBe(false);
  });
});

describe("Estado do envio automático na tarefa", () => {
  const base = { scheduledAt: "2026-12-08T10:00:00Z", claimedAt: null, errorMessage: null, enrollmentStatus: "active" };
  it("agendada mostra a previsão", () => expect(sequenceAutoStatus({ ...base, status: "scheduled" })).toMatchObject({ problem: false }));
  it("reservada sem resultado pede verificação", () => expect(sequenceAutoStatus({ ...base, status: "scheduled", claimedAt: "2026-12-08T10:00:05Z" })).toMatchObject({ problem: true }));
  it("em erro mostra o motivo", () => expect(sequenceAutoStatus({ ...base, status: "error", errorMessage: "Z-API desligado" })?.text).toContain("Z-API desligado."));
  it("enviada não mostra nada", () => expect(sequenceAutoStatus({ ...base, status: "sent" })).toBeNull());
  it("parada ou em pausa não promete envio", () => {
    expect(sequenceAutoStatus({ ...base, status: "scheduled", stopped: true })).toBeNull();
    expect(sequenceAutoStatus({ ...base, status: "skipped", errorMessage: "Enrollment paused" })).toMatchObject({ problem: false });
  });
});

describe("Registo do resultado de um envio", () => {
  const noWait = () => Promise.resolve();
  const network = { data: null, error: { message: "TypeError: Failed to fetch", code: "" } };
  const done = { data: { state: "sent" }, error: null };
  it("repete até 3 vezes quando a rede falha e pára logo que o registo fica feito", async () => {
    const call = vi.fn().mockResolvedValueOnce(network).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(done);
    expect(await callSequenceRpcWithRetry(call, 3, noWait)).toEqual(done);
    expect(call).toHaveBeenCalledTimes(3);
  });
  it("desiste depois da tentativa inicial e de 3 repetições", async () => {
    const call = vi.fn().mockResolvedValue(network);
    expect((await callSequenceRpcWithRetry(call, 3, noWait)).error).toBeTruthy();
    expect(call).toHaveBeenCalledTimes(4);
  });
  it("não repete um erro devolvido pelo servidor", async () => {
    const call = vi.fn().mockResolvedValue({ data: null, error: { code: "42501", message: "Message unavailable" } });
    expect((await callSequenceRpcWithRetry(call, 3, noWait)).error?.code).toBe("42501");
    expect(call).toHaveBeenCalledTimes(1);
  });
});
