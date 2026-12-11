import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  bookingLinkUrl,
  buildInboxInput,
  checkHumanRequest,
  runHumanInboxReply,
  type HumanReplyRequest,
  type InboxContext,
} from "../../../supabase/functions/ai-inbox-reply/suggestion";
import {
  INBOX_REPLY_PROMPTS,
  INBOX_REPLY_VERSION,
  buildInboxUserMessage,
  validateInboxReply,
} from "../../../supabase/functions/ai-inbox-reply/prompt";
import type { LLMDeps } from "../../../supabase/functions/_shared/llm-gateway";

// Sugestão de resposta na Caixa de entrada pela porta única de LLMs: sem rede nem base.

type Call = { fn: string; args: Record<string, unknown> };

function fakeDb(opts: { deny?: string } = {}) {
  const rpcCalls: Call[] = [];
  const logs: Record<string, unknown>[] = [];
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
    from(_t: string) {
      return { insert(row: Record<string, unknown>) { logs.push(row); return Promise.resolve({ error: null }); } };
    },
  };
  return {
    db, rpcCalls, logs,
    get quota() { return rpcCalls.filter((c) => c.fn.startsWith("ai_quota_")).map((c) => c.fn); },
    get cost() { return rpcCalls.filter((c) => c.fn === "increment_ai_usage"); },
  };
}

type Reply = { status: number; body: unknown };

function fakeFetch(replies: Reply[]) {
  const requests: { url: string; body: { model: string; messages: { role: string; content: string }[]; tool_choice: { function: { name: string } } } }[] = [];
  const fn = async (url: string, init: { body: string }) => {
    requests.push({ url, body: JSON.parse(init.body) });
    const r = replies.shift();
    if (!r) throw new Error("sem resposta preparada");
    return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.body, text: async () => JSON.stringify(r.body) };
  };
  return { fn, requests };
}

const toolReply = (args: unknown) => ({
  status: 200,
  body: { choices: [{ message: { tool_calls: [{ function: { name: "suggest_replies", arguments: JSON.stringify(args) } }] } }], usage: { prompt_tokens: 800, completion_tokens: 150 } },
});

const deps = (db: ReturnType<typeof fakeDb>, f: ReturnType<typeof fakeFetch>): LLMDeps => ({
  db: db.db,
  fetch: f.fn as unknown as LLMDeps["fetch"],
  env: (k) => (k === "LOVABLE_API_KEY" ? "test-key" : undefined),
});

const ctx: InboxContext = {
  businessName: "Loja Exemplo",
  knowledge: [{ id: "k1", title: "Horário", question: "Qual o horário?", content: "Abrimos das 9h às 18h, de segunda a sexta." }],
  persona: null,
  memories: [],
};

const RUN = { workspaceId: "00000000-0000-0000-0000-000000000001", userId: "u-1" };

const request: HumanReplyRequest = {
  action: "suggest_reply",
  channel: "whatsapp",
  messages: [
    { content: "Olá, a que horas abrem? O meu email é ana.silva@example.pt e o telemóvel 912 345 678.", direction: "inbound" },
  ],
  leadData: { id: "lead-1", name: "Ana Maria Silva", status: "new", tags: ["loja"] },
};

const goodSuggestions = {
  reasoning: "Responde ao horário com a base de conhecimento.",
  suggestions: [
    { text: "Olá Ana! Abrimos das 9h às 18h, de segunda a sexta. Quer passar cá esta semana?", tone: "friendly", intent: "Responder ao horário" },
    { text: "Bom dia, Ana. O nosso horário é das 9h às 18h, dias úteis.", tone: "professional", intent: "Informar" },
  ],
};

describe("ai-inbox-reply: entrada do modelo", () => {
  it("só envia o primeiro nome do contacto, nunca email nem telefone", () => {
    const input = buildInboxInput({ ...request, leadData: { ...request.leadData, email: "x@y.pt", phone: "912345678" } as HumanReplyRequest["leadData"] }, ctx);
    expect(input.contact?.firstName).toBe("Ana");
    expect(JSON.stringify(input.contact)).not.toMatch(/x@y\.pt|912345678|Silva/);
  });

  it("guarda só as últimas 20 mensagens e corta textos longos", () => {
    const messages = Array.from({ length: 30 }, (_, i) => ({ content: `m${i} ${"a".repeat(3000)}`, direction: "inbound" }));
    const input = buildInboxInput({ action: "suggest_reply", messages }, ctx);
    expect(input.conversation).toHaveLength(20);
    expect(input.conversation[0].text.startsWith("m10 ")).toBe(true);
    expect(input.conversation[0].text.length).toBe(1500);
  });

  it("marca conteúdo externo como dados e aplica a regra sem base de conhecimento", () => {
    const withKb = buildInboxUserMessage(buildInboxInput(request, ctx));
    expect(withKb).toContain("<dados>");
    expect(withKb).toContain("Abrimos das 9h às 18h");
    const noKb = buildInboxUserMessage(buildInboxInput(request, { ...ctx, knowledge: [] }));
    expect(noKb).toContain("nenhuma entrada relevante");
  });

  it("quando o cliente aceita o que a equipa ofereceu, pede a entrega e dá só as ligações de marcação ativas", () => {
    expect(INBOX_REPLY_PROMPTS.suggest_reply.system).toMatch(/ACEITA algo que a equipa ofereceu[\s\S]*ENTREGA já[\s\S]*Não voltes a pedir autorização/);
    const accepted: HumanReplyRequest = {
      ...request,
      messages: [
        { content: "Posso enviar-lhe um resumo rápido e mostrar-lhe numa demonstração de 30 minutos?", direction: "outbound" },
        { content: "Olá, sim pode enviar.", direction: "inbound" },
      ],
    };
    const links = [
      { title: "Demonstração", url: bookingLinkUrl("https://app.exemplo.pt/", "loja", "demonstracao"), durationMinutes: 30 },
      { title: "Sem https", url: "http://app.exemplo.pt/loja/book/x" },
    ];
    const input = buildInboxInput(accepted, { ...ctx, bookingLinks: links });
    expect(input.bookingLinks).toEqual([{ title: "Demonstração", url: "https://app.exemplo.pt/loja/book/demonstracao", durationMinutes: 30 }]);
    const message = buildInboxUserMessage(input);
    expect(message).toContain("Ligações de marcação");
    expect(message).toContain("Demonstração (30 minutos): https://app.exemplo.pt/loja/book/demonstracao");
    expect(buildInboxUserMessage(buildInboxInput(accepted, ctx))).not.toContain("Ligações de marcação");
  });

  it("valida o pedido antes de gastar quota", () => {
    expect(checkHumanRequest({ action: "enviar" })).toBe("Ação inválida");
    expect(checkHumanRequest({ action: "suggest_reply", messages: [] })).toBe("Sem mensagens para responder");
    expect(checkHumanRequest({ action: "modify_reply", currentReply: " " })).toMatch(/resposta para alterar/);
    expect(checkHumanRequest({ action: "modify_reply", currentReply: "ok", modifyAction: "apagar" })).toBe("Alteração inválida");
    expect(checkHumanRequest({ action: "use_template", template: { content: "" } })).toBe("Modelo sem conteúdo");
  });
});

describe("ai-inbox-reply: validação da resposta", () => {
  it("descarta propostas com contactos inventados, vazias ou repetidas", () => {
    const out = validateInboxReply("suggest_reply", {
      reasoning: "r",
      suggestions: [
        { text: "Ligue-nos para o 213 456 789 ou 912 000 111.", tone: "formal", intent: "x" },
        { text: "Escreva para geral@empresa.pt", tone: "formal", intent: "x" },
        { text: "   ", tone: "formal", intent: "x" },
        { text: "Obrigado pelo contacto!", tone: "inventado", intent: "agradecer" },
        { text: "Obrigado pelo contacto!", tone: "friendly", intent: "agradecer" },
      ],
    });
    expect(out).toEqual({ reasoning: "r", suggestions: [{ text: "Obrigado pelo contacto!", tone: "professional", intent: "agradecer" }] });
  });

  it("recusa resposta sem nenhuma proposta utilizável", () => {
    expect(validateInboxReply("suggest_reply", { suggestions: [{ text: "x".repeat(2001) }] })).toBeNull();
    expect(validateInboxReply("suggest_reply", null)).toBeNull();
    expect(validateInboxReply("modify_reply", { modifiedText: "" })).toBeNull();
    expect(validateInboxReply("use_template", { personalizedText: "Olá [nome]", subject: "Contacte x@y.pt" })).toBeNull();
  });

  it("aceita alteração e modelo personalizado com marcadores", () => {
    expect(validateInboxReply("modify_reply", { modifiedText: "Olá [nome], obrigado.", changes: "mais curta" })).toEqual({ modifiedText: "Olá [nome], obrigado.", changes: "mais curta" });
    expect(validateInboxReply("use_template", { personalizedText: "Olá Ana, [data]", missingVariables: ["data"] })).toEqual({ personalizedText: "Olá Ana, [data]", filledVariables: [], missingVariables: ["data"] });
  });

  it("cada ação tem versão própria e o mesmo id da funcionalidade", () => {
    expect(INBOX_REPLY_PROMPTS.suggest_reply.version).toBe(`suggest@${INBOX_REPLY_VERSION}`);
    expect(INBOX_REPLY_PROMPTS.modify_reply.tool.name).toBe("modify_reply");
    expect(INBOX_REPLY_PROMPTS.use_template.tool.name).toBe("personalize_template");
    for (const s of Object.values(INBOX_REPLY_PROMPTS)) {
      expect(s.id).toBe("ai-inbox-reply");
      expect(s.tier).toBe("light");
    }
  });
});

describe("ai-inbox-reply: pela porta LLM", () => {
  it("devolve sugestões para revisão, sem dados pessoais enviados ao modelo, e confirma a quota", async () => {
    const db = fakeDb();
    const f = fakeFetch([toolReply(goodSuggestions)]);
    const out = await runHumanInboxReply(request, ctx, RUN, deps(db, f));

    expect(out.status).toBe(200);
    expect(out.body.reviewRequired).toBe(true);
    expect(out.body.result).toEqual(goodSuggestions);
    expect(out.body.knowledgeUsed).toBe(true);
    expect(out.body.promptVersion).toBe(`suggest@${INBOX_REPLY_VERSION}`);

    expect(f.requests).toHaveLength(1);
    const sent = f.requests[0].body.messages.map((m) => m.content).join("\n");
    expect(sent).not.toContain("ana.silva@example.pt");
    expect(sent).not.toContain("912 345 678");
    expect(sent).not.toContain("Silva");
    expect(sent).toContain("[email]");
    expect(sent).toContain("[telefone]");
    expect(f.requests[0].body.model).toBe("google/gemini-3-flash-preview");
    expect(f.requests[0].body.tool_choice.function.name).toBe("suggest_replies");

    expect(db.quota).toEqual(["ai_quota_reserve", "ai_quota_commit"]);
    expect(db.rpcCalls.find((c) => c.fn === "ai_quota_reserve")?.args).toMatchObject({ p_tier: "light", p_edge_function: "ai-inbox-reply", p_user_id: "u-1" });
    expect(db.logs[0]).toMatchObject({ feature: "ai-inbox-reply", prompt_version: `suggest@${INBOX_REPLY_VERSION}`, was_error: false });
  });

  it("resposta inválida termina o fluxo: sem alternativo, quota devolvida, custo registado", async () => {
    const db = fakeDb();
    const f = fakeFetch([toolReply({ reasoning: "r", suggestions: [{ text: "Ligue 912 000 111", tone: "formal", intent: "x" }] })]);
    const out = await runHumanInboxReply(request, ctx, RUN, deps(db, f));
    expect(out.body.error).toBe("invalid_ai_output");
    expect(out.body.result).toBeUndefined();
    expect(f.requests).toHaveLength(1);
    expect(db.quota).toEqual(["ai_quota_reserve", "ai_quota_release"]);
    expect(db.cost).toHaveLength(1);
  });

  it("recusa do modelo termina o fluxo sem repetir nem passar ao alternativo", async () => {
    const db = fakeDb();
    const f = fakeFetch([{ status: 200, body: { choices: [{ finish_reason: "content_filter", message: {} }], usage: { prompt_tokens: 500, completion_tokens: 0 } } }]);
    const out = await runHumanInboxReply(request, ctx, RUN, deps(db, f));
    expect(out.body.error).toBe("ai_refused");
    expect(String(out.body.message)).toMatch(/não conta para a quota/);
    expect(f.requests).toHaveLength(1);
    expect(db.quota).toEqual(["ai_quota_reserve", "ai_quota_release"]);
    expect(db.logs[0]).toMatchObject({ error_type: "refusal" });
  });

  it("falha técnica passa ao modelo alternativo", async () => {
    const db = fakeDb();
    const f = fakeFetch([{ status: 503, body: {} }, toolReply(goodSuggestions)]);
    const out = await runHumanInboxReply(request, ctx, RUN, deps(db, f));
    expect(out.body.result).toEqual(goodSuggestions);
    expect(out.body.model).toBe("google/gemini-2.5-flash");
    expect(f.requests.map((r) => r.body.model)).toEqual(["google/gemini-3-flash-preview", "google/gemini-2.5-flash"]);
  });

  it("402 (créditos) não passa ao alternativo", async () => {
    const db = fakeDb();
    const f = fakeFetch([{ status: 402, body: {} }]);
    const out = await runHumanInboxReply(request, ctx, RUN, deps(db, f));
    expect(out).toMatchObject({ status: 402, body: { error: "credits" } });
    expect(f.requests).toHaveLength(1);
  });

  it("quota recusada (incl. escalão fora do plano) não chama o modelo", async () => {
    for (const reason of ["quota_exhausted", "tier_not_in_plan"]) {
      const db = fakeDb({ deny: reason });
      const f = fakeFetch([]);
      const out = await runHumanInboxReply(request, ctx, RUN, deps(db, f));
      expect(out.body).toMatchObject({ error: "quota_exceeded", reason });
      expect(f.requests).toHaveLength(0);
    }
    const db = fakeDb({ deny: "token_budget" });
    const out = await runHumanInboxReply(request, ctx, RUN, deps(db, fakeFetch([])));
    expect(out.body.error).toBe("budget");
  });

  it("pedido inválido não reserva quota", async () => {
    const db = fakeDb();
    const f = fakeFetch([]);
    const out = await runHumanInboxReply({ action: "suggest_reply", messages: [] }, ctx, RUN, deps(db, f));
    expect(out.status).toBe(400);
    expect(db.rpcCalls).toHaveLength(0);
  });
});

describe("ai-inbox-reply: nunca envia", () => {
  it("o caminho da sugestão não chama funções de envio nem o motor de fluxos", () => {
    for (const file of ["suggestion.ts", "prompt.ts"]) {
      const src = readFileSync(`supabase/functions/ai-inbox-reply/${file}`, "utf8");
      expect(src).not.toMatch(/functions\/v1|whatsapp-pro-send|meta-messages-send|flow-engine|\.insert\(|\.update\(/);
    }
  });

  it("o caminho da pessoa termina antes do motor de fluxos; a quota antiga e a chamada direta já não existem", () => {
    const src = readFileSync("supabase/functions/ai-inbox-reply/index.ts", "utf8");
    const human = src.indexOf("if (!isServerCall) {");
    expect(human).toBeGreaterThan(0);
    expect(src.indexOf("runHumanInboxReply(", human)).toBeGreaterThan(human);
    expect(src.indexOf("is_workspace_member", human)).toBeLessThan(src.indexOf("runHumanInboxReply(", human));
    // Desde o passo do Auto-Pilot (rascunho) o caminho de servidor também usa a porta LLM.
    expect(src).not.toMatch(/aiGate\(|ai\.gateway\.lovable\.dev/);
    expect(src.indexOf("functions/v1/flow-engine")).toBeGreaterThan(src.indexOf("runHumanInboxReply(", human));
  });
});
