// Porta única para LLMs.
//
// Uma função de IA descreve a tarefa (prompt versionado + ferramenta + validação) e chama
// `runLLMTask`. A porta trata do resto, sempre pela mesma ordem:
//   1. privacidade: tira emails, telefones, NIF e IBAN dos textos enviados ao modelo;
//   2. quota: reserva atómica (withAIQuota, migração 0242); sem reserva não há chamada;
//   3. modelo: escolhe o fornecedor pelo prefixo do modelo e tenta os alternativos se o
//      principal estiver indisponível (429/5xx/rede);
//   4. validação: a resposta tem de passar no `validate` da tarefa; se não passar a
//      reserva é devolvida e a função recebe um erro explícito;
//   5. registo: tokens, custo estimado, latência, modelo e versão do prompt em ai_usage_logs.
//
// Sem dependências de Deno nem npm: corre nas edge functions e nos testes vitest.

import { type AIQuotaTier, type RpcClient, withAIQuota, AIQuotaDeniedError } from "./ai-quota.ts";

export { AIQuotaDeniedError };

// ── Tarefa (prompt versionado) ───────────────────────────────────────────────

export interface LLMTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>; // JSON Schema
}

export interface LLMTaskSpec<I> {
  /** Identificador estável da tarefa, igual ao nome da edge function. */
  id: string;
  /** Versão do prompt. Mudar sempre que o texto ou a ferramenta mudam. */
  version: string;
  system: string;
  buildUserMessage(input: I): string;
  tool: LLMTool;
  /** Modelo por omissão e alternativos, por ordem. Formato "fornecedor/modelo". */
  models: string[];
  tier: AIQuotaTier;
  maxTokens: number;
  temperature: number;
}

// ── Fornecedores ─────────────────────────────────────────────────────────────

export type ProviderId = "lovable" | "openai" | "anthropic";

export interface ProviderRequest {
  model: string; // id do modelo no fornecedor (sem prefixo)
  system: string;
  user: string;
  tool: LLMTool;
  maxTokens: number;
  temperature: number;
}

export interface ProviderResponse {
  toolInput: unknown;
  tokensInput: number;
  tokensOutput: number;
}

export class LLMProviderError extends Error {
  constructor(message: string, public readonly status: number | null, public readonly retryable: boolean) {
    super(message);
    this.name = "LLMProviderError";
  }
}

export class LLMValidationError extends Error {
  constructor(public readonly model: string) {
    super("Resposta do modelo não passou na validação");
    this.name = "LLMValidationError";
  }
}

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
  text(): Promise<string>;
}>;

/**
 * "openai/gpt-5-mini" e "google/gemini-3-flash-preview" passam pelo gateway do Lovable
 * (é o que existe hoje). "anthropic:claude-..." e "openai:gpt-..." vão direto ao fornecedor
 * quando a respetiva chave existe.
 */
export function resolveModel(model: string): { provider: ProviderId; model: string } {
  const direct = model.match(/^(anthropic|openai):(.+)$/);
  if (direct) return { provider: direct[1] as ProviderId, model: direct[2] };
  return { provider: "lovable", model };
}

const ENDPOINTS: Record<ProviderId, string> = {
  lovable: "https://ai.gateway.lovable.dev/v1/chat/completions",
  openai: "https://api.openai.com/v1/chat/completions",
  anthropic: "https://api.anthropic.com/v1/messages",
};

const KEY_ENV: Record<ProviderId, string> = {
  lovable: "LOVABLE_API_KEY",
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
};

async function callProvider(
  provider: ProviderId,
  req: ProviderRequest,
  deps: { fetch: FetchLike; env: (k: string) => string | undefined },
): Promise<ProviderResponse> {
  const key = deps.env(KEY_ENV[provider]);
  if (!key) throw new LLMProviderError(`${KEY_ENV[provider]} não configurada`, null, true);

  let headers: Record<string, string>;
  let body: Record<string, unknown>;
  if (provider === "anthropic") {
    headers = { "x-api-key": key, "anthropic-version": "2023-06-01", "Content-Type": "application/json" };
    body = {
      model: req.model,
      max_tokens: req.maxTokens,
      temperature: req.temperature,
      system: req.system,
      messages: [{ role: "user", content: req.user }],
      tools: [{ name: req.tool.name, description: req.tool.description, input_schema: req.tool.parameters }],
      tool_choice: { type: "tool", name: req.tool.name },
    };
  } else {
    headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
    body = {
      model: req.model,
      max_tokens: req.maxTokens,
      temperature: req.temperature,
      messages: [{ role: "system", content: req.system }, { role: "user", content: req.user }],
      tools: [{ type: "function", function: req.tool }],
      tool_choice: { type: "function", function: { name: req.tool.name } },
    };
  }

  let res: Awaited<ReturnType<FetchLike>>;
  try {
    res = await deps.fetch(ENDPOINTS[provider], { method: "POST", headers, body: JSON.stringify(body) });
  } catch (e) {
    throw new LLMProviderError(`rede: ${e instanceof Error ? e.message : String(e)}`, null, true);
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 200);
    // 402 (créditos) e outros 4xx não se resolvem a tentar outro modelo do mesmo fornecedor,
    // mas podem resolver-se noutro fornecedor; 429 e 5xx são temporários.
    throw new LLMProviderError(`${provider} ${res.status} ${detail}`, res.status, res.status === 429 || res.status >= 500 || res.status === 402);
  }
  const data = (await res.json()) as Record<string, any>;

  if (provider === "anthropic") {
    const block = (data.content ?? []).find((b: any) => b?.type === "tool_use" && b?.name === req.tool.name);
    return { toolInput: block?.input ?? null, tokensInput: data.usage?.input_tokens ?? 0, tokensOutput: data.usage?.output_tokens ?? 0 };
  }
  const raw = data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  let toolInput: unknown = null;
  try { toolInput = typeof raw === "string" ? JSON.parse(raw) : raw ?? null; } catch { toolInput = null; }
  return { toolInput, tokensInput: data.usage?.prompt_tokens ?? 0, tokensOutput: data.usage?.completion_tokens ?? 0 };
}

// ── Custo (USD por 1M tokens; estimativa) ────────────────────────────────────

const MODEL_COSTS: Record<string, { input: number; output: number }> = {
  "google/gemini-3-flash-preview": { input: 0.15, output: 0.6 },
  "google/gemini-2.5-flash": { input: 0.15, output: 0.6 },
  "google/gemini-2.5-flash-lite": { input: 0.075, output: 0.3 },
  "google/gemini-2.5-pro": { input: 1.25, output: 5.0 },
  "openai/gpt-5-mini": { input: 0.4, output: 1.6 },
  "openai/gpt-5-nano": { input: 0.1, output: 0.4 },
};

/** Devolve null quando o preço do modelo não é conhecido (não inventa um valor). */
export function estimateCostUSD(model: string, tokensIn: number, tokensOut: number): number | null {
  const c = MODEL_COSTS[model];
  if (!c) return null;
  return (tokensIn / 1_000_000) * c.input + (tokensOut / 1_000_000) * c.output;
}

// ── Privacidade ──────────────────────────────────────────────────────────────

const PII_PATTERNS: Array<[RegExp, string]> = [
  [/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]"],
  [/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){4,7}(?:\s?[A-Z0-9]{1,4})?\b/g, "[iban]"],
  [/(?:\+|00)\d{1,3}[\s.-]?\d{2,4}(?:[\s.-]?\d{2,4}){2,4}/g, "[telefone]"],
  [/\b9[1236]\d[\s.-]?\d{3}[\s.-]?\d{3}\b/g, "[telefone]"],
  [/\b[1235689]\d{8}\b/g, "[nif]"],
];

/** Tira dados pessoais de um texto. */
export function redactText(s: string): { text: string; hits: number } {
  let hits = 0;
  let out = s;
  for (const [re, label] of PII_PATTERNS) {
    out = out.replace(re, () => { hits++; return label; });
  }
  return { text: out, hits };
}

/**
 * Tira dados pessoais só dos textos de um objeto; os números ficam como estão
 * (um total de faturação de 9 dígitos não é um NIF).
 */
export function redactStrings<T>(value: T): { value: T; hits: number } {
  let hits = 0;
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") { const r = redactText(v); hits += r.hits; return r.text; }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return { value: walk(value) as T, hits };
}

// ── Registo ──────────────────────────────────────────────────────────────────

export interface LLMUsageRecord {
  workspace_id: string;
  user_id: string | null;
  feature: string;
  prompt_id: string;
  prompt_version: string;
  model: string;
  provider: ProviderId;
  tokens_input: number;
  tokens_output: number;
  cost_usd: number | null;
  latency_ms: number;
  was_error: boolean;
  error_type: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
}

export interface InsertClient {
  from(table: string): { insert(row: Record<string, unknown>): PromiseLike<{ error: { message: string; code?: string } | null }> };
}

/**
 * Grava em ai_usage_logs. Se as colunas prompt_id/prompt_version ainda não existirem
 * (migração 0243 por aplicar) grava de novo sem elas, para nunca perder o registo.
 */
export async function logLLMUsage(db: InsertClient, r: LLMUsageRecord): Promise<void> {
  const base: Record<string, unknown> = {
    workspace_id: r.workspace_id,
    user_id: r.user_id,
    feature: r.feature,
    model: r.model,
    provider: r.provider,
    tokens_input: r.tokens_input,
    tokens_output: r.tokens_output,
    tokens_total: r.tokens_input + r.tokens_output,
    cost_usd: r.cost_usd ?? 0,
    request_type: "tool_use",
    latency_ms: r.latency_ms,
    was_cached: false,
    was_error: r.was_error,
    error_type: r.error_type,
    entity_type: r.entity_type ?? null,
    entity_id: r.entity_id ?? null,
  };
  try {
    const { error } = await db.from("ai_usage_logs").insert({ ...base, prompt_id: r.prompt_id, prompt_version: r.prompt_version });
    if (!error) return;
    if (error.code === "PGRST204" || /prompt_(id|version)/.test(error.message)) {
      const retry = await db.from("ai_usage_logs").insert(base);
      if (retry.error) console.error("[LLM] log error:", retry.error.message);
      return;
    }
    console.error("[LLM] log error:", error.message);
  } catch (e) {
    console.error("[LLM] log error:", e instanceof Error ? e.message : e);
  }
}

// ── Execução ─────────────────────────────────────────────────────────────────

export interface LLMDeps {
  db: RpcClient & InsertClient; // cliente service role
  fetch: FetchLike;
  env: (k: string) => string | undefined;
  now?: () => number;
}

export interface LLMRunContext {
  workspaceId: string;
  userId: string | null;
  entityType?: string;
  entityId?: string;
}

export interface LLMRunResult<O> {
  output: O;
  model: string;
  promptId: string;
  promptVersion: string;
  tokensInput: number;
  tokensOutput: number;
  costUsd: number | null;
  latencyMs: number;
  redactions: number;
}

/**
 * Modelos a tentar: LLM_MODEL_<TAREFA> (servidor, opcional) passa à frente da lista da tarefa.
 * Ex.: LLM_MODEL_BGI_INSIGHTS=anthropic:claude-haiku-4-5
 */
export function modelsFor<I>(spec: LLMTaskSpec<I>, env: (k: string) => string | undefined): string[] {
  const override = env(`LLM_MODEL_${spec.id.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`)?.trim();
  const list = override ? [override, ...spec.models] : spec.models;
  return [...new Set(list)];
}

export async function runLLMTask<I, O>(
  spec: LLMTaskSpec<I>,
  input: I,
  validate: (raw: unknown) => O | null,
  ctx: LLMRunContext,
  deps: LLMDeps,
): Promise<LLMRunResult<O>> {
  const now = deps.now ?? Date.now;
  const { value: safeInput, hits: redactions } = redactStrings(input);
  const user = spec.buildUserMessage(safeInput);

  const estimatedTokens = Math.ceil((spec.system.length + user.length) / 4) + spec.maxTokens;

  return await withAIQuota(
    deps.db,
    { workspaceId: ctx.workspaceId, tier: spec.tier, edgeFunction: spec.id, userId: ctx.userId, estimatedTokens },
    async () => {
      let lastError: unknown = null;
      for (const full of modelsFor(spec, deps.env)) {
        const { provider, model } = resolveModel(full);
        const started = now();
        const record = (extra: Partial<LLMUsageRecord>) => logLLMUsage(deps.db, {
          workspace_id: ctx.workspaceId, user_id: ctx.userId, feature: spec.id,
          prompt_id: spec.id, prompt_version: spec.version, model: full, provider,
          tokens_input: 0, tokens_output: 0, cost_usd: null, latency_ms: now() - started,
          was_error: false, error_type: null, entity_type: ctx.entityType ?? null, entity_id: ctx.entityId ?? null,
          ...extra,
        });

        let res: ProviderResponse;
        try {
          res = await callProvider(provider, { model, system: spec.system, user, tool: spec.tool, maxTokens: spec.maxTokens, temperature: spec.temperature }, deps);
        } catch (e) {
          lastError = e;
          const status = e instanceof LLMProviderError ? e.status : null;
          await record({ was_error: true, error_type: status === 429 ? "rate_limit" : status === 402 ? "payment_required" : status ? `http_${status}` : "unavailable" });
          if (e instanceof LLMProviderError && e.retryable) continue; // tenta o modelo seguinte
          throw e;
        }

        const latencyMs = now() - started;
        const costUsd = estimateCostUSD(full, res.tokensInput, res.tokensOutput);
        const output = validate(res.toolInput);
        await record({ tokens_input: res.tokensInput, tokens_output: res.tokensOutput, cost_usd: costUsd, latency_ms: latencyMs, was_error: output === null, error_type: output === null ? "invalid_output" : null });
        // Resposta inválida não passa ao modelo seguinte: o problema costuma ser o prompt, não o
        // fornecedor, e repetir só gasta tokens. A quota é devolvida.
        if (output === null) throw new LLMValidationError(full);

        return {
          result: { output, model: full, promptId: spec.id, promptVersion: spec.version, tokensInput: res.tokensInput, tokensOutput: res.tokensOutput, costUsd, latencyMs, redactions },
          tokensInput: res.tokensInput,
          tokensOutput: res.tokensOutput,
        };
      }
      throw lastError ?? new LLMProviderError("nenhum modelo configurado", null, false);
    },
  );
}
