import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  AUTOPILOT_DRAFT_PROMPTS,
  checkDraftRequest,
  createReplyDraft,
  saveFlowDraft,
  type DraftRequest,
} from "../../../supabase/functions/ai-inbox-reply/draft";
import type { InboxContext } from "../../../supabase/functions/ai-inbox-reply/suggestion";
import {
  AUTOPILOT_INTENT_PROMPT,
  classifyIntent,
  notifyDraftReady,
  requestAutopilotDraft,
  saveFixedDraft,
  validateIntent,
} from "../../../supabase/functions/_shared/autopilot-drafts";
import type { LLMDeps } from "../../../supabase/functions/_shared/llm-gateway";

// Auto-Pilot em modo rascunho, pela porta única de LLMs: sem rede nem base.

const WS = "00000000-0000-4000-8000-000000000001";
const CONV = "00000000-0000-4000-8000-0000000000c1";
const GROUP = "00000000-0000-4000-8000-0000000000a1";
const LEAD = "00000000-0000-4000-8000-0000000000d1";

type Call = { fn: string; args: Record<string, unknown> };

function fakeDb(opts: { deny?: string; draftError?: string } = {}) {
  const rpcCalls: Call[] = [];
  const logs: Record<string, unknown>[] = [];
  const drafts: Record<string, unknown>[] = [];
  const db = {
    rpc(fn: string, args: Record<string, unknown>) {
      rpcCalls.push({ fn, args });
      if (fn === "ai_quota_reserve") {
        return Promise.resolve(opts.deny
          ? { data: { allowed: false, reason: opts.deny }, error: null }
          : { data: { allowed: true, reservation_id: "res-1", is_overage: false }, error: null });
      }
      return Promise.resolve({ data: { ok: true }, error: null });
    },
    from(table: string) {
      return {
        insert(row: Record<string, unknown>) {
          if (table === "ai_reply_drafts") {
            drafts.push(row);
            return {
              select: () => ({
                single: () => Promise.resolve(opts.draftError
                  ? { data: null, error: { message: opts.draftError } }
                  : { data: { id: `draft-${drafts.length}` }, error: null }),
              }),
            };
          }
          logs.push(row);
          return Promise.resolve({ error: null });
        },
      };
    },
  };
  return {
    db, rpcCalls, logs, drafts,
    get quota() { return rpcCalls.filter((c) => c.fn.startsWith("ai_quota_")).map((c) => c.fn); },
  };
}

type Reply = { status: number; body: unknown };

function fakeFetch(replies: Reply[]) {
  const requests: { url: string; body: any }[] = [];
  const fn = async (url: string, init: { body: string }) => {
    requests.push({ url, body: JSON.parse(init.body) });
    const r = replies.shift();
    if (!r) throw new Error("sem resposta preparada");
    return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.body, text: async () => JSON.stringify(r.body) };
  };
  return { fn, requests };
}

const toolReply = (name: string, args: unknown) => ({
  status: 200,
  body: { choices: [{ message: { tool_calls: [{ function: { name, arguments: JSON.stringify(args) } }] } }], usage: { prompt_tokens: 700, completion_tokens: 120 } },
});

const deps = (db: ReturnType<typeof fakeDb>, f: ReturnType<typeof fakeFetch>) => ({
  db: db.db as unknown as LLMDeps["db"] & Parameters<typeof createReplyDraft>[3]["db"],
  fetch: f.fn as unknown as LLMDeps["fetch"],
  env: (k: string) => (k === "LOVABLE_API_KEY" ? "test-key" : undefined),
});

const ctx: InboxContext = {
  businessName: "Loja Exemplo",
  knowledge: [{ id: "k1", title: "Horário", question: "Qual o horário?", content: "Abrimos das 9h às 18h, de segunda a sexta." }],
  persona: null,
  memories: [],
};

const request: DraftRequest = {
  channel: "whatsapp",
  source: "autopilot",
  conversationId: CONV,
  leadId: LEAD,
  messages: [{ direction: "inbound", content: "Olá, a que horas abrem? Liguem-me para o 912 345 678 ou ana.silva@example.pt" }],
  leadData: { id: LEAD, name: "Ana Maria Silva", status: "new" },
};

const good = {
  reasoning: "Horário da base de conhecimento.",
  suggestions: [
    { text: "Olá Ana! Abrimos das 9h às 18h, de segunda a sexta.", tone: "friendly", intent: "Horário" },
    { text: "Bom dia, Ana. O horário é das 9h às 18h, dias úteis.", tone: "professional", intent: "Horário" },
  ],
};

describe("Auto-Pilot: pedido do rascunho", () => {
  it("valida canal, origem, destino e mensagens", () => {
    expect(checkDraftRequest(request)).toBeNull();
    expect(checkDraftRequest({ ...request, channel: "email" as never })).toBe("canal inválido");
    expect(checkDraftRequest({ ...request, source: "flow" as never })).toBe("origem inválida");
    expect(checkDraftRequest({ ...request, conversationId: null })).toBe("conversa ou grupo em falta");
    expect(checkDraftRequest({ ...request, conversationId: null, groupId: GROUP })).toBeNull();
    expect(checkDraftRequest({ ...request, messages: [{ direction: "inbound", content: "  " }] })).toBe("sem mensagens");
  });

  it("prompts com id próprio e versão por tipo; o seguimento pede seguimento", () => {
    expect(AUTOPILOT_DRAFT_PROMPTS.reply.id).toBe("autopilot-draft");
    expect(AUTOPILOT_DRAFT_PROMPTS.reply.version).toMatch(/^reply@\d{4}-\d{2}-\d{2}\.\d+$/);
    expect(AUTOPILOT_DRAFT_PROMPTS.followup.version).toMatch(/^followup@/);
    expect(AUTOPILOT_DRAFT_PROMPTS.reply.tool.name).toBe("suggest_replies");
    const msg = AUTOPILOT_DRAFT_PROMPTS.followup.buildUserMessage({
      action: "suggest_reply", channel: "whatsapp", businessName: "X", conversation: [{ from: "equipa", text: "Olá" }],
      contact: null, opportunity: null, knowledge: [], persona: null, memories: [],
    });
    expect(msg.startsWith("Tarefa: o cliente não respondeu")).toBe(true);
    expect(msg).toContain("RASCUNHO");
  });
});

describe("Auto-Pilot: rascunho pela porta LLM", () => {
  it("grava um rascunho pendente e nunca chama envio; dados pessoais não chegam ao modelo", async () => {
    const db = fakeDb();
    const f = fakeFetch([toolReply("suggest_replies", good)]);
    const out = await createReplyDraft(request, ctx, { workspaceId: WS }, deps(db, f));

    expect(out).toMatchObject({ status: "drafted", draftId: "draft-1", body: good.suggestions[0].text });
    expect(db.drafts).toHaveLength(1);
    expect(db.drafts[0]).toMatchObject({
      workspace_id: WS, channel: "whatsapp", source: "autopilot", conversation_id: CONV, group_id: null,
      lead_id: LEAD, body: good.suggestions[0].text, alternatives: [good.suggestions[1].text],
      prompt_version: AUTOPILOT_DRAFT_PROMPTS.reply.version,
    });
    expect(db.drafts[0]).not.toHaveProperty("status"); // o gatilho da 0245 força «pending»
    // Um único pedido, só ao fornecedor do modelo: nenhuma função de envio.
    expect(f.requests).toHaveLength(1);
    expect(f.requests[0].url).toContain("ai.gateway.lovable.dev");
    expect(f.requests.some((r) => /whatsapp|telegram|send/i.test(r.url))).toBe(false);
    const sent = JSON.stringify(f.requests[0].body.messages);
    expect(sent).not.toMatch(/912 345 678|ana\.silva@example\.pt|Silva/);
    expect(db.quota).toEqual(["ai_quota_reserve", "ai_quota_commit"]);
    expect(db.logs[0]).toMatchObject({ feature: "autopilot-draft", prompt_version: AUTOPILOT_DRAFT_PROMPTS.reply.version, user_id: null, entity_type: "conversation", entity_id: CONV });
  });

  it("seguimento usa o prompt de seguimento e guarda a origem", async () => {
    const db = fakeDb();
    const f = fakeFetch([toolReply("suggest_replies", good)]);
    const out = await createReplyDraft({ ...request, source: "followup", followupQueueId: "00000000-0000-4000-8000-0000000000f1" }, ctx, { workspaceId: WS }, deps(db, f));
    expect(out.status).toBe("drafted");
    expect(db.drafts[0]).toMatchObject({ source: "followup", followup_queue_id: "00000000-0000-4000-8000-0000000000f1", prompt_version: AUTOPILOT_DRAFT_PROMPTS.followup.version });
    expect(f.requests[0].body.messages[1].content).toContain("o cliente não respondeu");
  });

  it("grupo do Telegram: rascunho ligado ao grupo", async () => {
    const db = fakeDb();
    const f = fakeFetch([toolReply("suggest_replies", good)]);
    await createReplyDraft({ ...request, channel: "telegram", conversationId: null, groupId: GROUP, leadId: null, leadData: null }, ctx, { workspaceId: WS }, deps(db, f));
    expect(db.drafts[0]).toMatchObject({ channel: "telegram", conversation_id: null, group_id: GROUP });
    expect(db.logs[0]).toMatchObject({ entity_type: "group", entity_id: GROUP });
  });

  it("recusa: sem rascunho, sem repetir, quota devolvida, custo registado", async () => {
    const db = fakeDb();
    const f = fakeFetch([{ status: 200, body: { choices: [{ finish_reason: "content_filter", message: {} }], usage: { prompt_tokens: 500, completion_tokens: 0 } } }]);
    const out = await createReplyDraft(request, ctx, { workspaceId: WS }, deps(db, f));
    expect(out.status).toBe("refused");
    expect(f.requests).toHaveLength(1);
    expect(db.drafts).toHaveLength(0);
    expect(db.quota).toEqual(["ai_quota_reserve", "ai_quota_release"]);
    expect(db.logs[0]).toMatchObject({ error_type: "refusal" });
  });

  it("contacto inventado pelo modelo: resposta inválida, sem rascunho nem alternativo", async () => {
    const db = fakeDb();
    const f = fakeFetch([toolReply("suggest_replies", { reasoning: "", suggestions: [{ text: "Ligue para 912 000 111.", tone: "friendly", intent: "x" }] })]);
    const out = await createReplyDraft(request, ctx, { workspaceId: WS }, deps(db, f));
    expect(out.status).toBe("invalid_output");
    expect(f.requests).toHaveLength(1);
    expect(db.drafts).toHaveLength(0);
    expect(db.quota).toEqual(["ai_quota_reserve", "ai_quota_release"]);
  });

  it("falha técnica (503) passa ao modelo alternativo", async () => {
    const db = fakeDb();
    const f = fakeFetch([{ status: 503, body: {} }, toolReply("suggest_replies", good)]);
    const out = await createReplyDraft(request, ctx, { workspaceId: WS }, deps(db, f));
    expect(out.status).toBe("drafted");
    expect(f.requests.map((r) => r.body.model)).toEqual(["google/gemini-3-flash-preview", "google/gemini-2.5-flash"]);
  });

  it("quota recusada: não chama o modelo nem grava", async () => {
    const db = fakeDb({ deny: "quota_exhausted" });
    const f = fakeFetch([]);
    const out = await createReplyDraft(request, ctx, { workspaceId: WS }, deps(db, f));
    expect(out).toMatchObject({ status: "quota", reason: "quota_exhausted" });
    expect(f.requests).toHaveLength(0);
    expect(db.drafts).toHaveLength(0);
  });

  it("pedido inválido termina antes da quota", async () => {
    const db = fakeDb();
    const f = fakeFetch([]);
    const out = await createReplyDraft({ ...request, messages: [] }, ctx, { workspaceId: WS }, deps(db, f));
    expect(out.status).toBe("skipped");
    expect(db.rpcCalls).toHaveLength(0);
  });

  it("falha ao gravar o rascunho propaga erro (nada é enviado em alternativa)", async () => {
    const db = fakeDb({ draftError: "relation does not exist" });
    const f = fakeFetch([toolReply("suggest_replies", good)]);
    await expect(createReplyDraft(request, ctx, { workspaceId: WS }, deps(db, f))).rejects.toThrow(/ai_reply_drafts/);
  });

  it("respostas de fluxo conversacional também ficam em rascunho, sem IA", async () => {
    const db = fakeDb();
    const out = await saveFlowDraft(db.db as never, WS, request, ["Olá!", " ", "Qual o seu código postal?"], "Qualificação");
    expect(out.status).toBe("drafted");
    expect(db.drafts[0]).toMatchObject({ source: "flow", body: "Olá!\n\nQual o seu código postal?", model: null, prompt_version: "flow:Qualificação" });
    expect(db.rpcCalls).toHaveLength(0);
  });
});

describe("Auto-Pilot: intenção pela porta LLM", () => {
  it("valida a intenção", () => {
    expect(validateIntent({ intent: "sales", confidence: 0.9 })).toEqual({ intent: "sales", confidence: 0.9 });
    expect(validateIntent({ intent: "buy", confidence: 0.9 })).toBeNull();
    expect(validateIntent({ intent: "sales", confidence: 2 })).toBeNull();
  });

  it("classifica com quota e registo; falha devolve null", async () => {
    const db = fakeDb();
    const f = fakeFetch([toolReply("classify_intent", { intent: "complaint", confidence: 0.8 })]);
    const r = await classifyIntent("Isto chegou partido! 912 345 678", { workspaceId: WS, conversationId: CONV }, deps(db, f));
    expect(r).toEqual({ intent: "complaint", confidence: 0.8 });
    expect(f.requests[0].body.model).toBe("google/gemini-2.5-flash-lite");
    expect(JSON.stringify(f.requests[0].body.messages)).not.toContain("912 345 678");
    expect(db.logs[0]).toMatchObject({ feature: AUTOPILOT_INTENT_PROMPT.id, prompt_version: AUTOPILOT_INTENT_PROMPT.version });

    const db2 = fakeDb({ deny: "quota_exhausted" });
    expect(await classifyIntent("Olá", { workspaceId: WS }, deps(db2, fakeFetch([])))).toBeNull();
  });
});

describe("Auto-Pilot: pedido a ai-inbox-reply e aviso", () => {
  it("pede action=autopilot_draft com a chave de serviço", async () => {
    const f = fakeFetch([{ status: 200, body: { status: "drafted", draftId: "d1", body: "Olá" } }]);
    const r = await requestAutopilotDraft({ workspaceId: WS, channel: "whatsapp", source: "autopilot", conversationId: CONV, messages: [{ direction: "inbound", content: "Olá" }] },
      { supabaseUrl: "https://x.supabase.co", serviceRoleKey: "srk" }, f.fn as never);
    expect(r).toMatchObject({ status: "drafted", draftId: "d1" });
    expect(f.requests[0].url).toBe("https://x.supabase.co/functions/v1/ai-inbox-reply");
    expect(f.requests[0].body.action).toBe("autopilot_draft");
  });

  it("erro HTTP ou rede: falha sem lançar", async () => {
    const f = fakeFetch([{ status: 500, body: { error: "draft_save_failed" } }]);
    expect(await requestAutopilotDraft({ workspaceId: WS, channel: "whatsapp", source: "autopilot", conversationId: CONV, messages: [] },
      { supabaseUrl: "u", serviceRoleKey: "k" }, f.fn as never)).toEqual({ status: "failed", error: "draft_save_failed" });
    expect((await requestAutopilotDraft({ workspaceId: WS, channel: "whatsapp", source: "autopilot", messages: [] },
      { supabaseUrl: "u", serviceRoleKey: "k" }, fakeFetch([]).fn as never)).status).toBe("failed");
  });

  it("avisa quem tem a conversa atribuída, senão os membros", async () => {
    const inserted: Record<string, unknown>[][] = [];
    const db = {
      from: (t: string) => ({
        select: () => ({ eq: () => Promise.resolve({ data: t === "workspace_members" ? [{ user_id: "u1" }, { user_id: "u2" }] : [] }) }),
        insert: (rows: Record<string, unknown>[]) => { inserted.push(rows); return Promise.resolve({ error: null }); },
      }),
    };
    await notifyDraftReady(db, { workspaceId: WS, draftId: "d1", channel: "whatsapp", source: "autopilot", assignedTo: "u9", conversationId: CONV });
    await notifyDraftReady(db, { workspaceId: WS, draftId: "d2", channel: "telegram", source: "autopilot", groupId: GROUP });
    expect(inserted[0].map((r) => r.user_id)).toEqual(["u9"]);
    expect(inserted[0][0]).toMatchObject({ type: "autopilot_draft", metadata: { draft_id: "d1", conversation_id: CONV } });
    expect(inserted[1].map((r) => r.user_id)).toEqual(["u1", "u2"]);
  });
});

describe("Auto-Pilot: mensagens fixas do workspace", () => {
  it("ficam em rascunho, sem IA nem quota", async () => {
    const db = fakeDb();
    const id = await saveFixedDraft(db.db as never, { workspaceId: WS, channel: "whatsapp", kind: "out_of_hours", text: "  Respondemos amanhã a partir das 9h. ", conversationId: CONV, leadId: LEAD });
    expect(id).toBe("draft-1");
    expect(db.drafts[0]).toMatchObject({ source: "fixed", body: "Respondemos amanhã a partir das 9h.", prompt_version: "fixed:out_of_hours", conversation_id: CONV, model: null });
    expect(db.rpcCalls).toHaveLength(0);
  });

  it("texto vazio, sem destino ou falha ao gravar: null, nada enviado", async () => {
    expect(await saveFixedDraft(fakeDb().db as never, { workspaceId: WS, channel: "telegram", kind: "out_of_hours", text: " ", groupId: GROUP })).toBeNull();
    expect(await saveFixedDraft(fakeDb().db as never, { workspaceId: WS, channel: "whatsapp", kind: "handoff_notice", text: "Olá" })).toBeNull();
    expect(await saveFixedDraft(fakeDb({ draftError: "x" }).db as never, { workspaceId: WS, channel: "whatsapp", kind: "handoff_notice", text: "Olá", conversationId: CONV })).toBeNull();
  });
});

describe("Auto-Pilot: nenhum texto de IA é enviado sem revisão (código)", () => {
  const read = (p: string) => readFileSync(resolve(__dirname, "../../../supabase/functions", p), "utf8");

  it("ai-inbox-reply deixou o caminho antigo (fornecedor direto + aiGate)", () => {
    const src = read("ai-inbox-reply/index.ts");
    expect(src).not.toContain("ai.gateway.lovable.dev");
    expect(src).not.toMatch(/aiGate\(|logAIUsage\(/);
    expect(src).toContain('action !== "autopilot_draft"');
  });

  it("WhatsApp: nada é enviado ao cliente; IA e mensagens fixas viram rascunho", () => {
    const src = read("_shared/whatsapp-autopilot.ts");
    expect(src).not.toContain("ai.gateway.lovable.dev");
    expect(src).not.toMatch(/whatsapp-send-message|whatsapp-pro-send|sendWhatsAppAutopilotMessage/);
    expect(src).toContain("requestAutopilotDraft(");
    expect(src).toMatch(/kind: "out_of_hours",\s*text: autopilotConfig\.out_of_hours_message/);
    expect(src).toMatch(/kind: "handoff_notice",\s*text: autopilotConfig\.handoff_notification_message/);
    expect(src).not.toContain("response_sent");
  });

  it("Telegram: nada é enviado ao cliente; fora de horas também vira rascunho", () => {
    const src = read("telegram-poll/index.ts");
    expect(src).not.toMatch(/sendMessage|sendChatAction|sendTelegramMessage/);
    expect(src).toContain("requestAutopilotDraft(");
    expect(src).toMatch(/kind: 'out_of_hours',\s*text: autopilotConfig\.out_of_hours_message/);
  });

  it("Seguimento automático pede rascunho com action e mensagens", () => {
    const src = read("auto-followup-scheduler/index.ts");
    expect(src).toContain("requestAutopilotDraft(");
    expect(src).not.toContain("is_followup: true");
  });
});
