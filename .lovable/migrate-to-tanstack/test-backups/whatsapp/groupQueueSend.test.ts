import { describe, expect, it } from "vitest";
import { queuePaceDecision, scheduledRowRoute } from "@/lib/whatsapp/scheduledSend";
import { groupQueueFailureReason, groupQueueSendBody } from "@/lib/whatsapp/groupQueueSend";
import { parseReplyTarget, replyBelongsToTarget } from "../../../supabase/functions/_shared/whatsappReplyTarget";

const GROUP = "120363430376271432-group";
const WS = "11111111-2222-4333-8444-555555555555";
const row = { id: "q1", body: "Olá grupo", conversation_id: null, group_id: GROUP, reply_to_message_id: null as string | null };

describe("linha da fila com destino de grupo", () => {
  it("sai pela rota de grupo, mesmo sem ficha nem conversa", () => {
    expect(scheduledRowRoute({ dispatch: "browser" }, null, { target_type: "group", group_id: GROUP })).toBe("group");
  });
  it("é recusada sem um ID de grupo válido", () => {
    expect(scheduledRowRoute({ dispatch: "browser" }, null, { target_type: "group", group_id: null })).toBe("invalid");
    expect(scheduledRowRoute({ dispatch: "browser" }, null, { target_type: "group", group_id: "351912345678" })).toBe("invalid");
  });
  it("não muda a rota das linhas individuais", () => {
    expect(scheduledRowRoute({ entity_type: "lead", entity_id: "l1" }, null, { target_type: "lead", group_id: null })).toBe("entity");
    expect(scheduledRowRoute({ source: "inbox" }, "c1", { target_type: "lead", group_id: null })).toBe("inbox");
  });
  it("envia o grupo como destino, sem telefone, e só cita quando há mensagem a citar", () => {
    const plain = groupQueueSendBody(row, WS);
    expect(plain).toMatchObject({ workspaceId: WS, groupId: GROUP, messageType: "text", text: "Olá grupo" });
    expect(plain).not.toHaveProperty("phone");
    expect(plain).not.toHaveProperty("replyToMessageId");
    expect(groupQueueSendBody({ ...row, reply_to_message_id: "3EB0ABC123" }, WS).replyToMessageId).toBe("3EB0ABC123");
  });
  it("guarda o motivo devolvido pela Z-API na falha", () => {
    expect(groupQueueFailureReason({ error: "Falha ao enviar via Z-API", details: "Phone not connected" }))
      .toBe("Falha ao enviar via Z-API: Phone not connected");
    expect(groupQueueFailureReason({ error: "Este grupo não está disponível." })).toBe("Este grupo não está disponível.");
  });
});

describe("ritmo da fila (máximo diário e intervalo)", () => {
  const now = new Date("2026-12-16T10:00:00Z");
  it("não envia quando o máximo diário já foi atingido", () => {
    expect(queuePaceDecision({ sentToday: 30, lastSentAtIso: null, dailyLimit: 30, gapSeconds: 120, now })).toBe("daily_limit");
  });
  it("espera pelo intervalo mínimo desde a última mensagem", () => {
    expect(queuePaceDecision({ sentToday: 1, lastSentAtIso: "2026-12-16T09:59:00Z", dailyLimit: 30, gapSeconds: 120, now })).toBe("gap");
    expect(queuePaceDecision({ sentToday: 1, lastSentAtIso: "2026-12-16T09:58:00Z", dailyLimit: 30, gapSeconds: 120, now })).toBe("send");
  });
});

describe("mensagem a citar", () => {
  const conv = { id: "c1", channel: "whatsapp", external_thread_id: GROUP };
  it("aceita um messageId da Z-API e recusa valores estranhos", () => {
    expect(parseReplyTarget(undefined)).toEqual({ ok: true, messageId: null });
    expect(parseReplyTarget(" 3EB0ABC123 ")).toEqual({ ok: true, messageId: "3EB0ABC123" });
    expect(parseReplyTarget("id com espaços").ok).toBe(false);
    expect(parseReplyTarget(42).ok).toBe(false);
  });
  it("só cita uma mensagem da conversa do próprio grupo", () => {
    expect(replyBelongsToTarget(conv, { groupKeys: [GROUP], phone: "" })).toBe(true);
    expect(replyBelongsToTarget(conv, { groupKeys: ["120363000000000001-group"], phone: "" })).toBe(false);
    expect(replyBelongsToTarget(null, { groupKeys: [GROUP], phone: "" })).toBe(false);
    expect(replyBelongsToTarget(conv, { conversationId: "c2", groupKeys: [GROUP], phone: "" })).toBe(false);
  });
  it("numa conversa individual compara o número, nunca um grupo", () => {
    const dm = { id: "c9", channel: "whatsapp", external_thread_id: "+351912345678" };
    expect(replyBelongsToTarget(dm, { groupKeys: [], phone: "351912345678" })).toBe(true);
    expect(replyBelongsToTarget(conv, { groupKeys: [], phone: "120363430376271432" })).toBe(false);
  });
});
