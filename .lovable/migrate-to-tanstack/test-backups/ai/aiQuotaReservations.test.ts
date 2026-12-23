import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import { PGlite } from "@electric-sql/pglite";
import {
  AIQuotaDeniedError,
  type RpcClient,
  withAIQuota,
} from "../../../supabase/functions/_shared/ai-quota";

// Testa a migração 0242 (quota de IA com reserva atómica) em Postgres isolado (PGlite),
// sem tocar em nenhuma base real. As tabelas têm só as colunas que a migração usa.

const migration = readFileSync(
  resolve(__dirname, "../../../drizzle/migrations/0242_ai_quota_reservations.sql"),
  "utf8",
);

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const PLAN = "30000000-0000-4000-8000-000000000001";

let db: PGlite;

async function setup(plan = "growth", callsIncluded = 3, callsUsed = 0, budget: number | null = null, monthTokens = 0) {
  await db.query(`INSERT INTO public.workspace_plans(id, workspace_id, plan, calls_included, calls_used) VALUES ($1,$2,$3,$4,$5)`, [
    PLAN, WS, plan, callsIncluded, callsUsed,
  ]);
  if (budget !== null) {
    await db.query(`INSERT INTO public.ai_settings(workspace_id, monthly_token_budget, current_month_tokens) VALUES ($1,$2,$3)`, [
      WS, budget, monthTokens,
    ]);
  }
}

async function reserve(tier = "medium", tokens = 0, ttl = 600) {
  const r = await db.query<{ r: Record<string, unknown> }>(
    `SELECT public.ai_quota_reserve($1, $2, 'bgi-insights', NULL, $3, $4) AS r`,
    [WS, tier, tokens, ttl],
  );
  return r.rows[0].r;
}

const call = async (fn: string, id: string) =>
  (await db.query<{ r: Record<string, unknown> }>(`SELECT public.${fn}($1) AS r`, [id])).rows[0].r;

async function one<T>(sql: string): Promise<T> {
  return (await db.query<T>(sql)).rows[0];
}

const callsUsed = async () => (await one<{ n: number }>(`SELECT calls_used AS n FROM public.workspace_plans`)).n;
const reservedTokens = async () =>
  Number((await one<{ n: string }>(`SELECT reserved_tokens::text AS n FROM public.ai_settings`)).n);
const callLogCount = async () => Number((await one<{ n: string }>(`SELECT count(*)::text AS n FROM public.ai_call_log`)).n);

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    CREATE TABLE public.workspaces (id uuid PRIMARY KEY);
    INSERT INTO public.workspaces VALUES ('${WS}');
    CREATE TABLE public.workspace_plans (
      id uuid PRIMARY KEY, workspace_id uuid NOT NULL, plan text NOT NULL, status text NOT NULL DEFAULT 'active',
      calls_included int NOT NULL DEFAULT 0, calls_used int NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE public.ai_settings (
      workspace_id uuid PRIMARY KEY, monthly_token_budget bigint NOT NULL DEFAULT 0,
      current_month_tokens bigint NOT NULL DEFAULT 0);
    CREATE TABLE public.ai_call_log (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, edge_function text NOT NULL,
      tier text NOT NULL, tokens_input int, tokens_output int, is_overage boolean NOT NULL DEFAULT false,
      overage_charge numeric(10,4), user_id uuid, created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE public.overage_charges (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, plan_cycle_id uuid NOT NULL,
      tier text NOT NULL, calls_count int NOT NULL DEFAULT 0, amount_eur numeric(10,4) NOT NULL DEFAULT 0,
      CONSTRAINT overage_charges_unique_cycle_tier UNIQUE (plan_cycle_id, tier));
    -- Igual à definição em supabase/migrations/20260323154441.
    CREATE FUNCTION public.upsert_overage_charge(p_workspace_id uuid, p_plan_cycle_id uuid, p_tier text, p_amount numeric)
    RETURNS void AS $$
    BEGIN
      INSERT INTO overage_charges (workspace_id, plan_cycle_id, tier, calls_count, amount_eur)
      VALUES (p_workspace_id, p_plan_cycle_id, p_tier, 1, p_amount)
      ON CONFLICT ON CONSTRAINT overage_charges_unique_cycle_tier
      DO UPDATE SET calls_count = overage_charges.calls_count + 1, amount_eur = overage_charges.amount_eur + p_amount;
    END; $$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
  `);
  await db.exec(migration);
});

describe("0242 ai_quota_reserve / commit / release", () => {
  it("é idempotente (pode correr duas vezes)", async () => {
    await expect(db.exec(migration)).resolves.toBeDefined();
  });

  it("conta a chamada na reserva e recusa acima do limite, sem passar o incluído", async () => {
    await setup("growth", 2);
    expect((await reserve()).allowed).toBe(true);
    expect((await reserve()).allowed).toBe(true);
    const third = await reserve();
    expect(third).toMatchObject({ allowed: false, reason: "quota_exhausted", calls_used: 2, calls_included: 2 });
    expect(await callsUsed()).toBe(2);
  });

  it("release devolve a chamada à quota e não regista nada em ai_call_log", async () => {
    await setup("growth", 1);
    const r = await reserve();
    expect((await reserve()).allowed).toBe(false);
    expect(await call("ai_quota_release", r.reservation_id as string)).toMatchObject({ ok: true, status: "released" });
    expect(await callsUsed()).toBe(0);
    expect(await callLogCount()).toBe(0);
    expect((await reserve()).allowed).toBe(true);
  });

  it("commit regista em ai_call_log uma vez; segundo commit ou release depois do commit não mexe em nada", async () => {
    await setup("growth", 5);
    const r = await reserve();
    const id = r.reservation_id as string;
    expect(await call("ai_quota_commit", id)).toMatchObject({ ok: true, status: "committed" });
    expect(await call("ai_quota_commit", id)).toMatchObject({ ok: false, reason: "already_settled" });
    expect(await call("ai_quota_release", id)).toMatchObject({ ok: false, reason: "already_settled" });
    expect(await callsUsed()).toBe(1);
    expect(await callLogCount()).toBe(1);
  });

  it("excedente (agent) só é cobrado no commit, nunca numa chamada devolvida", async () => {
    await setup("growth", 5);
    const failed = await reserve("agent");
    expect(failed).toMatchObject({ allowed: true, is_overage: true, overage_price: 0.25 });
    await call("ai_quota_release", failed.reservation_id as string);
    expect(Number((await one<{ n: string }>(`SELECT count(*)::text AS n FROM public.overage_charges`)).n)).toBe(0);

    const ok = await reserve("agent");
    await call("ai_quota_commit", ok.reservation_id as string);
    const charge = await one<{ calls_count: number; amount: string }>(
      `SELECT calls_count, amount_eur::text AS amount FROM public.overage_charges`,
    );
    expect(charge).toEqual({ calls_count: 1, amount: "0.2500" });
    expect(await callsUsed()).toBe(0); // excedente não consome a quota incluída
  });

  it("orçamento de tokens conta o que está reservado e liberta no commit/release", async () => {
    await setup("pro", 100, 0, 1000, 600);
    const a = await reserve("medium", 300);
    expect(a.allowed).toBe(true);
    expect(await reservedTokens()).toBe(300);
    // 600 gastos + 300 reservados + 200 > 1000
    expect(await reserve("medium", 200)).toMatchObject({ allowed: false, reason: "token_budget", reserved_tokens: 300 });
    expect(await callsUsed()).toBe(1); // a recusa por tokens não consome chamada
    await call("ai_quota_commit", a.reservation_id as string);
    expect(await reservedTokens()).toBe(0);
    expect((await reserve("medium", 200)).allowed).toBe(true);
  });

  it("recusa sem plano ativo e no plano free", async () => {
    expect(await reserve()).toMatchObject({ allowed: false, reason: "no_plan" });
    await setup("free", 10);
    expect(await reserve()).toMatchObject({ allowed: false, reason: "plan_free" });
    expect(await callsUsed()).toBe(0);
  });

  it("reservas esquecidas expiram e devolvem a chamada; um commit tardio volta a contá-la", async () => {
    await setup("growth", 1);
    const r = await reserve();
    await db.query(`UPDATE public.ai_quota_reservations SET expires_at = now() - interval '1 second'`);
    const fresh = await reserve(); // expira a antiga antes de verificar a quota
    expect(fresh.allowed).toBe(true);
    expect(await one<{ status: string }>(`SELECT status FROM public.ai_quota_reservations WHERE id = '${r.reservation_id}'`)).toEqual({
      status: "expired",
    });
    expect(await callsUsed()).toBe(1);
    expect(await call("ai_quota_commit", r.reservation_id as string)).toMatchObject({ ok: true, previous_status: "expired" });
    expect(await callsUsed()).toBe(2);
    expect(await callLogCount()).toBe(1);
  });

  it("só service_role pode executar as funções e ler a tabela", async () => {
    const r = await db.query<{ role: string; reserve: boolean; tbl: boolean }>(`
      SELECT role,
             has_function_privilege(role, 'public.ai_quota_reserve(uuid,text,text,uuid,bigint,integer)', 'EXECUTE') AS reserve,
             has_table_privilege(role, 'public.ai_quota_reservations', 'SELECT') AS tbl
        FROM unnest(ARRAY['anon','authenticated','service_role']) AS role ORDER BY role`);
    expect(r.rows).toEqual([
      { role: "anon", reserve: false, tbl: false },
      { role: "authenticated", reserve: false, tbl: false },
      { role: "service_role", reserve: true, tbl: true },
    ]);
  });

  it("recusa um tier que o plano não inclui (heavy no basic) sem consumir chamada; heavy no pro passa", async () => {
    await setup("basic", 10);
    expect(await reserve("heavy")).toMatchObject({ allowed: false, reason: "tier_not_in_plan", plan: "basic" });
    expect(await reserve("medium")).toMatchObject({ allowed: true });
    expect(await callsUsed()).toBe(1);
    await db.query(`UPDATE public.workspace_plans SET plan = 'pro'`);
    expect(await reserve("heavy")).toMatchObject({ allowed: true, is_overage: false });
    await db.query(`UPDATE public.workspace_plans SET plan = 'growth'`);
    expect(await reserve("heavy")).toMatchObject({ allowed: true, is_overage: true, overage_price: 0.05 });
    expect(await callsUsed()).toBe(2);
  });

  it("rejeita tier desconhecido", async () => {
    await setup();
    await expect(reserve("ultra")).rejects.toThrow(/tier inválido/);
  });
});

describe("withAIQuota (helper das edge functions) contra a base PGlite", () => {
  const client: RpcClient = {
    async rpc(fn, args) {
      const names = Object.keys(args);
      const sql = `SELECT public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")}) AS r`;
      try {
        const res = await db.query<{ r: unknown }>(sql, Object.values(args));
        return { data: res.rows[0].r, error: null };
      } catch (e) {
        return { data: null, error: { message: (e as Error).message } };
      }
    },
  };
  const params = { workspaceId: WS, tier: "medium" as const, edgeFunction: "bgi-insights" };

  it("confirma com tokens quando a chamada corre bem", async () => {
    await setup("growth", 2);
    const out = await withAIQuota(client, params, async () => ({ result: "ok", tokensInput: 10, tokensOutput: 5 }));
    expect(out).toBe("ok");
    expect(await one(`SELECT status, tokens_input::int AS i, tokens_output::int AS o FROM public.ai_quota_reservations`)).toEqual({
      status: "committed", i: 10, o: 5,
    });
    expect(await callsUsed()).toBe(1);
  });

  it("devolve a reserva e repassa o erro quando o modelo falha", async () => {
    await setup("growth", 2);
    await expect(withAIQuota(client, params, async () => { throw new Error("gateway 500"); })).rejects.toThrow("gateway 500");
    expect(await callsUsed()).toBe(0);
    expect(await one(`SELECT status FROM public.ai_quota_reservations`)).toEqual({ status: "released" });
  });

  it("não chama o modelo quando a quota está esgotada", async () => {
    await setup("growth", 0);
    let called = false;
    await expect(withAIQuota(client, params, async () => { called = true; return { result: 1 }; })).rejects.toBeInstanceOf(AIQuotaDeniedError);
    expect(called).toBe(false);
  });

  it("falha fechada se a RPC não existir (migração por aplicar)", async () => {
    const broken: RpcClient = { rpc: async () => ({ data: null, error: { message: "function does not exist" } }) };
    await expect(withAIQuota(broken, params, async () => ({ result: 1 }))).rejects.toMatchObject({ denied: { reason: "error" } });
  });
});
