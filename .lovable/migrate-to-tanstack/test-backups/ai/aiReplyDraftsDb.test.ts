import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

// Migração 0245 (ai_reply_drafts) em Postgres isolado (PGlite), sem tocar em nenhuma base real.

const migration = readFileSync(resolve(__dirname, "../../../drizzle/migrations/0245_ai_reply_drafts.sql"), "utf8");

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const CONV = "c0000000-0000-4000-8000-000000000001";
const CONV2 = "c0000000-0000-4000-8000-000000000002";
const GRP = "90000000-0000-4000-8000-000000000001";
const MEMBER = "11111111-1111-4111-8111-111111111111";
const OUTSIDER = "22222222-2222-4222-8222-222222222222";

let db: PGlite;

const insertDraft = (conv: string | null, body = "Olá!", ws = WS, group: string | null = null) =>
  db.query<{ id: string }>(
    `INSERT INTO public.ai_reply_drafts(workspace_id, channel, source, conversation_id, group_id, body)
     VALUES ($1, $2, 'autopilot', $3, $4, $5) RETURNING id`,
    [ws, group ? "telegram" : "whatsapp", conv, group, body],
  );

const statusOf = async (id: string) =>
  (await db.query<{ status: string }>(`SELECT status FROM public.ai_reply_drafts WHERE id = $1`, [id])).rows[0].status;

async function asUser<T>(uid: string, fn: () => Promise<T>): Promise<T> {
  await db.exec(`SET ROLE authenticated; SELECT set_config('test.uid', '${uid}', false);`);
  try { return await fn(); } finally { await db.exec(`RESET ROLE;`); }
}

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO authenticated, service_role;
    CREATE TABLE public.workspaces (id uuid PRIMARY KEY);
    CREATE TABLE public.conversations (id uuid PRIMARY KEY, workspace_id uuid NOT NULL);
    CREATE TABLE public.groups (id uuid PRIMARY KEY, workspace_id uuid NOT NULL);
    CREATE TABLE public.members (user_id uuid, workspace_id uuid);
    CREATE FUNCTION public.is_workspace_member(_u uuid, _w uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.members WHERE user_id = _u AND workspace_id = _w) $$;
    CREATE FUNCTION public.is_super_admin(_u uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
    INSERT INTO public.workspaces VALUES ('${WS}'), ('${WS2}');
    INSERT INTO public.conversations VALUES ('${CONV}', '${WS}'), ('${CONV2}', '${WS2}');
    INSERT INTO public.groups VALUES ('${GRP}', '${WS}');
    INSERT INTO public.members VALUES ('${MEMBER}', '${WS}');
  `);
  await db.exec(migration);
});

describe("0245 ai_reply_drafts", () => {
  it("é idempotente", async () => {
    await expect(db.exec(migration)).resolves.toBeDefined();
  });

  it("um rascunho novo substitui o pendente da mesma conversa", async () => {
    const a = (await insertDraft(CONV, "Primeiro")).rows[0].id;
    const b = (await insertDraft(CONV, "Segundo")).rows[0].id;
    expect(await statusOf(a)).toBe("superseded");
    expect(await statusOf(b)).toBe("pending");
    const g1 = (await insertDraft(null, "Grupo 1", WS, GRP)).rows[0].id;
    const g2 = (await insertDraft(null, "Grupo 2", WS, GRP)).rows[0].id;
    expect(await statusOf(g1)).toBe("superseded");
    expect(await statusOf(b)).toBe("pending"); // outro destino não é afetado
    expect(await statusOf(g2)).toBe("pending");
  });

  it("recusa conversa de outro workspace, texto vazio e destino em falta", async () => {
    await expect(insertDraft(CONV2, "x", WS)).rejects.toThrow(/Conversation not in workspace/);
    await expect(insertDraft(CONV, "   ")).rejects.toThrow();
    await expect(insertDraft(null)).rejects.toThrow(/ai_reply_drafts_target/);
  });

  it("aceita mensagens fixas (source fixed) e recusa origens desconhecidas", async () => {
    await expect(db.query(`INSERT INTO public.ai_reply_drafts(workspace_id, channel, source, conversation_id, body) VALUES ($1, 'whatsapp', 'fixed', $2, 'Fora de horas')`, [WS, CONV])).resolves.toBeDefined();
    await expect(db.query(`INSERT INTO public.ai_reply_drafts(workspace_id, channel, source, conversation_id, body) VALUES ($1, 'whatsapp', 'bot', $2, 'x')`, [WS, CONV])).rejects.toThrow();
  });

  it("estado inicial é sempre pending", async () => {
    const r = await db.query<{ status: string }>(
      `INSERT INTO public.ai_reply_drafts(workspace_id, channel, source, conversation_id, body, status)
       VALUES ($1, 'whatsapp', 'autopilot', $2, 'x', 'used') RETURNING status`, [WS, CONV]);
    expect(r.rows[0].status).toBe("pending");
  });

  it("membro lê e marca como usado (fica registado quem); depois fica fechado", async () => {
    const id = (await insertDraft(CONV)).rows[0].id;
    const rows = await asUser(MEMBER, () => db.query(`SELECT id FROM public.ai_reply_drafts`));
    expect(rows.rows).toHaveLength(1);
    await asUser(MEMBER, () => db.query(`UPDATE public.ai_reply_drafts SET status = 'used' WHERE id = $1`, [id]));
    const r = await db.query<{ status: string; reviewed_by: string }>(`SELECT status, reviewed_by FROM public.ai_reply_drafts WHERE id = $1`, [id]);
    expect(r.rows[0]).toEqual({ status: "used", reviewed_by: MEMBER });
    await expect(db.query(`UPDATE public.ai_reply_drafts SET status = 'discarded' WHERE id = $1`, [id])).rejects.toThrow(/already reviewed/);
  });

  it("membro não pode mudar o texto nem criar rascunhos", async () => {
    const id = (await insertDraft(CONV)).rows[0].id;
    await expect(asUser(MEMBER, () => db.query(`UPDATE public.ai_reply_drafts SET body = 'outro' WHERE id = $1`, [id]))).rejects.toThrow(/permission denied/);
    await expect(asUser(MEMBER, () => insertDraft(CONV))).rejects.toThrow(/permission denied/);
  });

  it("membro não pode repor um rascunho como pendente", async () => {
    const id = (await insertDraft(CONV)).rows[0].id;
    await expect(asUser(MEMBER, () => db.query(`UPDATE public.ai_reply_drafts SET status = 'superseded' WHERE id = $1`, [id]))).rejects.toThrow();
    expect(await statusOf(id)).toBe("pending");
  });

  it("quem não é membro não vê nem altera", async () => {
    const id = (await insertDraft(CONV)).rows[0].id;
    const rows = await asUser(OUTSIDER, () => db.query(`SELECT id FROM public.ai_reply_drafts`));
    expect(rows.rows).toHaveLength(0);
    await asUser(OUTSIDER, () => db.query(`UPDATE public.ai_reply_drafts SET status = 'discarded' WHERE id = $1`, [id]));
    expect(await statusOf(id)).toBe("pending");
  });

  it("anon não tem acesso", async () => {
    await insertDraft(CONV);
    await db.exec(`SET ROLE anon;`);
    await expect(db.query(`SELECT id FROM public.ai_reply_drafts`)).rejects.toThrow(/permission denied/);
    await db.exec(`RESET ROLE;`);
  });
});
