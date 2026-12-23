import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import { PGlite } from "@electric-sql/pglite";

// Testa a migração 0238 em Postgres isolado (PGlite), sem tocar em nenhuma base real.
// Parte do estado que as migrações antigas do repositório criam (políticas «Service role ...»
// sem TO, logo aplicadas a anon e authenticated), confirma que esse estado está aberto,
// aplica a migração e verifica acesso permitido e negado por papel.

const migration = readFileSync(
  resolve(__dirname, "../../../drizzle/migrations/0238_service_role_policies_match_database.sql"),
  "utf8",
);

const WS_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const USER_A = "11111111-1111-4111-8111-111111111111";

// Tabela → políticas antigas (como nas migrações do repositório) e se tem leitura por membros.
const TABLES: Record<string, { old: string[]; memberRead: boolean }> = {
  document_processing_jobs: {
    old: [`CREATE POLICY "Service role full access to document jobs" ON public.document_processing_jobs FOR ALL USING (true) WITH CHECK (true)`],
    memberRead: true,
  },
  forecast_models: {
    old: [`CREATE POLICY "Service role manages forecast models" ON public.forecast_models FOR ALL USING (true) WITH CHECK (true)`],
    memberRead: true,
  },
  forecast_runs: {
    old: [`CREATE POLICY "Service role manages forecast runs" ON public.forecast_runs FOR ALL USING (true) WITH CHECK (true)`],
    memberRead: true,
  },
  forecast_settings: {
    old: [`CREATE POLICY "Service role manages forecast settings" ON public.forecast_settings FOR ALL USING (true) WITH CHECK (true)`],
    memberRead: true,
  },
  simulation_scenarios: {
    old: [`CREATE POLICY "Service role manages scenarios" ON public.simulation_scenarios FOR ALL USING (true) WITH CHECK (true)`],
    memberRead: true,
  },
  strategic_hypotheses: {
    old: [
      `CREATE POLICY "Service role inserts hypotheses" ON public.strategic_hypotheses FOR INSERT WITH CHECK (true)`,
      `CREATE POLICY "Service role updates hypotheses" ON public.strategic_hypotheses FOR UPDATE USING (true)`,
    ],
    memberRead: true,
  },
  strategic_state_snapshots: {
    old: [
      `CREATE POLICY "Service role inserts strategic snapshots" ON public.strategic_state_snapshots FOR INSERT WITH CHECK (true)`,
      `CREATE POLICY "Service role updates strategic snapshots" ON public.strategic_state_snapshots FOR UPDATE USING (true)`,
    ],
    memberRead: true,
  },
  strategic_recommendations: {
    old: [`CREATE POLICY "Service role inserts recommendations" ON public.strategic_recommendations FOR INSERT WITH CHECK (true)`],
    memberRead: true,
  },
  renewal_payment_events: {
    old: [`CREATE POLICY "Service role can insert payment events" ON public.renewal_payment_events FOR INSERT WITH CHECK (true)`],
    memberRead: true,
  },
  ghl_routing_audit: {
    old: [`CREATE POLICY "Service role can insert routing audit" ON public.ghl_routing_audit FOR INSERT WITH CHECK (true)`],
    memberRead: false,
  },
};

let db: PGlite;

async function as<T>(role: "anon" | "authenticated" | "service_role", userId: string | null, fn: () => Promise<T>) {
  await db.exec(`SET ROLE ${role}`);
  await db.query(`SELECT set_config('request.jwt.claim.sub', $1, false)`, [userId ?? ""]);
  try {
    return await fn();
  } finally {
    await db.exec(`RESET ROLE`);
  }
}

async function count(table: string, where = "true") {
  const r = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM public.${table} WHERE ${where}`);
  return r.rows[0].n;
}

async function tryWrite(sql: string): Promise<"ok" | "denied" | number> {
  try {
    const r = await db.query(sql);
    return r.affectedRows ?? "ok";
  } catch (error) {
    if (/row-level security|permission denied/i.test(String(error))) return "denied";
    throw error;
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN;
    CREATE ROLE authenticated NOLOGIN;
    CREATE ROLE service_role NOLOGIN;
    CREATE SCHEMA auth;
    GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    CREATE FUNCTION public.is_super_admin(uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
    CREATE TABLE public.workspace_members (workspace_id uuid NOT NULL, user_id uuid NOT NULL);
    INSERT INTO public.workspace_members VALUES ('${WS_A}', '${USER_A}');
    GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  `);
  for (const [table, def] of Object.entries(TABLES)) {
    await db.exec(`
      CREATE TABLE public.${table} (id serial PRIMARY KEY, workspace_id uuid NOT NULL, note text);
      ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;
      -- Privilégios por omissão do Supabase em public: anon e authenticated têm tudo, a RLS decide.
      GRANT SELECT, INSERT, UPDATE, DELETE ON public.${table} TO anon, authenticated, service_role;
      GRANT USAGE ON SEQUENCE public.${table}_id_seq TO anon, authenticated, service_role;
      INSERT INTO public.${table}(workspace_id, note) VALUES ('${WS_A}', 'a'), ('${WS_B}', 'b');
    `);
    if (def.memberRead) {
      await db.exec(`CREATE POLICY "Members read" ON public.${table} FOR SELECT USING (
        workspace_id IN (SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()))`);
    } else {
      await db.exec(`CREATE POLICY "Super admins read" ON public.${table} FOR SELECT USING (public.is_super_admin(auth.uid()))`);
    }
    for (const sql of def.old) await db.exec(sql);
  }
  await db.exec(`GRANT SELECT ON public.workspace_members TO anon, authenticated, service_role`);
}, 60_000);

describe("Políticas «Service role ...» — estado das migrações antigas", () => {
  it("antes da 0238, anon lê linhas de todos os workspaces numa tabela com ALL (true)", async () => {
    expect(await as("anon", null, () => count("forecast_models"))).toBe(2);
  });

  it("antes da 0238, anon consegue inserir onde havia INSERT (true)", async () => {
    const r = await as("anon", null, () =>
      tryWrite(`INSERT INTO public.renewal_payment_events(workspace_id, note) VALUES ('${WS_B}', 'x')`),
    );
    expect(r).toBe(1);
    await db.exec(`DELETE FROM public.renewal_payment_events WHERE note = 'x'`);
  });
});

describe("Depois da migração 0238", () => {
  beforeAll(async () => {
    await db.exec(migration);
    await db.exec(migration); // idempotente: aplicar duas vezes não falha nem duplica
  });

  it("deixa as 12 políticas como FOR ALL TO service_role, como em produção", async () => {
    const r = await db.query<{ n: number }>(`
      SELECT count(*)::int AS n FROM pg_policies
      WHERE schemaname = 'public' AND policyname ILIKE 'Service role%'
        AND cmd = 'ALL' AND roles = ARRAY['service_role']::name[] AND qual = 'true' AND with_check = 'true'`);
    expect(r.rows[0].n).toBe(12);
    const open = await db.query<{ n: number }>(`
      SELECT count(*)::int AS n FROM pg_policies
      WHERE schemaname = 'public' AND (qual = 'true' OR with_check = 'true')
        AND NOT (roles = ARRAY['service_role']::name[])`);
    expect(open.rows[0].n).toBe(0);
  });

  for (const table of Object.keys(TABLES)) {
    describe(table, () => {
      it("anon: não lê, não insere, não altera, não apaga", async () => {
        await as("anon", null, async () => {
          expect(await count(table)).toBe(0);
          expect(await tryWrite(`INSERT INTO public.${table}(workspace_id, note) VALUES ('${WS_A}', 'anon')`)).toBe("denied");
          expect(await tryWrite(`UPDATE public.${table} SET note = 'anon'`)).toBe(0);
          expect(await tryWrite(`DELETE FROM public.${table}`)).toBe(0);
        });
      });

      it("authenticated: vê só o próprio workspace e não escreve noutro", async () => {
        await as("authenticated", USER_A, async () => {
          const own = TABLES[table].memberRead ? 1 : 0;
          expect(await count(table, `workspace_id = '${WS_A}'`)).toBe(own);
          expect(await count(table, `workspace_id = '${WS_B}'`)).toBe(0);
          expect(await tryWrite(`INSERT INTO public.${table}(workspace_id, note) VALUES ('${WS_B}', 'cross')`)).toBe("denied");
          expect(await tryWrite(`UPDATE public.${table} SET note = 'cross' WHERE workspace_id = '${WS_B}'`)).toBe(0);
          expect(await tryWrite(`DELETE FROM public.${table} WHERE workspace_id = '${WS_B}'`)).toBe(0);
        });
      });

      it("service_role: lê e escreve em qualquer workspace", async () => {
        await as("service_role", null, async () => {
          expect(await count(table)).toBe(2);
          expect(await tryWrite(`INSERT INTO public.${table}(workspace_id, note) VALUES ('${WS_B}', 'svc')`)).toBe(1);
          expect(await tryWrite(`UPDATE public.${table} SET note = 'svc2' WHERE note = 'svc'`)).toBe(1);
          expect(await tryWrite(`DELETE FROM public.${table} WHERE note = 'svc2'`)).toBe(1);
        });
      });
    });
  }
});
