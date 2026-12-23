import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveTrustedMessage } from "../../../supabase/functions/extract-contact-from-messages/guard";

const WS = "11111111-1111-4111-8111-111111111111";
const OTHER_WS = "22222222-2222-4222-8222-222222222222";
const CONV = "33333333-3333-4333-8333-333333333333";
const MSG = "44444444-4444-4444-8444-444444444444";
const LEAD = "55555555-5555-4555-8555-555555555555";

type Row = Record<string, unknown>;

/** Base falsa: devolve a linha de cada tabela cujo id coincide com o .eq("id", …). */
function fakeDb(tables: Record<string, Row[]>) {
  return {
    from(table: string) {
      let id: unknown;
      const q = {
        select: () => q,
        eq: (col: string, v: unknown) => {
          if (col === "id") id = v;
          return q;
        },
        maybeSingle: async () => ({ data: (tables[table] ?? []).find((r) => r.id === id) ?? null }),
      };
      return q;
    },
  };
}

const realMessage = {
  id: MSG,
  conversation_id: CONV,
  workspace_id: WS,
  direction: "inbound",
  content: "Olá, sou a Ana da Beautyli Headspa, o meu email é ana@exemplo.pt",
};
const realConv = { id: CONV, workspace_id: WS, lead_id: LEAD };

const body = (over: Row = {}) => ({
  message_id: MSG,
  conversation_id: CONV,
  workspace_id: WS,
  content: "texto do pedido que não deve ser usado",
  ...over,
});

describe("extract-contact-from-messages: resolveTrustedMessage", () => {
  it("usa o texto e a lead lidos da base, nunca os do pedido", async () => {
    const db = fakeDb({ messages: [realMessage], conversations: [realConv] });
    const r = await resolveTrustedMessage(db, body());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.message.content).toBe(realMessage.content);
      expect(r.message.leadId).toBe(LEAD);
      expect(r.message.workspaceId).toBe(WS);
    }
  });

  it("recusa ids que não são UUID", async () => {
    const db = fakeDb({ messages: [realMessage], conversations: [realConv] });
    expect(await resolveTrustedMessage(db, body({ message_id: "x" }))).toEqual({ ok: false, reason: "missing fields" });
  });

  it("recusa mensagem inexistente (texto inventado sem mensagem real)", async () => {
    const db = fakeDb({ messages: [], conversations: [realConv] });
    expect(await resolveTrustedMessage(db, body())).toEqual({ ok: false, reason: "message not found" });
  });

  it("recusa quando o workspace do pedido não é o da mensagem", async () => {
    const db = fakeDb({ messages: [realMessage], conversations: [realConv] });
    expect(await resolveTrustedMessage(db, body({ workspace_id: OTHER_WS }))).toEqual({
      ok: false,
      reason: "message mismatch",
    });
  });

  it("recusa quando a conversa do pedido não é a da mensagem", async () => {
    const db = fakeDb({ messages: [realMessage], conversations: [realConv] });
    const otherConv = "66666666-6666-4666-8666-666666666666";
    expect(await resolveTrustedMessage(db, body({ conversation_id: otherConv }))).toEqual({
      ok: false,
      reason: "message mismatch",
    });
  });

  it("recusa mensagens enviadas (outbound)", async () => {
    const db = fakeDb({ messages: [{ ...realMessage, direction: "outbound" }], conversations: [realConv] });
    expect(await resolveTrustedMessage(db, body())).toEqual({ ok: false, reason: "not inbound" });
  });

  it("recusa conversa de outro workspace e conversa sem lead", async () => {
    const dbOther = fakeDb({ messages: [realMessage], conversations: [{ ...realConv, workspace_id: OTHER_WS }] });
    expect(await resolveTrustedMessage(dbOther, body())).toEqual({ ok: false, reason: "conversation mismatch" });
    const dbNoLead = fakeDb({ messages: [realMessage], conversations: [{ ...realConv, lead_id: null }] });
    expect(await resolveTrustedMessage(dbNoLead, body())).toEqual({ ok: false, reason: "no lead found" });
  });
});

describe("pontos de entrada das duas funções", () => {
  const extractSrc = readFileSync("supabase/functions/extract-contact-from-messages/index.ts", "utf8");
  const analyzeSrc = readFileSync("supabase/functions/whatsapp-conversation-ai-analyze/index.ts", "utf8");

  it("extract-contact-from-messages: modo único passa pela verificação; lote exige autorização", () => {
    expect(extractSrc).toContain("resolveTrustedMessage(");
    expect(extractSrc).toMatch(/authorizeRequest\(supabase, req, .*"crm\.write"\)/);
  });

  it("whatsapp-conversation-ai-analyze: o cabeçalho x-internal-call já não basta", () => {
    expect(analyzeSrc).not.toMatch(/headers\.get\(['"]x-internal-call['"]\)/);
    expect(analyzeSrc).toContain("isInternalCall(req)");
    expect(analyzeSrc).toMatch(/authorizeRequest\(admin, req, conv\.workspace_id, 'inbox\.read'\)/);
  });
});
