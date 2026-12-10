import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import { PGlite } from "@electric-sql/pglite";
import { AIQuotaDeniedError, LLMRefusalError, runLLMTask, type LLMTaskSpec } from "../../../supabase/functions/_shared/llm-gateway";

// Porta LLM contra Postgres isolado (PGlite) com a migração 0242 aplicada e a 0243 por
// aplicar: a recusa não gasta quota, o sucesso confirma-a e o registo funciona sem as
// colunas da 0243. Sem a 0242 a porta falha fechada. Nenhuma base real é tocada.

const migration0242 = readFileSync(resolve(__dirname, "../../../drizzle/migrations/0242_ai_quota_reservations.sql"), "utf8");
const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const BASE_SCHEMA = `
  CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
  CREATE TABLE public.workspaces (id uuid PRIMARY KEY);
  INSERT INTO public.workspaces VALUES ('${WS}');
  CREATE TABLE public.workspace_plans (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, plan text NOT NULL, status text NOT NULL DEFAULT 'active',
    calls_included int NOT NULL DEFAULT 0, calls_used int NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
  CREATE TABLE public.ai_settings (
    workspace_id uuid PRIMARY KEY, monthly_token_budget bigint NOT NULL DEFAULT 0,
    current_month_tokens bigint NOT NULL DEFAULT 0, current_month_cost_usd numeric NOT NULL DEFAULT 0);
  -- Igual à definição em supabase/migrations/20260323225855.
  CREATE FUNCTION public.increment_ai_usage(p_workspace_id uuid, p_tokens bigint, p_cost numeric) RETURNS void LANGUAGE sql AS $$
    INSERT INTO public.ai_settings (workspace_id, current_month_tokens, current_month_cost_usd) VALUES (p_workspace_id, p_tokens, p_cost)
    ON CONFLICT (workspace_id) DO UPDATE SET current_month_tokens = ai_settings.current_month_tokens + p_tokens,
      current_month_cost_usd = ai_settings.current_month_cost_usd + p_cost;
  $$;
  CREATE TABLE public.ai_call_log (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, edge_function text NOT NULL,
    tier text NOT NULL, tokens_input int, tokens_output int, is_overage boolean NOT NULL DEFAULT false,
    overage_charge numeric(10,4), user_id uuid, created_at timestamptz NOT NULL DEFAULT now());
  CREATE TABLE public.overage_charges (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, plan_cycle_id uuid NOT NULL,
    tier text NOT NULL, calls_count int NOT NULL DEFAULT 0, amount_eur numeric(10,4) NOT NULL DEFAULT 0,
    CONSTRAINT overage_charges_unique_cycle_tier UNIQUE (plan_cycle_id, tier));
  CREATE FUNCTION public.upsert_overage_charge(p_workspace_id uuid, p_plan_cycle_id uuid, p_tier text, p_amount numeric)
  RETURNS void AS $$ BEGIN NULL; END; $$ LANGUAGE plpgsql;
`;

// ai_usage_logs como está em produção hoje (sem prompt_id/prompt_version da 0243).
const USAGE_TABLE = `
  CREATE TABLE public.ai_usage_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, user_id uuid, feature text NOT NULL,
    model text NOT NULL, provider text NOT NULL, tokens_input int NOT NULL, tokens_output int NOT NULL, tokens_total int NOT NULL,
    cost_usd numeric NOT NULL, request_type text, latency_ms int, was_cached boolean NOT NULL, was_error boolean NOT NULL,
    error_type text, entity_type text, entity_id uuid, job_id uuid, created_at timestamptz NOT NULL DEFAULT now());
`;

let db: PGlite;

const client = {
  async rpc(fn: string, args: Record<string, unknown>) {
    const names = Object.keys(args);
    const sql = `SELECT public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")}) AS r`;
    try {
      const res = await db.query<{ r: unknown }>(sql, Object.values(args));
      return { data: res.rows[0].r, error: null };
    } catch (e) {
      return { data: null, error: { message: (e as Error).message } };
    }
  },
  from(table: string) {
    return {
      async insert(row: Record<string, unknown>) {
        const cols = Object.keys(row);
        try {
          await db.query(`INSERT INTO public.${table}(${cols.join(",")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(",")})`, Object.values(row));
          return { error: null };
        } catch (e) {
          return { error: { message: (e as Error).message } };
        }
      },
    };
  },
};

const spec: LLMTaskSpec<{ a: number }> = {
  id: "bgi-insights",
  version: "t1",
  system: "s",
  buildUserMessage: (i) => JSON.stringify(i),
  tool: { name: "t", description: "d", parameters: {} },
  models: ["google/gemini-3-flash-preview", "google/gemini-2.5-flash"],
  tier: "medium",
  maxTokens: 100,
  temperature: 0,
};

function deps(bodies: unknown[]) {
  const sent: string[] = [];
  return {
    sent,
    d: {
      db: client,
      env: (k: string) => (k === "LOVABLE_API_KEY" ? "k" : undefined),
      fetch: async (_u: string, init: { body: string }) => {
        sent.push(init.body);
        const body = bodies.shift();
        return { ok: true, status: 200, json: async () => body, text: async () => "" };
      },
    },
  };
}

async function one<T>(sql: string): Promise<T> {
  return (await db.query<T>(sql)).rows[0];
}
const callsUsed = async () => (await one<{ n: number }>(`SELECT calls_used AS n FROM public.workspace_plans`)).n;
const ctx = { workspaceId: WS, userId: null };

describe("runLLMTask contra a base (0242 aplicada, 0243 por aplicar)", () => {
  beforeEach(async () => {
    db = new PGlite();
    await db.exec(BASE_SCHEMA);
    await db.exec(migration0242);
    await db.exec(USAGE_TABLE);
    await db.query(`INSERT INTO public.workspace_plans(workspace_id, plan, calls_included) VALUES ($1, 'growth', 2)`, [WS]);
  });

  it("recusa: a chamada volta à quota, a reserva fica released e a recusa é registada sem conteúdo", async () => {
    const { d, sent } = deps([{ choices: [{ finish_reason: "stop", message: { refusal: "Não posso." } }], usage: { prompt_tokens: 7, completion_tokens: 1 } }]);
    await expect(runLLMTask(spec, { a: 1 }, () => ({ ok: true }), ctx, d)).rejects.toBeInstanceOf(LLMRefusalError);
    expect(sent).toHaveLength(1);
    expect(await callsUsed()).toBe(0);
    expect(await one(`SELECT count(*)::int AS n, min(status) AS s FROM public.ai_quota_reservations`)).toEqual({ n: 1, s: "released" });
    expect(await one(`SELECT count(*)::int AS n FROM public.ai_call_log`)).toEqual({ n: 0 });
    expect(await one(`SELECT error_type, was_error, tokens_input FROM public.ai_usage_logs`)).toEqual({ error_type: "refusal", was_error: true, tokens_input: 7 });
    // Quota do plano devolvida, custo do fornecedor somado ao mês (orçamento de tokens).
    expect(await one(`SELECT current_month_tokens::int AS t, (current_month_cost_usd > 0) AS c FROM public.ai_settings`)).toEqual({ t: 8, c: true });
  });

  it("sucesso: confirma a reserva e grava o registo mesmo sem as colunas da 0243", async () => {
    const { d } = deps([{ choices: [{ message: { tool_calls: [{ function: { arguments: JSON.stringify({ ok: true }) } }] } }], usage: { prompt_tokens: 7, completion_tokens: 3 } }]);
    const r = await runLLMTask(spec, { a: 1 }, (x) => x as { ok: boolean }, ctx, d);
    expect(r.output).toEqual({ ok: true });
    expect(await callsUsed()).toBe(1);
    expect(await one(`SELECT status FROM public.ai_quota_reservations`)).toEqual({ status: "committed" });
    expect(await one(`SELECT count(*)::int AS n, bool_or(was_error) AS e FROM public.ai_usage_logs`)).toEqual({ n: 1, e: false });
    expect(await one(`SELECT current_month_tokens::int AS t FROM public.ai_settings`)).toEqual({ t: 10 });
  });

  it("com a 0243 aplicada: grava prompt_id e prompt_version", async () => {
    await db.exec(readFileSync(resolve(__dirname, "../../../drizzle/migrations/0243_ai_usage_logs_prompt_version.sql"), "utf8"));
    const { d } = deps([{ choices: [{ message: { tool_calls: [{ function: { arguments: JSON.stringify({ ok: true }) } }] } }], usage: { prompt_tokens: 1, completion_tokens: 1 } }]);
    await runLLMTask(spec, { a: 1 }, (x) => x as { ok: boolean }, ctx, d);
    expect(await one(`SELECT prompt_id, prompt_version, cost_counted FROM public.ai_usage_logs`)).toEqual({ prompt_id: "bgi-insights", prompt_version: "t1", cost_counted: true });
  });

  it("com a 0243 e increment_ai_usage em falha: análise entregue e linha marcada cost_counted=false para reconciliar", async () => {
    await db.exec(readFileSync(resolve(__dirname, "../../../drizzle/migrations/0243_ai_usage_logs_prompt_version.sql"), "utf8"));
    await db.exec(`DROP FUNCTION public.increment_ai_usage(uuid, bigint, numeric)`);
    const { d } = deps([{ choices: [{ message: { tool_calls: [{ function: { arguments: JSON.stringify({ ok: true }) } }] } }], usage: { prompt_tokens: 4, completion_tokens: 2 } }]);
    const r = await runLLMTask(spec, { a: 1 }, (x) => x as { ok: boolean }, ctx, d);
    expect(r.output).toEqual({ ok: true });
    expect(r.costCounted).toBe(false);
    expect(await callsUsed()).toBe(1);
    expect(await one(`SELECT current_month_tokens::int AS t FROM public.ai_settings`)).toBeUndefined();
    // Consulta de acompanhamento: o que ficou por somar ao orçamento.
    expect(await one(`SELECT count(*)::int AS n, sum(tokens_total)::int AS t FROM public.ai_usage_logs WHERE cost_counted = false`)).toEqual({ n: 1, t: 6 });
  });
});

describe("registo nunca bloqueia a chamada", () => {
  it("sem tabela ai_usage_logs (insert falha sempre): o modelo é chamado, a resposta é entregue e a quota confirmada", async () => {
    db = new PGlite();
    await db.exec(BASE_SCHEMA);
    await db.exec(migration0242);
    await db.query(`INSERT INTO public.workspace_plans(workspace_id, plan, calls_included) VALUES ($1, 'growth', 2)`, [WS]);
    const { d, sent } = deps([{ choices: [{ message: { tool_calls: [{ function: { arguments: JSON.stringify({ ok: true }) } }] } }], usage: { prompt_tokens: 2, completion_tokens: 2 } }]);
    const r = await runLLMTask(spec, { a: 1 }, (x) => x as { ok: boolean }, ctx, d);
    expect(sent).toHaveLength(1);
    expect(r.output).toEqual({ ok: true });
    expect(await callsUsed()).toBe(1);
    expect(await one(`SELECT status FROM public.ai_quota_reservations`)).toEqual({ status: "committed" });
  });
});

describe("runLLMTask sem a 0242", () => {
  it("falha fechada: quota recusada com reason=error e o modelo nunca é chamado", async () => {
    db = new PGlite();
    await db.exec(USAGE_TABLE);
    const { d, sent } = deps([]);
    const err = await runLLMTask(spec, { a: 1 }, () => ({ ok: true }), ctx, d).catch((e) => e);
    expect(err).toBeInstanceOf(AIQuotaDeniedError);
    expect(err.denied.reason).toBe("error");
    expect(sent).toHaveLength(0);
    expect(await one(`SELECT count(*)::int AS n FROM public.ai_usage_logs`)).toEqual({ n: 0 });
  });
});
