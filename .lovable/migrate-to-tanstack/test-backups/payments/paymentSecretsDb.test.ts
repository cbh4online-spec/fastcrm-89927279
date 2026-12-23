import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

// Migração 0251 em Postgres isolado (PGlite), sem tocar em nenhuma base real.
const m0251 = readFileSync(
  resolve(__dirname, "../../../drizzle/migrations/0251_payment_secrets_server_only.sql"),
  "utf8",
);

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ADMIN = "11111111-1111-4111-8111-111111111111";
const MEMBER = "22222222-2222-4222-8222-222222222222";
const OTHER_ADMIN = "33333333-3333-4333-8333-333333333333";

const MB_KEY = "MBKEY-SECRET-ABCD-1234";
const SK = "sk_live_51Hsecretvalue9876";
const APK = "a".repeat(32) + "beef";

let db: PGlite;

async function as<T>(user: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec(user ? `SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub', '${user}', false);` : `SET ROLE anon;`);
  try {
    return await fn();
  } finally {
    await db.exec(`RESET ROLE; SELECT set_config('request.jwt.claim.sub', '', false);`);
  }
}

const adminPolicy = (t: string) => `EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = ${t}.workspace_id
  AND wm.user_id = auth.uid() AND wm.role IN ('owner','admin')) OR public.is_super_admin(auth.uid())`;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO anon, authenticated;
    GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
    CREATE TABLE public.workspace_members (workspace_id uuid, user_id uuid, role text);
    CREATE FUNCTION public.is_super_admin(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
    CREATE TABLE public.ifthenpay_settings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL UNIQUE,
      is_active boolean NOT NULL DEFAULT false, test_mode boolean NOT NULL DEFAULT true,
      mb_entidade text, mb_subentidade text, mb_key text, mbway_key text, cc_key text, payshop_key text, pix_key text,
      anti_phishing_key text NOT NULL DEFAULT md5(random()::text),
      enabled_methods text[] NOT NULL DEFAULT ARRAY['multibanco','mbway'],
      expiry_days integer NOT NULL DEFAULT 3,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      extra_prod_column text);
    CREATE TABLE public.workspace_stripe_config (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL UNIQUE,
      stripe_account_id text, stripe_secret_key_encrypted text, stripe_webhook_secret_encrypted text,
      stripe_publishable_key text, is_active boolean DEFAULT false, test_mode boolean DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      store_webhook_secret_encrypted text);
    CREATE TABLE public.ifthenpay_payments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, metadata jsonb NOT NULL DEFAULT '{}');
    CREATE TABLE public.ifthenpay_callback_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, query_params jsonb NOT NULL DEFAULT '{}');
    GRANT USAGE ON SCHEMA public TO anon, authenticated;
    GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
    ALTER TABLE public.ifthenpay_settings ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.workspace_stripe_config ENABLE ROW LEVEL SECURITY;
    CREATE POLICY s_sel ON public.ifthenpay_settings FOR SELECT USING (${adminPolicy("ifthenpay_settings")});
    CREATE POLICY s_ins ON public.ifthenpay_settings FOR INSERT WITH CHECK (${adminPolicy("ifthenpay_settings")});
    CREATE POLICY s_upd ON public.ifthenpay_settings FOR UPDATE USING (${adminPolicy("ifthenpay_settings")});
    CREATE POLICY c_sel ON public.workspace_stripe_config FOR SELECT USING (${adminPolicy("workspace_stripe_config")});
    CREATE POLICY c_ins ON public.workspace_stripe_config FOR INSERT WITH CHECK (${adminPolicy("workspace_stripe_config")});
    CREATE POLICY c_upd ON public.workspace_stripe_config FOR UPDATE USING (${adminPolicy("workspace_stripe_config")});
  `);
  await db.query(`INSERT INTO public.workspace_members VALUES ($1,$2,'owner'),($1,$3,'member'),($4,$5,'admin')`, [WS, ADMIN, MEMBER, WS2, OTHER_ADMIN]);
  await db.query(`INSERT INTO public.ifthenpay_settings(workspace_id, mb_key, anti_phishing_key, mb_entidade) VALUES ($1,$2,$3,'11604'),($4,'OTHER-WS-KEY-000000',$3,'99999')`, [WS, MB_KEY, APK, WS2]);
  await db.query(`INSERT INTO public.workspace_stripe_config(workspace_id, stripe_secret_key_encrypted, stripe_publishable_key, is_active) VALUES ($1,$2,'pk_live_x',true)`, [WS, SK]);
  await db.query(`INSERT INTO public.ifthenpay_callback_logs(workspace_id, query_params) VALUES ($1, $2)`, [WS, JSON.stringify({ key: APK, orderId: "LV1" })]);
  await db.query(`INSERT INTO public.ifthenpay_payments(workspace_id, metadata) VALUES ($1, $2)`, [WS, JSON.stringify({ key: APK, amount: "10.00" })]);
  await db.exec(m0251);
});

describe("0251 — credenciais de pagamento só no servidor", () => {
  it("o admin já não consegue ler as chaves Ifthenpay nem os segredos Stripe", async () => {
    await as(ADMIN, async () => {
      await expect(db.query(`SELECT mb_key FROM public.ifthenpay_settings`)).rejects.toThrow(/permission denied/);
      await expect(db.query(`SELECT anti_phishing_key FROM public.ifthenpay_settings`)).rejects.toThrow(/permission denied/);
      await expect(db.query(`SELECT * FROM public.ifthenpay_settings`)).rejects.toThrow(/permission denied/);
      await expect(db.query(`SELECT stripe_secret_key_encrypted FROM public.workspace_stripe_config`)).rejects.toThrow(/permission denied/);
      await expect(db.query(`SELECT store_webhook_secret_encrypted FROM public.workspace_stripe_config`)).rejects.toThrow(/permission denied/);
    });
  });

  it("continua a ler as colunas não secretas (incluindo colunas que só existam em produção), com RLS", async () => {
    const rows = await as(ADMIN, () =>
      db.query<{ mb_entidade: string }>(`SELECT id, workspace_id, is_active, mb_entidade, enabled_methods, expiry_days, extra_prod_column FROM public.ifthenpay_settings`),
    );
    expect(rows.rows.map((r) => r.mb_entidade)).toEqual(["11604"]); // nunca a outra loja
    const stripe = await as(ADMIN, () => db.query(`SELECT id, stripe_publishable_key, is_active FROM public.workspace_stripe_config`));
    expect(stripe.rows).toHaveLength(1);
  });

  it("o admin continua a poder gravar chaves (só escrita), mas não a anti-phishing", async () => {
    await as(ADMIN, async () => {
      await db.query(`UPDATE public.ifthenpay_settings SET mb_key = 'NEW-MB-KEY-0000-9999' WHERE workspace_id = $1`, [WS]);
      await db.query(`UPDATE public.workspace_stripe_config SET stripe_secret_key_encrypted = 'sk_live_new_secret_5555' WHERE workspace_id = $1`, [WS]);
      await expect(
        db.query(`UPDATE public.ifthenpay_settings SET anti_phishing_key = 'weak' WHERE workspace_id = $1`, [WS]),
      ).rejects.toThrow(/permission denied/);
    });
    const r = await db.query<{ mb_key: string }>(`SELECT mb_key FROM public.ifthenpay_settings WHERE workspace_id = $1`, [WS]);
    expect(r.rows[0].mb_key).toBe("NEW-MB-KEY-0000-9999");
  });

  it("payment_credentials_status devolve só configurado + últimos 4 caracteres", async () => {
    const r = await as(ADMIN, () => db.query<{ s: Record<string, Record<string, { configured: boolean; hint: string | null }>> }>(`SELECT public.payment_credentials_status($1) AS s`, [WS]));
    const s = r.rows[0].s;
    expect(s.ifthenpay.mb_key).toEqual({ configured: true, hint: "••••1234" });
    expect(s.ifthenpay.mbway_key).toEqual({ configured: false, hint: null });
    expect(s.ifthenpay.anti_phishing_key).toEqual({ configured: true, hint: "••••beef" });
    expect(s.stripe.secret_key).toEqual({ configured: true, hint: "••••9876" });
    expect(s.stripe.store_webhook_secret.configured).toBe(false);
    const text = JSON.stringify(s);
    expect(text).not.toContain(MB_KEY);
    expect(text).not.toContain(SK);
    expect(text).not.toContain(APK);
  });

  it("membros sem papel de admin, admins de outra loja e anónimos não veem o estado", async () => {
    await expect(as(MEMBER, () => db.query(`SELECT public.payment_credentials_status($1)`, [WS]))).rejects.toThrow(/Sem permissão/);
    await expect(as(OTHER_ADMIN, () => db.query(`SELECT public.payment_credentials_status($1)`, [WS]))).rejects.toThrow(/Sem permissão/);
    await expect(as(null, () => db.query(`SELECT public.payment_credentials_status($1)`, [WS]))).rejects.toThrow(/permission denied/);
  });

  it("a nova chave anti-phishing é gerada no servidor, só para a própria loja", async () => {
    const r = await as(ADMIN, () => db.query<{ k: string }>(`SELECT public.ifthenpay_rotate_anti_phishing_key($1) AS k`, [WS]));
    const key = r.rows[0].k;
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).not.toBe(APK);
    const stored = await db.query<{ ws: string; k: string }>(`SELECT workspace_id::text AS ws, anti_phishing_key AS k FROM public.ifthenpay_settings ORDER BY ws`);
    expect(stored.rows).toEqual([{ ws: WS, k: key }, { ws: WS2, k: APK }]);
    await expect(as(OTHER_ADMIN, () => db.query(`SELECT public.ifthenpay_rotate_anti_phishing_key($1)`, [WS]))).rejects.toThrow(/Sem permissão/);
    await expect(as(MEMBER, () => db.query(`SELECT public.ifthenpay_rotate_anti_phishing_key($1)`, [WS]))).rejects.toThrow(/Sem permissão/);
  });

  it("remove a chave anti-phishing dos registos de callback e da metadata, mantendo o resto", async () => {
    const logs = await db.query<{ q: unknown }>(`SELECT query_params AS q FROM public.ifthenpay_callback_logs`);
    expect(logs.rows[0].q).toEqual({ orderId: "LV1" });
    const pays = await db.query<{ m: unknown }>(`SELECT metadata AS m FROM public.ifthenpay_payments`);
    expect(pays.rows[0].m).toEqual({ amount: "10.00" });
  });

  it("é idempotente", async () => {
    await db.exec(m0251);
    await expect(as(ADMIN, () => db.query(`SELECT mb_key FROM public.ifthenpay_settings`))).rejects.toThrow(/permission denied/);
    const r = await as(ADMIN, () => db.query(`SELECT mb_entidade FROM public.ifthenpay_settings`));
    expect(r.rows).toHaveLength(1);
  });
});
