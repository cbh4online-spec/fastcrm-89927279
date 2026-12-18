import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

// store_settings: política antiga (20260209125621) vs 0248, em Postgres isolado (PGlite).
// Reproduz a gravação de Definições da Loja (useUpsertStoreSettings = INSERT … ON CONFLICT DO UPDATE … RETURNING).

const migration = readFileSync(
  resolve(__dirname, "../../../drizzle/migrations/0248_store_settings_write_policies.sql"),
  "utf8",
);

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"; // loja a gravar
const WS2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"; // outro workspace
const MEMBER = "11111111-1111-4111-8111-111111111111"; // membro de WS
const OUTSIDER = "22222222-2222-4222-8222-222222222222"; // membro só de WS2
const SUPER = "33333333-3333-4333-8333-333333333333"; // super admin, não membro de WS

let db: PGlite;

const OLD_POLICY = `
  CREATE POLICY "Workspace members can manage store settings" ON public.store_settings FOR ALL
  USING (EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = store_settings.workspace_id AND wm.user_id = auth.uid()));`;

async function as<T>(uid: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec(`SET ROLE ${uid ? "authenticated" : "anon"}; SELECT set_config('test.uid', '${uid ?? ""}', false);`);
  try {
    return await fn();
  } finally {
    await db.exec(`RESET ROLE;`);
  }
}

const upsert = (ws: string, showCategories: boolean) =>
  db.query<{ workspace_id: string; show_categories: boolean }>(
    `INSERT INTO public.store_settings(workspace_id, store_name, show_categories) VALUES ($1, 'Loja', $2)
     ON CONFLICT (workspace_id) DO UPDATE SET store_name = EXCLUDED.store_name, show_categories = EXCLUDED.show_categories, updated_at = now()
     RETURNING workspace_id, show_categories`,
    [ws, showCategories],
  );

const stored = async (ws: string) =>
  (await db.query<{ show_categories: boolean }>(`SELECT show_categories FROM public.store_settings WHERE workspace_id = $1`, [ws]))
    .rows[0]?.show_categories;

async function setup(policy: "old" | "new", withExistingRow = true) {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO anon, authenticated;
    CREATE TABLE public.workspace_members (user_id uuid, workspace_id uuid, role text);
    CREATE TABLE public.super_admins (user_id uuid);
    CREATE FUNCTION public.is_workspace_member(_u uuid, _w uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.workspace_members WHERE user_id = _u AND workspace_id = _w) $$;
    CREATE FUNCTION public.is_super_admin(_u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.super_admins WHERE user_id = _u) $$;
    CREATE TABLE public.store_settings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL UNIQUE, store_name text,
      show_categories boolean DEFAULT true, updated_at timestamptz DEFAULT now());
    ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_settings TO authenticated;
    GRANT SELECT ON public.workspace_members TO authenticated;
    INSERT INTO public.workspace_members VALUES ('${MEMBER}', '${WS}', 'owner'), ('${OUTSIDER}', '${WS2}', 'owner');
    INSERT INTO public.super_admins VALUES ('${SUPER}');
  `);
  if (withExistingRow) await db.exec(`INSERT INTO public.store_settings(workspace_id, store_name) VALUES ('${WS}', 'Loja'), ('${WS2}', 'Outra');`);
  await db.exec(policy === "old" ? OLD_POLICY : OLD_POLICY + migration);
}

describe("store_settings RLS — política antiga (evidência do erro)", () => {
  beforeEach(() => setup("old"));

  it("membro grava; super admin que não é membro recebe o erro reportado", async () => {
    await expect(as(MEMBER, () => upsert(WS, false))).resolves.toBeDefined();
    await expect(as(SUPER, () => upsert(WS, true))).rejects.toThrow(
      /new row violates row-level security policy for table "store_settings"/,
    );
  });
});

describe("store_settings RLS — 0248", () => {
  beforeEach(() => setup("new"));

  it("é idempotente", async () => {
    await expect(db.exec(migration)).resolves.toBeDefined();
  });

  it("membro autorizado guarda (linha existente) e lê a linha devolvida", async () => {
    const r = await as(MEMBER, () => upsert(WS, false));
    expect(r.rows).toEqual([{ workspace_id: WS, show_categories: false }]);
    expect(await stored(WS)).toBe(false);
  });

  it("membro autorizado cria a linha quando ainda não existe", async () => {
    await setup("new", false);
    await expect(as(MEMBER, () => upsert(WS, false))).resolves.toBeDefined();
    expect(await stored(WS)).toBe(false);
  });

  it("super admin guarda num workspace de que não é membro", async () => {
    await expect(as(SUPER, () => upsert(WS, false))).resolves.toBeDefined();
    expect(await stored(WS)).toBe(false);
  });

  it("outro workspace continua bloqueado: não grava, não lê e não move a linha", async () => {
    await expect(as(OUTSIDER, () => upsert(WS, false))).rejects.toThrow(/row-level security/);
    expect(await stored(WS)).toBe(true);
    const seen = await as(OUTSIDER, () => db.query(`SELECT workspace_id FROM public.store_settings`));
    expect(seen.rows).toEqual([{ workspace_id: WS2 }]);
    const upd = await as(OUTSIDER, () =>
      db.query(`UPDATE public.store_settings SET show_categories = false WHERE workspace_id = $1`, [WS]),
    );
    expect(upd.affectedRows).toBe(0);
    await expect(
      as(MEMBER, () => db.query(`UPDATE public.store_settings SET workspace_id = $1 WHERE workspace_id = $2`, [WS2, WS])),
    ).rejects.toThrow(/row-level security/);
    const del = await as(OUTSIDER, () => db.query(`DELETE FROM public.store_settings WHERE workspace_id = $1`, [WS]));
    expect(del.affectedRows).toBe(0);
  });

  it("visitante anónimo não escreve diretamente", async () => {
    await expect(as(null, () => upsert(WS, false))).rejects.toThrow(/permission denied|row-level security/);
  });
});
