// Porta única para LLMs.
//
// Uma função de IA descreve a tarefa (prompt versionado + ferramenta + validação) e chama
// `runLLMTask`. A porta trata do resto, sempre pela mesma ordem:
//   1. privacidade: tira emails, telefones, NIF e IBAN dos textos enviados ao modelo;
//   2. quota: reserva atómica (withAIQuota, migração 0242); sem reserva não há chamada;
//   3. modelo: escolhe o fornecedor pelo prefixo do modelo e só passa ao alternativo numa
//      falha técnica recuperável (ver isRetryableStatus): timeout, rede, chave em falta,
//      408, 425, 429 ou 5xx. Nunca repete o mesmo modelo;
//   4. resposta: uma RECUSA do modelo (refusal, content_filter/safety, stop_reason
//      "refusal") termina o fluxo: não há nova tentativa nem alternativo, nada é devolvido
//      ao chamador e a reserva é devolvida. Uma resposta que não passa no `validate` da
//      tarefa também termina o fluxo (LLMValidationError), pelo mesmo motivo: repetir só
//      gasta tokens;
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
  /** Tempo máximo por tentativa (ms). Por omissão 45 s. */
  timeoutMs?: number;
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

export type ProviderResponse =
  | { kind: "answer"; toolInput: unknown; tokensInput: number; tokensOutput: number }
  | { kind: "refusal"; signal: string; tokensInput: number; tokensOutput: number };

/**
 * Falhas técnicas que justificam passar ao modelo seguinte. null = sem resposta HTTP
 * (timeout, rede, chave em falta). 402 (créditos) não entra: é uma falha de conta, não de
 * disponibilidade, e o chamador mostra «Créditos de IA insuficientes».
 */
export function isRetryableStatus(status: number | null): boolean {
  if (status === null) return true;
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

export class LLMProviderError extends Error {
  constructor(message: string, public readonly status: number | null, public readonly retryable: boolean) {
    super(message);
    this.name = "LLMProviderError";
  }
}

/** O modelo recusou responder. Termina o fluxo: sem nova tentativa nem alternativo. */
export class LLMRefusalError extends Error {
  constructor(public readonly model: string, public readonly signal: string) {
    super("O modelo recusou responder");
    this.name = "LLMRefusalError";
  }
}

export class LLMValidationError extends Error {
  constructor(public readonly model: string) {
    super("Resposta do modelo não passou na validação");
    this.name = "LLMValidationError";
  }
}

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal | undefined }) => Promise<{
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
  if (direct?.[2]) return { provider: direct[1] as ProviderId, model: direct[2] };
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
  timeoutMs: number,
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

  const controller = typeof AbortController === "function" ? new AbortController() : null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller?.abort();
      reject(new LLMProviderError(`timeout ${timeoutMs}ms`, null, true));
    }, timeoutMs);
  });

  let data: Record<string, any>;
  try {
    const call = (async () => {
      let res: Awaited<ReturnType<FetchLike>>;
      try {
        res = await deps.fetch(ENDPOINTS[provider], { method: "POST", headers, body: JSON.stringify(body), signal: controller?.signal });
      } catch (e) {
        throw new LLMProviderError(`rede: ${e instanceof Error ? e.message : String(e)}`, null, true);
      }
      if (!res.ok) {
        const detail = (await res.text().catch(() => "")).slice(0, 200);
        throw new LLMProviderError(`${provider} ${res.status} ${detail}`, res.status, isRetryableStatus(res.status));
      }
      try {
        return (await res.json()) as Record<string, any>;
      } catch {
        // 200 com corpo ilegível: trata-se como indisponibilidade do fornecedor.
        throw new LLMProviderError(`${provider} resposta ilegível`, null, true);
      }
    })();
    data = await Promise.race([call, timeout]);
  } finally {
    clearTimeout(timer);
  }
  return parseProviderResponse(provider, req.tool.name, data);
}

const REFUSAL_FINISH = new Set(["content_filter", "safety", "refusal", "prohibited_content", "blocklist", "spii", "recitation"]);

/**
 * Lê a resposta de um fornecedor. Uma recusa só é reconhecida por sinais explícitos
 * (campo refusal, finish_reason/stop_reason de segurança); uma resposta sem a ferramenta e
 * sem esses sinais segue para a validação, que a rejeita.
 */
export function parseProviderResponse(provider: ProviderId, toolName: string, data: Record<string, any>): ProviderResponse {
  if (provider === "anthropic") {
    const tokensInput = data["usage"]?.input_tokens ?? 0;
    const tokensOutput = data["usage"]?.output_tokens ?? 0;
    if (data["stop_reason"] === "refusal") return { kind: "refusal", signal: "stop_reason:refusal", tokensInput, tokensOutput };
    const block = (data["content"] ?? []).find((b: any) => b?.type === "tool_use" && b?.name === toolName);
    return { kind: "answer", toolInput: block?.input ?? null, tokensInput, tokensOutput };
  }
  const tokensInput = data["usage"]?.prompt_tokens ?? 0;
  const tokensOutput = data["usage"]?.completion_tokens ?? 0;
  const choice = data["choices"]?.[0];
  const message = choice?.message;
  if (typeof message?.refusal === "string" && message.refusal.trim() !== "") {
    return { kind: "refusal", signal: "message.refusal", tokensInput, tokensOutput };
  }
  const finish = typeof choice?.finish_reason === "string" ? choice.finish_reason.toLowerCase() : "";
  if (REFUSAL_FINISH.has(finish)) return { kind: "refusal", signal: `finish_reason:${finish}`, tokensInput, tokensOutput };
  const raw = message?.tool_calls?.[0]?.function?.arguments;
  let toolInput: unknown = null;
  try { toolInput = typeof raw === "string" ? JSON.parse(raw) : raw ?? null; } catch { toolInput = null; }
  return { kind: "answer", toolInput, tokensInput, tokensOutput };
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
 * Regista o CUSTO junto do fornecedor, que é independente da quota do plano: uma recusa ou
 * uma resposta inválida devolve a chamada à quota do utilizador, mas os tokens foram gastos
 * e o fornecedor pode cobrá-los. Por isso, sempre que houve tokens:
 *   - grava em ai_usage_logs (com o custo estimado e o error_type);
 *   - soma tokens e custo a ai_settings.current_month_tokens/current_month_cost_usd
 *     (increment_ai_usage), que é o que o orçamento mensal de tokens da 0242 lê.
 *
 * Se increment_ai_usage falhar, o custo NÃO entra no orçamento mensal. Não se repete (a soma
 * não é idempotente: repetir uma chamada que afinal passou contaria duas vezes) nem se
 * transforma a análise em erro (a resposta é válida e já foi paga). Fica sinalizado para
 * acompanhamento: `cost_counted = false` na linha de ai_usage_logs (coluna da 0244), erro
 * "[LLM] COST_NOT_COUNTED" no log da função e `costCounted: false` no resultado.
 *
 * Se as colunas da 0244 ainda não existirem grava de novo sem elas, para nunca perder o
 * registo; nesse caso a sinalização fica só no log da função.
 *
 * Devolve true quando o custo ficou somado (ou não havia tokens a somar).
 */
export async function logLLMUsage(db: InsertClient & RpcClient, r: LLMUsageRecord): Promise<boolean> {
  const tokens = r.tokens_input + r.tokens_output;
  let costCounted = true;
  if (tokens > 0) {
    if (r.cost_usd === null) console.warn("[LLM] preço desconhecido para o modelo; custo registado como 0:", r.model);
    let reason: string | null = null;
    try {
      const { error } = await db.rpc("increment_ai_usage", { p_workspace_id: r.workspace_id, p_tokens: tokens, p_cost: r.cost_usd ?? 0 });
      if (error) reason = error.message;
    } catch (e) {
      reason = e instanceof Error ? e.message : String(e);
    }
    if (reason !== null) {
      costCounted = false;
      console.error("[LLM] COST_NOT_COUNTED", { workspace_id: r.workspace_id, feature: r.feature, model: r.model, tokens, cost_usd: r.cost_usd, reason });
    }
  }
  await insertUsageRow(db, r, costCounted);
  return costCounted;
}

async function insertUsageRow(db: InsertClient, r: LLMUsageRecord, costCounted: boolean): Promise<void> {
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
    const { error } = await db.from("ai_usage_logs").insert({ ...base, prompt_id: r.prompt_id, prompt_version: r.prompt_version, cost_counted: costCounted });
    if (!error) return;
    if (error.code === "PGRST204" || /prompt_(id|version)|cost_counted/.test(error.message)) {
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
  /** false se algum custo desta execução não entrou no orçamento mensal (ver logLLMUsage). */
  costCounted: boolean;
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
      let costCounted = true;
      for (const full of modelsFor(spec, deps.env)) {
        const { provider, model } = resolveModel(full);
        const started = now();
        const record = async (extra: Partial<LLMUsageRecord>) => { if (!(await logLLMUsage(deps.db, {
          workspace_id: ctx.workspaceId, user_id: ctx.userId, feature: spec.id,
          prompt_id: spec.id, prompt_version: spec.version, model: full, provider,
          tokens_input: 0, tokens_output: 0, cost_usd: null, latency_ms: now() - started,
          was_error: false, error_type: null, entity_type: ctx.entityType ?? null, entity_id: ctx.entityId ?? null,
          ...extra,
        }))) costCounted = false; };

        let res: ProviderResponse;
        try {
          res = await callProvider(provider, { model, system: spec.system, user, tool: spec.tool, maxTokens: spec.maxTokens, temperature: spec.temperature }, deps, spec.timeoutMs ?? 45_000);
        } catch (e) {
          lastError = e;
          const status = e instanceof LLMProviderError ? e.status : null;
          const timedOut = e instanceof LLMProviderError && e.message.startsWith("timeout");
          await record({ was_error: true, error_type: timedOut ? "timeout" : status === 429 ? "rate_limit" : status === 402 ? "payment_required" : status ? `http_${status}` : "unavailable" });
          if (e instanceof LLMProviderError && e.retryable) continue; // falha técnica recuperável: modelo seguinte
          throw e;
        }

        const latencyMs = now() - started;
        const costUsd = estimateCostUSD(full, res.tokensInput, res.tokensOutput);
        if (res.kind === "refusal") {
          // Recusa: nada do conteúdo é usado ou gravado e o fluxo termina aqui. Quota e custo são
          // separados: withAIQuota devolve a chamada à quota do plano ao apanhar o erro, mas os
          // tokens gastos ficam registados como custo (ai_usage_logs + increment_ai_usage).
          await record({ tokens_input: res.tokensInput, tokens_output: res.tokensOutput, cost_usd: costUsd, latency_ms: latencyMs, was_error: true, error_type: "refusal" });
          throw new LLMRefusalError(full, res.signal);
        }
        const output = validate(res.toolInput);
        await record({ tokens_input: res.tokensInput, tokens_output: res.tokensOutput, cost_usd: costUsd, latency_ms: latencyMs, was_error: output === null, error_type: output === null ? "invalid_output" : null });
        // Resposta inválida não passa ao modelo seguinte: o problema costuma ser o prompt, não o
        // fornecedor, e repetir só gasta tokens. A quota é devolvida.
        if (output === null) throw new LLMValidationError(full);

        return {
          result: { output, model: full, promptId: spec.id, promptVersion: spec.version, tokensInput: res.tokensInput, tokensOutput: res.tokensOutput, costUsd, latencyMs, redactions, costCounted },
          tokensInput: res.tokensInput,
          tokensOutput: res.tokensOutput,
        };
      }
      throw lastError ?? new LLMProviderError("nenhum modelo configurado", null, false);
    },
  );
}
