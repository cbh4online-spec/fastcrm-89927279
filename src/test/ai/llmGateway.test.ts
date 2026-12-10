import { describe, expect, it } from "vitest";
import {
  AIQuotaDeniedError,
  LLMProviderError,
  LLMRefusalError,
  LLMValidationError,
  isRetryableStatus,
  parseProviderResponse,
  logLLMUsage,
  modelsFor,
  redactStrings,
  resolveModel,
  runLLMTask,
  type LLMDeps,
  type LLMTaskSpec,
} from "../../../supabase/functions/_shared/llm-gateway";
import { BGI_INSIGHTS_PROMPT } from "../../../supabase/functions/bgi-insights/prompt";
import { insightsSchema, sanitizeInsights } from "@/lib/bgi/insightsSchema";

// Testes da porta única para LLMs sem rede nem base: fetch e cliente Supabase falsos.

type Call = { fn: string; args: Record<string, unknown> };

function fakeDb(opts: { deny?: string; logError?: { message: string; code?: string }; failIncrement?: boolean } = {}) {
  const rpcCalls: Call[] = [];
  const logs: Record<string, unknown>[] = [];
  let logAttempts = 0;
  const db = {
    rpc(fn: string, args: Record<string, unknown>) {
      rpcCalls.push({ fn, args });
      if (fn === "ai_quota_reserve") {
        return Promise.resolve(opts.deny
          ? { data: { allowed: false, reason: opts.deny }, error: null }
          : { data: { allowed: true, reservation_id: "res-1", is_overage: false }, error: null });
      }
      if (fn === "increment_ai_usage" && opts.failIncrement) return Promise.resolve({ data: null, error: { message: "timeout" } });
      return Promise.resolve({ data: { ok: true }, error: null });
    },
    from(_t: string) {
      return {
        insert(row: Record<string, unknown>) {
          logAttempts++;
          if (opts.logError && "prompt_version" in row) return Promise.resolve({ error: opts.logError });
          logs.push(row);
          return Promise.resolve({ error: null });
        },
      };
    },
  };
  return {
    db, rpcCalls, logs,
    get logAttempts() { return logAttempts; },
    /** Só as chamadas à quota do plano (reserve/commit/release). */
    get quota() { return rpcCalls.filter((c) => c.fn.startsWith("ai_quota_")); },
    /** Custo registado ao fornecedor (increment_ai_usage), separado da quota. */
    get cost() { return rpcCalls.filter((c) => c.fn === "increment_ai_usage").map((c) => c.args); },
  };
}

type Reply = { status: number; body: unknown } | Error | "hang";

function fakeFetch(replies: Reply[]) {
  const requests: { url: string; headers: Record<string, string>; body: { messages: { content: string }[] } & Record<string, unknown> }[] = [];
  const fn = async (url: string, init: { headers: Record<string, string>; body: string; signal?: AbortSignal }) => {
    requests.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    const r = replies.shift();
    if (!r) throw new Error("sem resposta preparada");
    if (r instanceof Error) throw r;
    if (r === "hang") return new Promise<never>(() => {});
    return {
      ok: r.status >= 200 && r.status < 300,
      status: r.status,
      json: async () => r.body,
      text: async () => JSON.stringify(r.body),
    };
  };
  return { fn, requests };
}

const openaiToolReply = (args: unknown, usage = { prompt_tokens: 1000, completion_tokens: 200 }) => ({
  status: 200,
  body: { choices: [{ message: { tool_calls: [{ function: { name: "t", arguments: JSON.stringify(args) } }] } }], usage },
});

const spec: LLMTaskSpec<{ note: string; total: number }> = {
  id: "demo-task",
  version: "v7",
  system: "sistema",
  buildUserMessage: (i) => JSON.stringify(i),
  tool: { name: "t", description: "d", parameters: { type: "object" } },
  models: ["google/gemini-3-flash-preview", "google/gemini-2.5-flash"],
  tier: "light",
  maxTokens: 500,
  temperature: 0.1,
};

const validate = (raw: unknown) => (raw && typeof raw === "object" && "ok" in raw ? (raw as { ok: boolean }) : null);
const ctx = { workspaceId: "ws-1", userId: "u-1" };

function deps(db: ReturnType<typeof fakeDb>["db"], fetch: ReturnType<typeof fakeFetch>["fn"], env: Record<string, string> = {}): LLMDeps {
  let t = 0;
  return { db, fetch: fetch as LLMDeps["fetch"], env: (k) => ({ LOVABLE_API_KEY: "k", ...env })[k], now: () => (t += 100) };
}

describe("runLLMTask", () => {
  it("reserva, chama o modelo, valida, confirma a quota e regista custo, latência e versão do prompt", async () => {
    const f = fakeDb();
    const http = fakeFetch([openaiToolReply({ ok: true })]);
    const r = await runLLMTask(spec, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn));

    expect(r.output).toEqual({ ok: true });
    expect(r.model).toBe("google/gemini-3-flash-preview");
    expect(r.promptVersion).toBe("v7");
    expect(r.costUsd).toBeCloseTo((1000 * 0.15 + 200 * 0.6) / 1_000_000, 10);
    expect(f.quota.map((c) => c.fn)).toEqual(["ai_quota_reserve", "ai_quota_commit"]);
    expect(f.quota[0].args).toMatchObject({ p_workspace_id: "ws-1", p_tier: "light", p_edge_function: "demo-task" });
    expect(f.quota[1].args).toMatchObject({ p_reservation_id: "res-1", p_tokens_input: 1000, p_tokens_output: 200 });
    expect(f.logs).toHaveLength(1);
    expect(f.logs[0]).toMatchObject({ feature: "demo-task", prompt_id: "demo-task", prompt_version: "v7", provider: "lovable", was_error: false, tokens_total: 1200 });
    expect(f.cost).toEqual([{ p_workspace_id: "ws-1", p_tokens: 1200, p_cost: r.costUsd }]);
    expect(http.requests[0].url).toContain("ai.gateway.lovable.dev");
    expect(http.requests[0].body).toMatchObject({ model: "google/gemini-3-flash-preview", max_tokens: 500, temperature: 0.1 });
  });

  it("passa ao modelo alternativo quando o principal está indisponível (503) e regista as duas tentativas", async () => {
    const f = fakeDb();
    const http = fakeFetch([{ status: 503, body: {} }, openaiToolReply({ ok: true })]);
    const r = await runLLMTask(spec, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn));
    expect(r.model).toBe("google/gemini-2.5-flash");
    expect(f.logs.map((l) => [l.model, l.was_error, l.error_type])).toEqual([
      ["google/gemini-3-flash-preview", true, "http_503"],
      ["google/gemini-2.5-flash", false, null],
    ]);
    expect(f.quota.filter((c) => c.fn === "ai_quota_commit")).toHaveLength(1);
  });

  it("resposta inválida: devolve a quota, não tenta outro modelo e lança LLMValidationError", async () => {
    const f = fakeDb();
    const http = fakeFetch([openaiToolReply({ nada: 1 })]);
    await expect(runLLMTask(spec, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn))).rejects.toBeInstanceOf(LLMValidationError);
    expect(http.requests).toHaveLength(1);
    expect(f.quota.map((c) => c.fn)).toEqual(["ai_quota_reserve", "ai_quota_release"]);
    expect(f.logs[0]).toMatchObject({ was_error: true, error_type: "invalid_output", tokens_input: 1000 });
  });

  it("quota recusada: o modelo nunca é chamado", async () => {
    const f = fakeDb({ deny: "quota_exhausted" });
    const http = fakeFetch([]);
    const err = await runLLMTask(spec, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn)).catch((e) => e);
    expect(err).toBeInstanceOf(AIQuotaDeniedError);
    expect(err.denied.reason).toBe("quota_exhausted");
    expect(f.cost).toHaveLength(0);
    expect(http.requests).toHaveLength(0);
    expect(f.logs).toHaveLength(0);
  });

  it("erro 400 não é repetido noutro modelo e a quota é devolvida", async () => {
    const f = fakeDb();
    const http = fakeFetch([{ status: 400, body: { error: "bad" } }]);
    const err = await runLLMTask(spec, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn)).catch((e) => e);
    expect(err).toBeInstanceOf(LLMProviderError);
    expect(err.status).toBe(400);
    expect(http.requests).toHaveLength(1);
    expect(f.quota.map((c) => c.fn)).toEqual(["ai_quota_reserve", "ai_quota_release"]);
  });

  it("todos os modelos indisponíveis: lança o último erro e devolve a quota", async () => {
    const f = fakeDb();
    const http = fakeFetch([{ status: 429, body: {} }, new Error("ECONNRESET")]);
    const err = await runLLMTask(spec, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn)).catch((e) => e);
    expect(err).toBeInstanceOf(LLMProviderError);
    expect(f.logs.map((l) => l.error_type)).toEqual(["rate_limit", "unavailable"]);
    expect(f.quota.at(-1)?.fn).toBe("ai_quota_release");
  });

  it("tira dados pessoais dos textos antes de enviar, sem mexer nos números", async () => {
    const f = fakeDb();
    const http = fakeFetch([openaiToolReply({ ok: true })]);
    const r = await runLLMTask(spec, { note: "Ana ana@exemplo.pt 912 345 678 NIF 245123456", total: 123456789 }, validate, ctx, deps(f.db, http.fn));
    const sent = http.requests[0].body.messages[1].content as string;
    expect(sent).not.toContain("ana@exemplo.pt");
    expect(sent).not.toContain("912 345 678");
    expect(sent).not.toContain("245123456");
    expect(sent).toContain("123456789"); // número, não texto
    expect(r.redactions).toBe(3);
  });

  it("anthropic:<modelo> vai direto à API da Anthropic com o formato de ferramentas dela", async () => {
    const f = fakeDb();
    const http = fakeFetch([{ status: 200, body: { content: [{ type: "tool_use", name: "t", input: { ok: true } }], usage: { input_tokens: 10, output_tokens: 5 } } }]);
    const r = await runLLMTask({ ...spec, models: ["anthropic:claude-haiku-4-5"] }, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn, { ANTHROPIC_API_KEY: "a" }));
    expect(r.output).toEqual({ ok: true });
    expect(http.requests[0].url).toBe("https://api.anthropic.com/v1/messages");
    expect(http.requests[0].headers["x-api-key"]).toBe("a");
    expect(http.requests[0].body).toMatchObject({ model: "claude-haiku-4-5", system: "sistema", tool_choice: { type: "tool", name: "t" } });
    expect(r.costUsd).toBeNull(); // preço desconhecido não é inventado
    expect(f.logs[0]).toMatchObject({ provider: "anthropic", model: "anthropic:claude-haiku-4-5" });
  });

  it("fornecedor sem chave conta como indisponível e passa ao seguinte", async () => {
    const f = fakeDb();
    const http = fakeFetch([openaiToolReply({ ok: true })]);
    const r = await runLLMTask({ ...spec, models: ["openai:gpt-5-mini", "google/gemini-2.5-flash"] }, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn));
    expect(r.model).toBe("google/gemini-2.5-flash");
    expect(http.requests).toHaveLength(1);
  });
});

const openaiRefusal = (kind: "refusal" | "content_filter") => ({
  status: 200,
  body: kind === "refusal"
    ? { choices: [{ finish_reason: "stop", message: { content: null, refusal: "Não posso ajudar com isso." } }], usage: { prompt_tokens: 300, completion_tokens: 12 } }
    : { choices: [{ finish_reason: "content_filter", message: { content: "" } }], usage: { prompt_tokens: 300, completion_tokens: 0 } },
});

describe("recusas e alternativo", () => {
  it("recusa do modelo principal: termina, não chama o alternativo, regista recusa e devolve a quota", async () => {
    const f = fakeDb();
    const http = fakeFetch([openaiRefusal("refusal"), openaiToolReply({ ok: true })]);
    const validated: unknown[] = [];
    const err = await runLLMTask(spec, { note: "x", total: 1 }, (raw) => { validated.push(raw); return validate(raw); }, ctx, deps(f.db, http.fn)).catch((e) => e);
    expect(err).toBeInstanceOf(LLMRefusalError);
    expect(err.model).toBe("google/gemini-3-flash-preview");
    expect(err.signal).toBe("message.refusal");
    expect(http.requests).toHaveLength(1); // nem repetição nem alternativo
    expect(validated).toHaveLength(0); // conteúdo da recusa nunca chega à validação
    expect(f.quota.map((c) => c.fn)).toEqual(["ai_quota_reserve", "ai_quota_release"]); // uma só reserva, devolvida
    expect(f.logs).toHaveLength(1);
    expect(f.logs[0]).toMatchObject({ was_error: true, error_type: "refusal", tokens_input: 300, tokens_output: 12 });
    expect(JSON.stringify(f.logs[0])).not.toContain("Não posso ajudar"); // texto da recusa não é gravado
    // Quota do plano devolvida, mas o custo junto do fornecedor fica registado.
    expect(f.cost).toHaveLength(1);
    expect(f.cost[0]).toMatchObject({ p_workspace_id: "ws-1", p_tokens: 312 });
    expect(f.cost[0].p_cost as number).toBeCloseTo((300 * 0.15 + 12 * 0.6) / 1_000_000, 12);
    expect(f.logs[0].cost_usd).toBeCloseTo((300 * 0.15 + 12 * 0.6) / 1_000_000, 12);
  });

  it("finish_reason content_filter também é recusa", async () => {
    const f = fakeDb();
    const http = fakeFetch([openaiRefusal("content_filter")]);
    const err = await runLLMTask(spec, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn)).catch((e) => e);
    expect(err).toBeInstanceOf(LLMRefusalError);
    expect(err.signal).toBe("finish_reason:content_filter");
    expect(http.requests).toHaveLength(1);
  });

  it("falha técnica (timeout) no principal: passa ao alternativo com a mesma reserva", async () => {
    const f = fakeDb();
    const http = fakeFetch(["hang", openaiToolReply({ ok: true })]);
    const r = await runLLMTask({ ...spec, timeoutMs: 20 }, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn));
    expect(r.model).toBe("google/gemini-2.5-flash");
    expect(f.logs.map((l) => l.error_type)).toEqual(["timeout", null]);
    expect(f.quota.map((c) => c.fn)).toEqual(["ai_quota_reserve", "ai_quota_commit"]);
  });

  it("falha técnica no principal e recusa do alternativo: termina com recusa e devolve a quota", async () => {
    const f = fakeDb();
    const http = fakeFetch([{ status: 502, body: {} }, openaiRefusal("refusal")]);
    const err = await runLLMTask({ ...spec, models: [...spec.models, "google/gemini-2.5-pro"] }, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn)).catch((e) => e);
    expect(err).toBeInstanceOf(LLMRefusalError);
    expect(err.model).toBe("google/gemini-2.5-flash");
    expect(http.requests).toHaveLength(2); // o terceiro modelo nunca é chamado
    expect(f.logs.map((l) => l.error_type)).toEqual(["http_502", "refusal"]);
    expect(f.cost).toHaveLength(1); // a falha técnica sem tokens não gera custo; a recusa sim
    expect(f.quota.map((c) => c.fn)).toEqual(["ai_quota_reserve", "ai_quota_release"]);
  });

  it("402 (créditos) não passa ao alternativo", async () => {
    const f = fakeDb();
    const http = fakeFetch([{ status: 402, body: {} }, openaiToolReply({ ok: true })]);
    const err = await runLLMTask(spec, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn)).catch((e) => e);
    expect(err).toBeInstanceOf(LLMProviderError);
    expect(err.status).toBe(402);
    expect(http.requests).toHaveLength(1);
    expect(f.quota.at(-1)?.fn).toBe("ai_quota_release");
  });

  it("isRetryableStatus: só timeout/rede, 408, 425, 429 e 5xx", () => {
    expect([null, 408, 425, 429, 500, 502, 503, 504].every(isRetryableStatus)).toBe(true);
    expect([400, 401, 402, 403, 404, 413, 422].some(isRetryableStatus)).toBe(false);
  });

  it("parseProviderResponse reconhece a recusa da Anthropic e não confunde texto sem ferramenta com recusa", () => {
    expect(parseProviderResponse("anthropic", "t", { stop_reason: "refusal", content: [], usage: { input_tokens: 5, output_tokens: 1 } }))
      .toEqual({ kind: "refusal", signal: "stop_reason:refusal", tokensInput: 5, tokensOutput: 1 });
    expect(parseProviderResponse("lovable", "t", { choices: [{ finish_reason: "stop", message: { content: "olá" } }] }))
      .toMatchObject({ kind: "answer", toolInput: null });
  });

  it("recusa do Anthropic direto também termina o fluxo", async () => {
    const f = fakeDb();
    const http = fakeFetch([{ status: 200, body: { stop_reason: "refusal", content: [], usage: { input_tokens: 9, output_tokens: 0 } } }]);
    const err = await runLLMTask({ ...spec, models: ["anthropic:claude-haiku-4-5", "google/gemini-2.5-flash"] }, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn, { ANTHROPIC_API_KEY: "a" })).catch((e) => e);
    expect(err).toBeInstanceOf(LLMRefusalError);
    expect(http.requests).toHaveLength(1);
  });
});

describe("falha ao somar o custo ao orçamento mensal", () => {
  it("entrega a análise, confirma a quota e sinaliza cost_counted=false (sem repetir a soma)", async () => {
    const f = fakeDb({ failIncrement: true });
    const http = fakeFetch([openaiToolReply({ ok: true })]);
    const r = await runLLMTask(spec, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn));
    expect(r.output).toEqual({ ok: true });
    expect(r.costCounted).toBe(false);
    expect(f.quota.map((c) => c.fn)).toEqual(["ai_quota_reserve", "ai_quota_commit"]);
    expect(f.cost).toHaveLength(1); // não é repetida: a soma não é idempotente
    expect(f.logs[0]).toMatchObject({ cost_counted: false, was_error: false, tokens_total: 1200 });
  });

  it("caso normal: costCounted=true e cost_counted=true no registo", async () => {
    const f = fakeDb();
    const http = fakeFetch([openaiToolReply({ ok: true })]);
    const r = await runLLMTask(spec, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn));
    expect(r.costCounted).toBe(true);
    expect(f.logs[0]).toMatchObject({ cost_counted: true });
  });

  it("falha técnica sem tokens não conta como custo por somar", async () => {
    const f = fakeDb({ failIncrement: true });
    const http = fakeFetch([{ status: 503, body: {} }, openaiToolReply({ ok: true }, { prompt_tokens: 0, completion_tokens: 0 })]);
    const r = await runLLMTask(spec, { note: "x", total: 1 }, validate, ctx, deps(f.db, http.fn));
    expect(r.costCounted).toBe(true);
    expect(f.cost).toHaveLength(0);
  });
});

describe("peças da porta", () => {
  it("resolveModel separa fornecedor direto do gateway do Lovable", () => {
    expect(resolveModel("google/gemini-2.5-flash")).toEqual({ provider: "lovable", model: "google/gemini-2.5-flash" });
    expect(resolveModel("openai/gpt-5-mini")).toEqual({ provider: "lovable", model: "openai/gpt-5-mini" });
    expect(resolveModel("openai:gpt-5-mini")).toEqual({ provider: "openai", model: "gpt-5-mini" });
    expect(resolveModel("anthropic:claude-haiku-4-5")).toEqual({ provider: "anthropic", model: "claude-haiku-4-5" });
  });

  it("LLM_MODEL_<TAREFA> passa à frente da lista sem duplicar", () => {
    const env = (k: string) => (k === "LLM_MODEL_DEMO_TASK" ? "google/gemini-2.5-flash" : undefined);
    expect(modelsFor(spec, env)).toEqual(["google/gemini-2.5-flash", "google/gemini-3-flash-preview"]);
    expect(modelsFor(spec, () => undefined)).toEqual(spec.models);
  });

  it("redactStrings trata IBAN e telefone internacional e percorre listas", () => {
    const { value, hits } = redactStrings({ a: ["PT50 0002 0123 1234 5678 9015 4", "+351 912 345 678"], n: 5 });
    expect(value).toEqual({ a: ["[iban]", "[telefone]"], n: 5 });
    expect(hits).toBe(2);
  });

  it("logLLMUsage grava sem prompt_id/prompt_version enquanto a migração 0243 não estiver aplicada", async () => {
    const f = fakeDb({ logError: { message: "Could not find the 'prompt_id' column", code: "PGRST204" } });
    await logLLMUsage(f.db, {
      workspace_id: "ws", user_id: null, feature: "x", prompt_id: "x", prompt_version: "1", model: "m", provider: "lovable",
      tokens_input: 1, tokens_output: 1, cost_usd: null, latency_ms: 5, was_error: false, error_type: null,
    });
    expect(f.logAttempts).toBe(2);
    expect(f.logs).toHaveLength(1);
    expect(f.logs[0]).not.toHaveProperty("prompt_version");
    expect(f.logs[0]).not.toHaveProperty("cost_counted");
    expect(f.logs[0]).toMatchObject({ cost_usd: 0, tokens_total: 2 });
  });
});

describe("prompt bgi-insights", () => {
  it("tem versão, o mesmo modelo de antes em primeiro e a ferramenta pede os campos do insightsSchema", () => {
    expect(BGI_INSIGHTS_PROMPT.version).toMatch(/^\d{4}-\d{2}-\d{2}\.\d+$/);
    expect(BGI_INSIGHTS_PROMPT.models[0]).toBe("google/gemini-3-flash-preview");
    const required = (BGI_INSIGHTS_PROMPT.tool.parameters as { required: string[] }).required;
    expect([...required].sort()).toEqual(Object.keys(insightsSchema.shape).sort());
  });

  it("de ponta a ponta com validação real: tira itens com indicadores não fornecidos", async () => {
    const f = fakeDb();
    const http = fakeFetch([openaiToolReply({
      summary: "Faturação subiu.",
      highlights: [{ text: "Subiu", indicator_id: "revenue_invoiced" }, { text: "Inventado", indicator_id: "xpto" }],
      alerts: [], objectives_at_risk: [], actions: [],
    })]);
    const input = { period: "month", start: "2026-12-01", end: "2026-12-31", indicators: [{ id: "revenue_invoiced", name: "Faturação", unit: "eur", current: 1000, previous: 800, yoy: null }], objectives: [] };
    const r = await runLLMTask(BGI_INSIGHTS_PROMPT, input, (raw) => sanitizeInsights(raw, new Set(["revenue_invoiced"])), ctx, deps(f.db, http.fn));
    expect(r.output?.highlights).toEqual([{ text: "Subiu", indicator_id: "revenue_invoiced" }]);
    expect(f.quota[0].args).toMatchObject({ p_tier: "medium", p_edge_function: "bgi-insights" });
    expect(f.logs[0]).toMatchObject({ prompt_id: "bgi-insights", prompt_version: BGI_INSIGHTS_PROMPT.version });
  });
});

describe("migração 0243", () => {
  it("acrescenta prompt_id/prompt_version a ai_usage_logs e pode correr duas vezes", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const { readFileSync } = await import("fs");
    const { resolve } = await import("path");
    const sql = readFileSync(resolve(__dirname, "../../../drizzle/migrations/0243_ai_usage_logs_prompt_version.sql"), "utf8");
    const db = new PGlite();
    await db.exec(`CREATE TABLE public.ai_usage_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, feature text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());`);
    await db.exec(sql);
    await db.exec(sql);
    await db.query(`INSERT INTO public.ai_usage_logs(feature, prompt_id, prompt_version) VALUES ('bgi-insights','bgi-insights','2026-12-10.1')`);
    const r = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM public.ai_usage_logs WHERE prompt_version = '2026-12-10.1'`);
    expect(r.rows[0].n).toBe(1);
    await db.close();
  }, 30_000);
});
