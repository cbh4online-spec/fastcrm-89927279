import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

// Migração 0247 em Postgres isolado (PGlite), sem tocar em nenhuma base real.
const migration = readFileSync(resolve(__dirname, "../../../drizzle/migrations/0247_store_template_configs.sql"), "utf8");

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const MEMBER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const ADMIN = "33333333-3333-4333-8333-333333333333";

let db: PGlite;

const furniture = JSON.stringify({ version: 1, template: "furniture" });
const classic = JSON.stringify({ version: 1, template: "classic" });

/** Corre SQL como utilizador autenticado (RLS ativa) ou anónimo. */
async function as<T = Record<string, unknown>>(uid: string | null, sql: string, params: unknown[] = []) {
  await db.exec(`RESET ROLE; SELECT set_config('test.uid', '${uid ?? ""}', false); SET ROLE ${uid ? "authenticated" : "anon"};`);
  try {
    return await db.query<T>(sql, params);
  } finally {
    await db.exec("RESET ROLE;");
  }
}
const asSuper = (sql: string, params: unknown[] = []) => db.query(sql, params);

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    GRANT USAGE ON SCHEMA public TO anon, authenticated;
    CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO anon, authenticated;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
    CREATE TABLE public.workspaces (id uuid PRIMARY KEY, name text);
    CREATE TABLE public.workspace_members (user_id uuid, workspace_id uuid);
    CREATE TABLE public.super_admins (user_id uuid);
    CREATE FUNCTION public.get_user_workspace_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid() $$;
    CREATE FUNCTION public.is_super_admin(_u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.super_admins WHERE user_id = _u) $$;
    CREATE FUNCTION public.can_manage_workspace(_u uuid, _w uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT public.is_super_admin(_u) OR EXISTS (SELECT 1 FROM public.workspace_members WHERE user_id = _u AND workspace_id = _w) $$;
    GRANT EXECUTE ON FUNCTION public.get_user_workspace_ids(), public.is_super_admin(uuid), public.can_manage_workspace(uuid, uuid) TO authenticated;
    INSERT INTO public.workspaces VALUES ('${WS}', 'Loja A'), ('${WS2}', 'Loja B');
    INSERT INTO public.workspace_members VALUES ('${MEMBER}', '${WS}'), ('${OTHER}', '${WS2}');
    INSERT INTO public.super_admins VALUES ('${ADMIN}');
  `);
  await db.exec(migration);
});

describe("0247 templates da loja: rascunho, publicação e isolamento", () => {
  it("é idempotente", async () => {
    await expect(db.exec(migration)).resolves.toBeDefined();
  });

  it("membro guarda rascunho; não consegue escrever a versão publicada diretamente", async () => {
    await as(MEMBER, `INSERT INTO public.store_template_configs (workspace_id, draft) VALUES ($1, $2::jsonb)`, [WS, furniture]);
    await expect(
      as(MEMBER, `UPDATE public.store_template_configs SET published = draft WHERE workspace_id = $1`, [WS]),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as(MEMBER, `INSERT INTO public.store_template_configs (workspace_id, draft, published) VALUES ($1, '{}', '{}')`, [WS2]),
    ).rejects.toThrow(/permission denied/);
    const r = await asSuper(`SELECT draft->>'template' AS t, published, draft_updated_by FROM public.store_template_configs`);
    expect(r.rows).toEqual([{ t: "furniture", published: null, draft_updated_by: MEMBER }]);
  });

  it("guardar o rascunho nunca altera a versão publicada", async () => {
    await as(MEMBER, `INSERT INTO public.store_template_configs (workspace_id, draft) VALUES ($1, $2::jsonb)`, [WS, furniture]);
    const at = (await as<{ at: string }>(MEMBER, `SELECT public.publish_store_template($1, NULL)::text AS at`, [WS])).rows[0].at;
    await as(MEMBER, `UPDATE public.store_template_configs SET draft = $2::jsonb WHERE workspace_id = $1`, [WS, classic]);
    const r = await asSuper(`SELECT draft->>'template' AS d, published->>'template' AS p, published_at::text AS at FROM public.store_template_configs`);
    expect(r.rows).toEqual([{ d: "classic", p: "furniture", at }]);
  });

  it("publicar exige a versão vista: recusa substituir uma publicação que mudou entretanto", async () => {
    await as(MEMBER, `INSERT INTO public.store_template_configs (workspace_id, draft) VALUES ($1, $2::jsonb)`, [WS, furniture]);
    await expect(as(MEMBER, `SELECT public.publish_store_template($1, now())`, [WS])).rejects.toThrow(/mudou entretanto/);
    const first = (await as<{ at: string }>(MEMBER, `SELECT public.publish_store_template($1, NULL)::text AS at`, [WS])).rows[0].at;
    // Outro separador ainda com a versão «nunca publicado»: recusado
    await expect(as(MEMBER, `SELECT public.publish_store_template($1, NULL)`, [WS])).rejects.toThrow(/mudou entretanto/);
    // Com a versão certa: publica
    await as(MEMBER, `UPDATE public.store_template_configs SET draft = $2::jsonb WHERE workspace_id = $1`, [WS, classic]);
    await as(MEMBER, `SELECT public.publish_store_template($1, $2::timestamptz)`, [WS, first]);
    const r = await asSuper(`SELECT published->>'template' AS p, published_by FROM public.store_template_configs`);
    expect(r.rows).toEqual([{ p: "classic", published_by: MEMBER }]);
  });

  it("sem rascunho não publica", async () => {
    await expect(as(MEMBER, `SELECT public.publish_store_template($1, NULL)`, [WS])).rejects.toThrow(/rascunho/);
  });

  it("isolamento: membro de outro workspace não lê, não escreve e não publica", async () => {
    await as(MEMBER, `INSERT INTO public.store_template_configs (workspace_id, draft) VALUES ($1, $2::jsonb)`, [WS, furniture]);
    expect((await as(OTHER, `SELECT * FROM public.store_template_configs`)).rows).toEqual([]);
    await as(OTHER, `UPDATE public.store_template_configs SET draft = '{}'::jsonb WHERE workspace_id = $1`, [WS]);
    expect((await asSuper(`SELECT draft->>'template' AS t FROM public.store_template_configs`)).rows).toEqual([{ t: "furniture" }]);
    await expect(
      as(OTHER, `INSERT INTO public.store_template_configs (workspace_id, draft) VALUES ($1, '{}')`, [WS]),
    ).rejects.toThrow(/row-level security|duplicate key/);
    await expect(as(OTHER, `SELECT public.publish_store_template($1, NULL)`, [WS])).rejects.toThrow(/Sem permissão/);
    await expect(as(OTHER, `DELETE FROM public.store_template_configs WHERE workspace_id = $1`, [WS])).rejects.toThrow(/permission denied/);
  });

  it("super admin publica mesmo sem ser membro", async () => {
    await as(ADMIN, `INSERT INTO public.store_template_configs (workspace_id, draft) VALUES ($1, $2::jsonb)`, [WS2, furniture]);
    await as(ADMIN, `SELECT public.publish_store_template($1, NULL)`, [WS2]);
    expect((await asSuper(`SELECT published->>'template' AS p FROM public.store_template_configs`)).rows).toEqual([{ p: "furniture" }]);
  });

  it("loja pública (anónimo): só a versão publicada do workspace pedido, nunca o rascunho nem a tabela", async () => {
    await as(MEMBER, `INSERT INTO public.store_template_configs (workspace_id, draft) VALUES ($1, $2::jsonb)`, [WS, furniture]);
    const get = (ws: string) => as<{ t: unknown }>(null, `SELECT public.get_public_store_template($1) AS t`, [ws]);
    expect((await get(WS)).rows[0].t).toBeNull();
    await as(MEMBER, `SELECT public.publish_store_template($1, NULL)`, [WS]);
    await as(MEMBER, `UPDATE public.store_template_configs SET draft = $2::jsonb WHERE workspace_id = $1`, [WS, classic]);
    expect(((await get(WS)).rows[0].t as { template: string }).template).toBe("furniture");
    expect((await get(WS2)).rows[0].t).toBeNull();
    await expect(as(null, `SELECT * FROM public.store_template_configs`)).rejects.toThrow(/permission denied/);
    await expect(as(null, `SELECT public.publish_store_template($1, NULL)`, [WS])).rejects.toThrow(/permission denied/);
  });

  it("rejeita rascunhos que não são objeto", async () => {
    await expect(
      as(MEMBER, `INSERT INTO public.store_template_configs (workspace_id, draft) VALUES ($1, '[]'::jsonb)`, [WS]),
    ).rejects.toThrow(/draft_object/);
  });
});
