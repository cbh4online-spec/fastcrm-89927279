import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

// Migração 0309 (extração CRM a partir de mensagens) em Postgres isolado (PGlite):
// isolamento entre workspaces, escrita só pelo servidor, definições só por gestores.

const migration = readFileSync(
  resolve(
    __dirname,
    "../../../drizzle/migrations/0309_crm_message_extraction.sql",
  ),
  "utf8",
);

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const CONV = "c0000000-0000-4000-8000-000000000001";
const CONV2 = "c0000000-0000-4000-8000-000000000002";
const MSG = "d0000000-0000-4000-8000-000000000001";
const MEMBER = "11111111-1111-4111-8111-111111111111";
const MANAGER = "33333333-3333-4333-8333-333333333333";
const OUTSIDER = "22222222-2222-4222-8222-222222222222";

let db: PGlite;

async function asUser<T>(uid: string, fn: () => Promise<T>): Promise<T> {
  await db.exec(
    `SET ROLE authenticated; SELECT set_config('test.uid', '${uid}', false);`,
  );
  try {
    return await fn();
  } finally {
    await db.exec(`RESET ROLE;`);
  }
}

const insertSuggestion = (
  ws: string,
  conv: string,
  key = "company:beautyli headspa",
) =>
  db.query<{ id: string }>(
    `INSERT INTO public.crm_extraction_suggestions
       (workspace_id, conversation_id, source_message_ids, source, kind, action, proposed, confidence, reason, dedupe_key)
     VALUES ($1, $2, ARRAY['${MSG}']::uuid[], '{"is_group":true,"group_name":"Salões de Sucesso"}', 'company', 'create',
             '{"name":{"value":"Beautyli Headspa","basis":"stated"}}', 0.8, 'Pedido explícito', $3) RETURNING id`,
    [ws, conv, key],
  );

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO authenticated, service_role;
    CREATE TABLE public.workspaces (id uuid PRIMARY KEY);
    CREATE TABLE public.conversations (id uuid PRIMARY KEY, workspace_id uuid NOT NULL);
    CREATE TABLE public.members (user_id uuid, workspace_id uuid, role text);
    CREATE FUNCTION public.get_user_workspace_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT workspace_id FROM public.members WHERE user_id = auth.uid() $$;
    CREATE FUNCTION public.is_super_admin(_u uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
    CREATE FUNCTION public.is_workspace_manager_or_admin(_w uuid, _u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.members WHERE user_id = _u AND workspace_id = _w AND role IN ('owner','admin','manager')) $$;
    GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
    INSERT INTO public.workspaces VALUES ('${WS}'), ('${WS2}');
    INSERT INTO public.conversations VALUES ('${CONV}', '${WS}'), ('${CONV2}', '${WS2}');
    INSERT INTO public.members VALUES ('${MEMBER}', '${WS}', 'member'), ('${MANAGER}', '${WS}', 'manager'), ('${OUTSIDER}', '${WS2}', 'admin');
  `);
  await db.exec(migration);
});

describe("0309 crm_extraction_*", () => {
  it("é idempotente", async () => {
    await expect(db.exec(migration)).resolves.toBeDefined();
  });

  it("isolamento: cada membro só lê as sugestões do seu workspace", async () => {
    await insertSuggestion(WS, CONV);
    await insertSuggestion(WS2, CONV2);
    const mine = await asUser(MEMBER, () =>
      db.query<{ workspace_id: string }>(
        `SELECT workspace_id FROM public.crm_extraction_suggestions`,
      ),
    );
    expect(mine.rows.map((r) => r.workspace_id)).toEqual([WS]);
    const other = await asUser(OUTSIDER, () =>
      db.query<{ workspace_id: string }>(
        `SELECT workspace_id FROM public.crm_extraction_suggestions`,
      ),
    );
    expect(other.rows.map((r) => r.workspace_id)).toEqual([WS2]);
  });

  it("o browser não escreve nem decide sugestões (só a função, com service role)", async () => {
    const { rows } = await insertSuggestion(WS, CONV);
    await expect(
      asUser(MEMBER, () => insertSuggestion(WS, CONV, "company:outra")),
    ).rejects.toThrow(/permission denied/);
    await expect(
      asUser(MEMBER, () =>
        db.query(
          `UPDATE public.crm_extraction_suggestions SET status = 'accepted' WHERE id = $1`,
          [rows[0]!.id],
        ),
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      asUser(MEMBER, () =>
        db.query(
          `DELETE FROM public.crm_extraction_suggestions WHERE id = $1`,
          [rows[0]!.id],
        ),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("repetir a análise não cria uma segunda sugestão pendente igual; depois de decidida pode voltar a ser proposta", async () => {
    const { rows } = await insertSuggestion(WS, CONV);
    await expect(insertSuggestion(WS, CONV)).rejects.toThrow(/duplicate key/);
    await db.query(
      `UPDATE public.crm_extraction_suggestions SET status = 'rejected' WHERE id = $1`,
      [rows[0]!.id],
    );
    await expect(insertSuggestion(WS, CONV)).resolves.toBeDefined();
  });

  it("recusa tipos, ações e confiança fora das regras", async () => {
    await expect(
      db.query(
        `INSERT INTO public.crm_extraction_suggestions (workspace_id, conversation_id, source_message_ids, source, kind, action, confidence, reason, dedupe_key)
       VALUES ($1, $2, '{}', '{}', 'lead', 'create', 0.5, 'x', 'k')`,
        [WS, CONV],
      ),
    ).rejects.toThrow(/kind_check/);
    await expect(
      db.query(
        `INSERT INTO public.crm_extraction_suggestions (workspace_id, conversation_id, source_message_ids, source, kind, action, confidence, reason, dedupe_key)
       VALUES ($1, $2, '{}', '{}', 'company', 'create', 1.5, 'x', 'k')`,
        [WS, CONV],
      ),
    ).rejects.toThrow(/confidence_check/);
  });

  it("definições: desligadas por omissão, só gestores do próprio workspace alteram", async () => {
    await asUser(MANAGER, () =>
      db.query(
        `INSERT INTO public.crm_extraction_settings (workspace_id, enabled) VALUES ($1, true)`,
        [WS],
      ),
    );
    const row = await db.query<{
      enabled: boolean;
      include_groups: boolean;
      entity_types: string[];
    }>(
      `SELECT enabled, include_groups, entity_types FROM public.crm_extraction_settings`,
    );
    expect(row.rows[0]!.enabled).toBe(true);
    expect(row.rows[0]!.entity_types).toEqual([
      "company",
      "contact",
      "opportunity",
      "task",
    ]);

    const upd = await asUser(MEMBER, () =>
      db.query(
        `UPDATE public.crm_extraction_settings SET enabled = false WHERE workspace_id = $1`,
        [WS],
      ),
    );
    expect(upd.affectedRows).toBe(0);
    await expect(
      asUser(OUTSIDER, () =>
        db
          .query(
            `INSERT INTO public.crm_extraction_settings (workspace_id, enabled) VALUES ($1, true)`,
            [WS2],
          )
          .then(() =>
            db.query(
              `INSERT INTO public.crm_extraction_settings (workspace_id, enabled) VALUES ($1, true) ON CONFLICT (workspace_id) DO UPDATE SET enabled = true`,
              [WS],
            ),
          ),
      ),
    ).rejects.toThrow(/row-level security/);
    const seen = await asUser(OUTSIDER, () =>
      db.query<{ workspace_id: string }>(
        `SELECT workspace_id FROM public.crm_extraction_settings`,
      ),
    );
    expect(seen.rows.map((r) => r.workspace_id)).toEqual([WS2]);
  });
});
