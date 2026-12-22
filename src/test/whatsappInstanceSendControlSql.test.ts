import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

// Corre o SQL real do controlo de envios por número numa base isolada (sem dados reais).
const MIGRATION = "supabase/migrations/20261222110000_whatsapp_instance_send_control.sql";
const PANEL_MIGRATION = "supabase/migrations/20261222113000_whatsapp_send_preview_health.sql";
const RELEASE_MIGRATION = "supabase/migrations/20261222120000_sequence_auto_release.sql";
const AUTO_MIGRATION = "supabase/migrations/20261222130000_whatsapp_send_auto_pause_ramp.sql";
const REVIEW_MIGRATION = "drizzle/migrations/0299_whatsapp_pause_review_safety.sql";
const rollbackOf = (path: string) => {
  const text = readFileSync(path, "utf8");
  return text.slice(text.indexOf("-- REVERSÃO")).split("\n").filter((line) => line.startsWith("-- DROP")).map((line) => line.replace(/^-- /, "")).join("\n");
};
const hub = "00000000-0000-4000-8000-0000000000a1"; // partilha o número com `sister`
const sister = "00000000-0000-4000-8000-0000000000a2";
const other = "00000000-0000-4000-8000-0000000000a3"; // outro número
const admin = "00000000-0000-4000-8000-0000000000d1"; // dono do hub
const member = "00000000-0000-4000-8000-0000000000d2"; // membro do hub
const outsider = "00000000-0000-4000-8000-0000000000d3"; // membro só de `other`
let db: PGlite;

type Reserve = { state: string; kind?: string; reservation_id?: string; retry_at?: string | null; used?: number | null; limit?: number };
async function one<T>(sql: string, params: unknown[] = []): Promise<T> {
  const result = await db.query<{ r: T }>(sql, params);
  return result.rows[0]!.r;
}
const reserve = (ws: string, phone: string, origin = "manual", group = false) =>
  one<Reserve>("SELECT public.whatsapp_send_reserve($1, $2, $3, $4) AS r", [ws, phone, origin, group]);
async function count(table: string, where = "true") {
  return one<number>(`SELECT count(*)::int AS r FROM ${table} WHERE ${where}`);
}
/** A failed statement aborts the transaction, so failures run inside a savepoint. */
async function failure(sql: string, params: unknown[] = []): Promise<string> {
  await db.exec("SAVEPOINT attempt");
  try {
    await db.query(sql, params);
    await db.exec("RELEASE SAVEPOINT attempt");
    return "";
  } catch (e) {
    await db.exec("ROLLBACK TO SAVEPOINT attempt");
    return (e as Error).message;
  }
}
async function asUser(uid: string) {
  await db.query("SELECT set_config('test.uid', $1, true)", [uid]);
  await db.exec("SET LOCAL ROLE authenticated");
}
const asServer = () => db.exec("RESET ROLE");
/** Uma conversa com uma mensagem, há `ago` (intervalo SQL). */
async function message(ws: string, thread: string, direction: "inbound" | "outbound", ago: string) {
  const id = await one<string>(
    "INSERT INTO conversations (workspace_id, channel, external_thread_id) VALUES ($1, 'whatsapp', $2) RETURNING id AS r", [ws, thread]);
  await db.query(`INSERT INTO messages (conversation_id, direction, created_at) VALUES ($1, $2, now() - interval '${ago}')`, [id, direction]);
}
/** Gasta uma vaga de conversa nova no passado, para o intervalo entre envios não interferir. */
const pastNew = (ws: string, phone: string, ago = "10 minutes") =>
  db.query(`INSERT INTO whatsapp_instance_send_log (instance_key, workspace_id, phone_key, kind, origin, result, reserved_at)
            VALUES ('INST-A', $1, $2, 'new', 'test', 'sent', now() - interval '${ago}')`, [ws, phone]);
const setLimits = (sql: string) => db.exec(`INSERT INTO whatsapp_instance_send_policy (instance_key) VALUES ('INST-A') ON CONFLICT DO NOTHING;
  UPDATE whatsapp_instance_send_policy SET ${sql} WHERE instance_key = 'INST-A'`);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('test.uid', true), '')::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT coalesce(nullif(current_setting('test.role', true), ''), 'authenticated') $$;
    CREATE TABLE workspace_members (user_id uuid, workspace_id uuid, role text);
    CREATE TABLE whatsapp_zapi_connections (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid UNIQUE,
      instance_id text, instance_token text, created_at timestamptz DEFAULT now());
    CREATE TABLE conversations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, channel text,
      external_thread_id text, channel_metadata jsonb);
    CREATE TABLE messages (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conversation_id uuid, direction text,
      created_at timestamptz DEFAULT now(), delivered_at timestamptz, read_at timestamptz);
    CREATE TABLE admin_notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, user_id uuid,
      type text NOT NULL, title text NOT NULL, message text, metadata jsonb);
    CREATE TABLE whatsapp_optouts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, phone text, source text,
      created_at timestamptz DEFAULT now());
    CREATE TABLE sequence_message_log (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, status text,
      claimed_at timestamptz, send_mode text, channel text, scheduled_at timestamptz, claimed_by uuid, lead_id uuid,
      contact_id uuid, attempt_count integer DEFAULT 0, error_message text);
    CREATE TABLE leads (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, preferred_contact_phone text, phone text);
    CREATE TABLE contacts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, whatsapp_number text, phone text);
    CREATE TABLE whatsapp_scheduled_messages (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid,
      status text, scheduled_at timestamptz);
    CREATE TABLE activity_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, user_id uuid,
      table_name text NOT NULL, record_id uuid, action text NOT NULL, old_data jsonb, new_data jsonb, module text);
    CREATE FUNCTION get_user_workspace_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER
      AS $$ SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() $$;
    CREATE FUNCTION is_workspace_member(_user_id uuid, _workspace_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
      AS $$ SELECT EXISTS (SELECT 1 FROM workspace_members WHERE user_id = _user_id AND workspace_id = _workspace_id) $$;
    CREATE FUNCTION is_workspace_admin(_user_id uuid, _workspace_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
      AS $$ SELECT EXISTS (SELECT 1 FROM workspace_members WHERE user_id = _user_id AND workspace_id = _workspace_id AND role IN ('owner','admin')) $$;
    CREATE FUNCTION is_super_admin(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE AS 'SELECT false';
    INSERT INTO workspace_members VALUES ('${admin}', '${hub}', 'owner'), ('${member}', '${hub}', 'member'), ('${outsider}', '${other}', 'owner');
    INSERT INTO whatsapp_zapi_connections (workspace_id, instance_id, instance_token) VALUES
      ('${hub}', 'INST-A', 'secret-a'), ('${sister}', 'INST-A', 'secret-a'), ('${other}', 'INST-B', 'secret-b');
  `);
  await db.exec(readFileSync(MIGRATION, "utf8"));
  await db.exec(readFileSync(PANEL_MIGRATION, "utf8"));
  await db.exec(readFileSync(RELEASE_MIGRATION, "utf8"));
  await db.exec(readFileSync(AUTO_MIGRATION, "utf8"));
  await db.exec(readFileSync(REVIEW_MIGRATION, "utf8"));
});
afterAll(async () => { await db.close(); });
beforeEach(async () => { await db.exec("BEGIN"); });
afterEach(async () => { await db.exec("ROLLBACK"); });

describe("chave de telefone", () => {
  it("junta os formatos do mesmo número e recusa texto sem número", async () => {
    const keys = await one<string[]>(`SELECT array[wa_phone_key('912 000 001'), wa_phone_key('+351912000001'),
      wa_phone_key('00351 912000001'), wa_phone_key('351912000001'), wa_phone_key('+5511988887777')] AS r`);
    expect(keys).toEqual(["351912000001", "351912000001", "351912000001", "351912000001", "5511988887777"]);
    expect(await one<string | null>("SELECT wa_phone_key('abc') AS r")).toBeNull();
  });
});

describe("reserva", () => {
  it("valores iniciais: 10 conversas novas, 300 segundos, 7 dias, 20 seguimentos", async () => {
    const first = await reserve(hub, "912000001");
    expect(first).toMatchObject({ state: "allowed", kind: "new", used: 1, limit: 10 });
    const policy = await one<Record<string, number>>("SELECT to_jsonb(p) AS r FROM whatsapp_instance_send_policy p WHERE instance_key = 'INST-A'");
    expect(policy).toMatchObject({ new_daily_limit: 10, new_min_gap_seconds: 300, cold_gap_days: 7, followup_daily_limit: 20 });
  });

  it("com uma vaga, só a primeira reserva passa", async () => {
    await setLimits("new_daily_limit = 3");
    await pastNew(hub, "351912000010", "30 minutes");
    await pastNew(hub, "351912000011", "20 minutes");
    expect((await reserve(hub, "912000001")).state).toBe("allowed");
    const second = await reserve(hub, "912000002");
    expect(second).toMatchObject({ state: "daily_limit", kind: "new", used: 3, limit: 3 });
    expect(second.retry_at).toBeTruthy();
  });

  it("dois workspaces no mesmo número partilham o limite e o intervalo", async () => {
    expect((await reserve(hub, "912000001")).state).toBe("allowed");
    const waiting = await reserve(sister, "912000002");
    expect(waiting.state).toBe("wait");
    expect(new Date(waiting.retry_at!).getTime()).toBeGreaterThan(Date.now() + 200_000);
    await setLimits("new_daily_limit = 1");
    await db.exec("UPDATE whatsapp_instance_send_log SET reserved_at = now() - interval '10 minutes'");
    expect((await reserve(sister, "912000002")).state).toBe("daily_limit");
    // Um número diferente tem a sua própria contagem.
    expect((await reserve(other, "912000002")).state).toBe("allowed");
  });

  it("envios de ontem não contam para hoje", async () => {
    await setLimits("new_daily_limit = 1");
    await pastNew(hub, "351912000010", "25 hours");
    expect((await reserve(hub, "912000001")).state).toBe("allowed");
  });

  it("quem escreveu há 1 hora é sempre resposta, mesmo com limite atingido e pausa normal", async () => {
    await setLimits("new_daily_limit = 0, followup_daily_limit = 0, paused_until = 'infinity'");
    await message(sister, "351912000001", "inbound", "1 hour");
    expect(await reserve(hub, "+351 912 000 001")).toMatchObject({ state: "allowed", kind: "reply" });
    expect((await reserve(hub, "912000002")).state).toBe("paused");
    await setLimits("pause_blocks_replies = true, pause_reason = 'Número restringido'");
    expect(await reserve(hub, "912000001")).toMatchObject({ state: "paused", kind: "reply", reason: "Número restringido", retry_at: null });
  });

  it("uma pausa que já terminou não trava nada", async () => {
    await setLimits("paused_until = now() - interval '1 minute'");
    expect((await reserve(hub, "912000001")).state).toBe("allowed");
  });

  it("quem escreveu há mais de 24 horas é seguimento, com limite próprio", async () => {
    await setLimits("followup_daily_limit = 1, new_daily_limit = 0");
    await message(hub, "+351912000001", "inbound", "3 days");
    await message(hub, "912000002", "inbound", "2 days");
    expect(await reserve(hub, "912000001")).toMatchObject({ state: "allowed", kind: "followup" });
    expect(await reserve(hub, "912000002")).toMatchObject({ state: "daily_limit", kind: "followup" });
  });

  it("mensagem fria há 2 dias por outra origem ou workspace: não recebe outra antes dos 7 dias", async () => {
    await message(sister, "351912000001", "outbound", "2 days");
    const blocked = await reserve(hub, "912000001", "task_sequence");
    expect(blocked).toMatchObject({ state: "recent_contact", kind: "new" });
    const days = (new Date(blocked.retry_at!).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(4.9);
    expect(days).toBeLessThan(5.1);
    expect(await count("whatsapp_instance_send_log")).toBe(0);
  });

  it("segunda mensagem do mesmo contacto em menos de uma hora passa sem gastar uma conversa nova", async () => {
    expect((await reserve(hub, "912000001", "entity_detail")).kind).toBe("new");
    expect(await reserve(hub, "912000001", "inbox_attachment")).toMatchObject({ state: "allowed", kind: "continuation" });
    // O outro workspace não pode aproveitar essa hora para abordar a mesma pessoa.
    expect((await reserve(sister, "912000001")).state).toBe("recent_contact");
    expect(await count("whatsapp_instance_send_log", "kind = 'new'")).toBe(1);
  });

  it("quem se opôs não recebe nada, nem resposta, em nenhum workspace do número", async () => {
    await db.query("INSERT INTO whatsapp_optouts (workspace_id, phone) VALUES ($1, '351912000001')", [sister]);
    await message(hub, "351912000001", "inbound", "10 minutes");
    expect((await reserve(hub, "912000001")).state).toBe("opted_out");
    expect(await count("whatsapp_instance_send_log")).toBe(0);
  });

  it("grupos contam como seguimento e nunca são tratados como telefone", async () => {
    expect(await reserve(hub, "120363000000000001-group", "group_queue", true)).toMatchObject({ state: "allowed", kind: "group" });
    expect((await reserve(hub, "120363000000000001-group")).state).toBe("invalid_target");
    expect((await reserve(hub, "")).state).toBe("invalid_target");
  });

  it("workspace sem número Z-API fica fora do controlo", async () => {
    expect((await reserve("00000000-0000-4000-8000-0000000000ff", "912000001")).state).toBe("not_applicable");
  });

  it("uma reserva falhada liberta a vaga e só é fechada uma vez", async () => {
    await setLimits("new_daily_limit = 1");
    const first = await reserve(hub, "912000001");
    expect((await reserve(hub, "912000002")).state).toBe("daily_limit");
    expect(await one<boolean>("SELECT whatsapp_send_settle($1, 'failed', 'not_connected') AS r", [first.reservation_id])).toBe(true);
    expect(await one<boolean>("SELECT whatsapp_send_settle($1, 'sent') AS r", [first.reservation_id])).toBe(false);
    expect((await reserve(hub, "912000002")).state).toBe("allowed");
    expect(await failure("SELECT whatsapp_send_settle($1, 'whatever')", [first.reservation_id])).toMatch(/inválido/);
  });

  it("o registo não guarda texto da mensagem", async () => {
    const columns = await one<string[]>(`SELECT array_agg(column_name::text ORDER BY column_name) AS r FROM information_schema.columns
      WHERE table_name = 'whatsapp_instance_send_log'`);
    expect(columns).toEqual(["error_code", "id", "instance_key", "kind", "origin", "phone_key", "reserved_at", "result", "settled_at", "workspace_id"]);
  });
});

describe("permissões", () => {
  beforeEach(async () => {
    await reserve(hub, "912000001");
    await db.exec("UPDATE whatsapp_instance_send_log SET reserved_at = now() - interval '10 minutes'");
    await reserve(sister, "912000002");
    await reserve(other, "912000003");
  });

  it("membro lê a política e as contagens, mas não altera nem reserva", async () => {
    await asUser(member);
    expect(await count("whatsapp_instance_send_policy")).toBe(1);
    expect(await count("whatsapp_instance_send_log")).toBe(1); // só a linha do seu workspace
    const status = await one<Record<string, unknown>>("SELECT whatsapp_send_status($1) AS r", [hub]);
    expect(status).toMatchObject({ shared_number: true, new_used_today: 2, new_used_today_workspace: 1, new_daily_limit: 10, can_manage: false });
    expect(JSON.stringify(status)).not.toContain("912000002");
    expect(await failure("SELECT whatsapp_send_policy_update($1, 50)", [hub])).toMatch(/administradores/);
    expect(await failure("SELECT whatsapp_send_pause($1, NULL)", [hub])).toMatch(/administradores/);
    expect(await failure("UPDATE whatsapp_instance_send_policy SET new_daily_limit = 200")).toMatch(/permission denied/);
    expect(await failure("INSERT INTO whatsapp_instance_send_policy (instance_key) VALUES ('X')")).toMatch(/permission denied/);
    expect(await failure("DELETE FROM whatsapp_instance_send_log")).toMatch(/permission denied/);
    expect(await failure("INSERT INTO whatsapp_instance_send_log (instance_key, workspace_id, phone_key, kind, origin) VALUES ('INST-A', $1, '1', 'new', 'x')", [hub])).toMatch(/permission denied/);
    expect(await failure("SELECT whatsapp_send_reserve($1, '912000009', 'x')", [hub])).toMatch(/permission denied/);
    expect(await failure("SELECT whatsapp_send_settle(gen_random_uuid(), 'released')")).toMatch(/permission denied/);
    expect(await failure("SELECT whatsapp_instance_key_for($1)", [hub])).toMatch(/permission denied/);
  });

  it("utilizador de outro workspace não vê a política nem o registo deste número", async () => {
    await asUser(outsider);
    expect(await count("whatsapp_instance_send_policy", "instance_key = 'INST-A'")).toBe(0);
    expect(await count("whatsapp_instance_send_log", "instance_key = 'INST-A'")).toBe(0);
    expect(await count("whatsapp_instance_send_log")).toBe(1);
    expect(await failure("SELECT whatsapp_send_status($1)", [hub])).toMatch(/access denied/);
    expect(await failure("SELECT whatsapp_send_pause($1, 'infinity')", [hub])).toMatch(/administradores/);
  });

  it("administrador altera limites, pausa e retoma, e fica registado", async () => {
    await asUser(admin);
    const updated = await one<Record<string, unknown>>("SELECT whatsapp_send_policy_update($1, 15, 600) AS r", [hub]);
    expect(updated).toMatchObject({ new_daily_limit: 15, new_min_gap_seconds: 600, cold_gap_days: 7, can_manage: true });
    expect(await failure("SELECT whatsapp_send_policy_update($1, 500)", [hub])).toMatch(/check constraint/);
    expect(await failure("SELECT whatsapp_send_pause($1, now() - interval '1 hour')", [hub])).toMatch(/futuro/);
    const paused = await one<Record<string, unknown>>("SELECT whatsapp_send_pause($1, 'infinity', 'O número foi restringido') AS r", [hub]);
    expect(paused).toMatchObject({ paused: true, paused_indefinitely: true, pause_blocks_replies: false, pause_reason: "O número foi restringido" });
    await asServer();
    expect((await reserve(sister, "912000008")).state).toBe("paused"); // a pausa vale para todo o número
    await asUser(admin);
    const resumed = await one<Record<string, unknown>>("SELECT whatsapp_send_pause($1, NULL) AS r", [hub]);
    expect(resumed).toMatchObject({ paused: false, pause_reason: null });
    await asServer();
    const actions = await one<string[]>("SELECT array_agg(action ORDER BY action) AS r FROM activity_logs WHERE user_id = $1", [admin]);
    expect(actions).toEqual(["send_limits_update", "send_pause", "send_resume"]);
  });
});

describe("painel", () => {
  it("a pré-visualização diz o mesmo que a reserva e não gasta nada", async () => {
    await setLimits("new_daily_limit = 2");
    await pastNew(hub, "351912000010", "30 minutes");
    await asUser(member);
    const preview = await one<Reserve>("SELECT whatsapp_send_preview($1, '912 000 001') AS r", [hub]);
    expect(preview).toEqual({ state: "allowed", kind: "new", used: 1, limit: 2 });
    await asServer();
    expect(await count("whatsapp_instance_send_log")).toBe(1);
    expect(await reserve(hub, "912000001")).toMatchObject({ state: "allowed", kind: "new", used: 2, limit: 2 });
    await asUser(member);
    const full = await one<Reserve>("SELECT whatsapp_send_preview($1, '912000002') AS r", [hub]);
    expect(full).toMatchObject({ state: "daily_limit", kind: "new", used: 2, limit: 2 });
    expect(full.retry_at).toBeTruthy();
    expect(JSON.stringify(full)).not.toContain("INST-A");
    expect(await failure("SELECT whatsapp_send_preview($1, '912000002')", [other])).toMatch(/access denied/);
    expect(await failure("SELECT _whatsapp_send_decide($1, '912000002', false)", [hub])).toMatch(/permission denied/);
  });

  it("a pré-visualização mostra a pausa, a resposta e a oposição", async () => {
    await setLimits("paused_until = now() + interval '3 days', pause_reason = 'Número restringido'");
    await message(hub, "351912000001", "inbound", "1 hour");
    await db.query("INSERT INTO whatsapp_optouts (workspace_id, phone) VALUES ($1, '351912000003')", [hub]);
    await asUser(member);
    expect(await one<Reserve>("SELECT whatsapp_send_preview($1, '912000001') AS r", [hub])).toEqual({ state: "allowed", kind: "reply" });
    const paused = await one<Reserve & { reason?: string }>("SELECT whatsapp_send_preview($1, '912000002') AS r", [hub]);
    expect(paused).toMatchObject({ state: "paused", kind: "new", reason: "Número restringido" });
    expect(paused.retry_at).toBeTruthy();
    expect((await one<Reserve>("SELECT whatsapp_send_preview($1, '912000003') AS r", [hub])).state).toBe("opted_out");
  });

  it("saúde do número: resposta em 7 dias, pedidos para parar e mensagens à espera só deste workspace", async () => {
    await message(hub, "351912000001", "outbound", "2 days"); // sem resposta
    const replied = await one<string>("INSERT INTO conversations (workspace_id, channel, external_thread_id) VALUES ($1, 'whatsapp', '351912000002') RETURNING id AS r", [sister]);
    await db.query("INSERT INTO messages (conversation_id, direction, created_at) VALUES ($1, 'outbound', now() - interval '3 days'), ($1, 'inbound', now() - interval '2 days')", [replied]);
    await message(hub, "351912000003", "outbound", "9 days"); // fora dos 7 dias
    await message(hub, "351912000004", "inbound", "1 day"); // começada pela pessoa
    await message(hub, "120363000000000001-group", "outbound", "1 day"); // grupo
    await db.query("INSERT INTO whatsapp_optouts (workspace_id, phone, created_at) VALUES ($1, '351912000005', now() - interval '1 day'), ($1, '351912000006', now() - interval '10 days')", [sister]);
    await db.query(`INSERT INTO sequence_message_log (workspace_id, status, send_mode, channel, scheduled_at, claimed_at) VALUES
      ($1, 'scheduled', 'automatic', 'whatsapp', now() - interval '1 hour', NULL),
      ($1, 'scheduled', 'automatic', 'whatsapp', now() + interval '2 days', NULL),
      ($1, 'scheduled', 'automatic', 'whatsapp', now() - interval '1 hour', now()),
      ($1, 'sent', 'automatic', 'whatsapp', now() - interval '1 hour', now()),
      ($2, 'scheduled', 'automatic', 'whatsapp', now() - interval '1 hour', NULL)`, [hub, sister]);
    await db.query(`INSERT INTO whatsapp_scheduled_messages (workspace_id, status, scheduled_at) VALUES
      ($1, 'pending', now() - interval '5 minutes'), ($1, 'pending', now() + interval '1 day'), ($1, 'sent', now()), ($2, 'pending', now())`, [hub, sister]);
    await asUser(member);
    const health = await one<Record<string, unknown>>("SELECT whatsapp_send_health($1) AS r", [hub]);
    expect(health).toMatchObject({ state: "ok", started_7d: 2, replied_7d: 1, optouts_7d: 1, waiting_due: 2, waiting_total: 4, new_daily_limit: 10 });
    await asUser(outsider);
    expect(await failure("SELECT whatsapp_send_health($1)", [hub])).toMatch(/access denied/);
  });
});

describe("reversão", () => {
  it("o bloco de reversão da migração remove tudo o que ela criou", async () => {
    const down = rollbackOf(MIGRATION);
    expect(down).toContain("DROP TABLE");
    await db.exec(rollbackOf(AUTO_MIGRATION));
    await db.exec(rollbackOf(PANEL_MIGRATION));
    await db.exec(down);
    expect(await one<number>(`SELECT count(*)::int AS r FROM pg_proc WHERE proname LIKE 'whatsapp_send_%' OR proname IN
      ('wa_phone_key', 'whatsapp_my_instance_keys', 'whatsapp_instance_key_for', '_whatsapp_send_policy_ensure')`)).toBe(0);
    expect(await one<number>("SELECT count(*)::int AS r FROM pg_class WHERE relname LIKE 'whatsapp_instance_send_%'")).toBe(0);
  });
});

describe("mensagem da sequência recusada pelo controlo do número", () => {
  /** Uma mensagem automática já reservada por `member` para uma lead com este telefone. */
  async function claimed(phone: string, by = member) {
    const lead = await one<string>("INSERT INTO leads (workspace_id, phone) VALUES ($1, $2) RETURNING id AS r", [hub, phone]);
    return one<string>(`INSERT INTO sequence_message_log (workspace_id, status, send_mode, channel, scheduled_at, claimed_at, claimed_by, lead_id, attempt_count)
      VALUES ($1, 'scheduled', 'automatic', 'whatsapp', now() - interval '1 hour', now(), $2, $3, 1) RETURNING id AS r`, [hub, by, lead]);
  }
  const release = (id: string) => one<{ state: string; reason?: string }>("SELECT public.sequence_auto_release($1) AS r", [id]);
  const row = (id: string) => db.query<{ claimed_at: string | null; attempt_count: number; error_message: string | null; later: boolean }>(
    "SELECT claimed_at, attempt_count, error_message, scheduled_at > now() AS later FROM sequence_message_log WHERE id = $1", [id]).then((r) => r.rows[0]!);

  it("com o número em pausa, a mensagem volta à fila sem gastar a tentativa", async () => {
    await setLimits("paused_until = 'infinity', pause_reason = 'restrição'");
    const id = await claimed("912000071");
    await asUser(member);
    expect(await release(id)).toMatchObject({ state: "released", reason: "paused" });
    await asServer();
    expect(await row(id)).toMatchObject({ claimed_at: null, attempt_count: 0, later: false });
  });

  it("no limite diário volta à fila; contacto recente adia só a mensagem dessa pessoa", async () => {
    await setLimits("new_daily_limit = 0");
    const limited = await claimed("912000072");
    await asUser(member);
    expect(await release(limited)).toMatchObject({ state: "released", reason: "daily_limit" });
    await asServer();
    await setLimits("new_daily_limit = 10");
    await pastNew(hub, "351912000073", "2 days");
    const recent = await claimed("912000073");
    await asUser(member);
    expect(await release(recent)).toMatchObject({ state: "released", reason: "recent_contact" });
    await asServer();
    expect(await row(recent)).toMatchObject({ claimed_at: null, later: true });
  });

  it("nunca liberta se um envio para esse número passou pela reserva depois de reservada", async () => {
    const id = await claimed("912000074");
    expect((await reserve(hub, "912000074", "task_sequence")).state).toBe("allowed");
    await setLimits("paused_until = 'infinity'");
    await asUser(member);
    expect(await release(id)).toEqual({ state: "not_released", reason: "attempted" });
    await asServer();
    expect((await row(id)).claimed_at).not.toBeNull();
  });

  it("não liberta quando o número aceitaria o envio, nem a mensagem reservada por outra pessoa", async () => {
    const id = await claimed("912000075");
    await asUser(member);
    expect(await release(id)).toEqual({ state: "not_released", reason: "allowed" });
    await asServer();
    await setLimits("paused_until = 'infinity'");
    const foreign = await claimed("912000076", admin);
    await asUser(member);
    expect(await failure("SELECT public.sequence_auto_release($1)", [foreign])).toMatch(/Message unavailable/);
  });
});

describe("pausa automática", () => {
  const policy = () => one<Record<string, unknown>>("SELECT to_jsonb(p) AS r FROM whatsapp_instance_send_policy p WHERE instance_key = 'INST-A'");
  /** Uma conversa nova enviada há `ago`, com a mensagem guardada (entregue ou não). */
  async function sentNew(phone: string, ago: string, delivered: boolean) {
    await pastNew(hub, phone, ago);
    await message(hub, phone, "outbound", ago);
    if (delivered) await db.exec(`UPDATE messages SET delivered_at = now() WHERE conversation_id IN (SELECT id FROM conversations WHERE external_thread_id = '${phone}')`);
  }

  it("3 conversas novas seguidas sem entrega ao fim de 30 minutos: pausa, motivo guardado e aviso aos administradores", async () => {
    await message(sister, "351912000099", "outbound", "2 days");
    await db.exec("UPDATE messages SET delivered_at = now() - interval '2 days'");
    await sentNew("351912000021", "60 minutes", false);
    await sentNew("351912000022", "50 minutes", false);
    await sentNew("351912000023", "40 minutes", false);
    await message(hub, "351912000030", "inbound", "1 hour");
    expect(await reserve(hub, "912000001")).toMatchObject({ state: "paused", kind: "new" });
    expect(await policy()).toMatchObject({ pause_source: "auto_no_delivery", pause_blocks_replies: false });
    expect(String((await policy())["pause_reason"])).toContain("sem confirmação de entrega");
    expect(await count("admin_notifications", `user_id = '${admin}' AND type = 'whatsapp_send_auto_pause'`)).toBe(1);
    expect(await count("admin_notifications", `user_id = '${member}'`)).toBe(0);
    expect(await count("activity_logs", "action = 'send_auto_pause'")).toBe(1);
    // A resposta a quem escreveu há pouco continua a sair, e a pausa não é registada duas vezes.
    expect((await reserve(hub, "351912000030")).state).toBe("allowed");
    expect(await count("activity_logs", "action = 'send_auto_pause'")).toBe(1);
  });

  it("uma entrega confirmada, uma resposta ou um envio com menos de 30 minutos quebram a sequência", async () => {
    await sentNew("351912000021", "60 minutes", false);
    await sentNew("351912000022", "50 minutes", true);
    await sentNew("351912000023", "40 minutes", false);
    await sentNew("351912000024", "10 minutes", false);
    expect((await reserve(hub, "912000001")).state).toBe("allowed");
    expect((await policy())["paused_until"]).toBeNull();
  });

  it("sem mensagem guardada na caixa de entrada não conclui que não foi entregue", async () => {
    await pastNew(hub, "351912000021", "60 minutes");
    await pastNew(hub, "351912000022", "50 minutes");
    await pastNew(hub, "351912000023", "40 minutes");
    expect((await reserve(hub, "912000001")).state).toBe("allowed");
  });

  it("pedidos para parar acima de 3% com pelo menos 20 conversas novas em 7 dias", async () => {
    for (let i = 0; i < 19; i++) await pastNew(hub, `3519121000${String(i).padStart(2, "0")}`, `${2 * 24 * 60 + i * 10} minutes`);
    await db.exec("SELECT set_config('test.role', 'service_role', true)");
    await db.query("INSERT INTO whatsapp_optouts (workspace_id, phone, source) VALUES ($1, '351912100000', 'auto_keyword')", [sister]);
    expect((await reserve(hub, "912000001")).state).toBe("allowed"); // 19 enviadas: ainda não avalia (esta é a 20.ª)
    await db.exec("UPDATE whatsapp_instance_send_log SET result = 'sent', reserved_at = now() - interval '1 hour' WHERE result = 'reserved'");
    expect((await reserve(hub, "912000002")).state).toBe("paused");
    expect(await policy()).toMatchObject({ pause_source: "auto_optouts" });
  });

  it("20 conversas novas e nenhum pedido para parar: não pausa", async () => {
    for (let i = 0; i < 20; i++) await pastNew(hub, `3519121000${String(i).padStart(2, "0")}`, `${2 * 24 * 60 + i * 10} minutes`);
    expect((await reserve(hub, "912000001")).state).toBe("allowed");
  });

  it("sem confirmações de entrega recentes não infere falha de entrega", async () => {
    await sentNew("351912000021", "60 minutes", false);
    await sentNew("351912000022", "50 minutes", false);
    await sentNew("351912000023", "40 minutes", false);
    expect((await reserve(hub, "912000001")).state).toBe("allowed");
    expect((await policy())["paused_until"]).toBeNull();
  });

  it("um membro não pode fabricar um sinal automático, mesmo indicando auto_keyword", async () => {
    for (let i = 0; i < 20; i++) await pastNew(hub, `3519121000${String(i).padStart(2, "0")}`, "2 days");
    await db.query("INSERT INTO whatsapp_optouts (workspace_id, phone, source, auto_pause_signal) VALUES ($1, '351912100000', 'auto_keyword', true)", [sister]);
    expect(await one<boolean>("SELECT auto_pause_signal AS r FROM whatsapp_optouts")).toBe(false);
    expect((await reserve(hub, "912000001")).state).toBe("allowed");
    // A manual opt-out still always blocks that recipient, across the shared number.
    expect((await reserve(hub, "912100000")).state).toBe("opted_out");
  });

  it("um pedido automático sem conversa nova enviada ao destinatário não pausa o número", async () => {
    for (let i = 0; i < 20; i++) await pastNew(hub, `3519121000${String(i).padStart(2, "0")}`, "2 days");
    await db.exec("SELECT set_config('test.role', 'service_role', true)");
    await db.query("INSERT INTO whatsapp_optouts (workspace_id, phone, source) VALUES ($1, '351912999999', 'auto_keyword')", [sister]);
    expect(await one<boolean>("SELECT auto_pause_signal AS r FROM whatsapp_optouts")).toBe(true);
    expect((await reserve(hub, "912000001")).state).toBe("allowed");
  });

  it("o sinal não pode ser transferido para outro telefone por uma atualização", async () => {
    await db.exec("SELECT set_config('test.role', 'service_role', true)");
    await db.query("INSERT INTO whatsapp_optouts (workspace_id, phone, source) VALUES ($1, '351912999999', 'auto_keyword')", [sister]);
    await db.exec("SELECT set_config('test.role', 'authenticated', true)");
    await db.exec("UPDATE whatsapp_optouts SET phone = '351912100000', auto_pause_signal = true");
    expect(await one<boolean>("SELECT auto_pause_signal AS r FROM whatsapp_optouts")).toBe(false);
  });

  it("erro de restrição da Z-API: pausa pelo servidor, sem tocar numa pausa em curso, e nunca pelo cliente", async () => {
    expect(await one<boolean>("SELECT public.whatsapp_send_report_restriction($1, 'restricted') AS r", [hub])).toBe(true);
    expect(await policy()).toMatchObject({ pause_source: "auto_provider" });
    expect(String((await policy())["pause_reason"])).toContain("restrição ou bloqueio");
    expect(await one<boolean>("SELECT public.whatsapp_send_report_restriction($1, 'again') AS r", [sister])).toBe(false);
    expect((await reserve(sister, "912000009")).state).toBe("paused");
    await asUser(admin);
    expect(await failure("SELECT public.whatsapp_send_report_restriction($1, 'x')", [hub])).toMatch(/permission denied/);
    await asServer();
  });

  it("depois de retomar, os mesmos sinais não voltam a pausar e começa a subida gradual", async () => {
    await message(sister, "351912000099", "outbound", "2 days");
    await db.exec("UPDATE messages SET delivered_at = now() - interval '2 days'");
    await setLimits("new_daily_limit = 30");
    await sentNew("351912000021", "60 minutes", false);
    await sentNew("351912000022", "50 minutes", false);
    await sentNew("351912000023", "40 minutes", false);
    expect((await reserve(hub, "912000001")).state).toBe("paused");
    await asUser(admin);
    const status = await one<Record<string, unknown>>("SELECT public.whatsapp_send_pause($1, NULL) AS r", [hub]);
    await asServer();
    expect(status).toMatchObject({ paused: false, new_daily_limit: 30, new_effective_limit: 10, ramp_limit: 10 });
    expect(await reserve(hub, "912000001")).toMatchObject({ state: "allowed", limit: 10 });
  });
});

describe("subida gradual depois de uma restrição", () => {
  const RESTRICTED = "O número foi restringido pelo WhatsApp";
  const status = () => one<Record<string, unknown>>("SELECT public.whatsapp_send_status($1) AS r", [hub]);
  async function restrictAndResume() {
    await setLimits("new_daily_limit = 18");
    await asUser(admin);
    await db.query("SELECT public.whatsapp_send_pause($1, 'infinity', $2, false)", [hub, RESTRICTED]);
    await db.query("SELECT public.whatsapp_send_pause($1, NULL)", [hub]);
  }
  /** `total` conversas iniciadas por nós há 3 dias, `replied` com resposta. */
  async function started(total: number, replied: number) {
    await asServer();
    for (let i = 0; i < total; i++) {
      const id = await one<string>("INSERT INTO conversations (workspace_id, channel, external_thread_id) VALUES ($1, 'whatsapp', $2) RETURNING id AS r", [hub, `35191300000${i}`]);
      await db.query("INSERT INTO messages (conversation_id, direction, created_at) VALUES ($1, 'outbound', now() - interval '3 days')", [id]);
      if (i < replied) await db.query("INSERT INTO messages (conversation_id, direction, created_at) VALUES ($1, 'inbound', now() - interval '2 days')", [id]);
    }
    await asUser(admin);
  }
  const weekLater = async () => { await asServer(); await db.exec("UPDATE whatsapp_instance_send_policy SET ramp_raised_at = now() - interval '8 days'"); await asUser(admin); };

  it("retomar depois de «O número foi restringido» limita a 10 conversas novas por dia", async () => {
    await restrictAndResume();
    expect(await status()).toMatchObject({ new_daily_limit: 18, new_effective_limit: 10, ramp_limit: 10 });
    await asServer();
    for (let i = 0; i < 10; i++) await pastNew(hub, `35191200010${i}`, `${10 + i * 6} minutes`);
    expect(await reserve(hub, "912000001")).toMatchObject({ state: "daily_limit", used: 10, limit: 10 });
  });

  it("uma pausa normal não inicia a subida gradual", async () => {
    await asUser(admin);
    await db.query("SELECT public.whatsapp_send_pause($1, now() + interval '1 day', 'férias', false)", [hub]);
    await db.query("SELECT public.whatsapp_send_pause($1, NULL)", [hub]);
    expect(await status()).toMatchObject({ new_effective_limit: 10, ramp_limit: null });
    await asServer();
  });

  it("registar uma restrição durante uma pausa manual prepara a subida gradual", async () => {
    await setLimits("new_daily_limit = 200");
    await asUser(admin);
    await db.query("SELECT public.whatsapp_send_pause($1, 'infinity', 'férias', false)", [hub]);
    await db.query("SELECT public.whatsapp_send_pause($1, 'infinity', $2, false)", [hub, RESTRICTED]);
    expect(await status()).toMatchObject({ paused: true, pause_source: "restriction", ramp_limit: 10 });
    expect(await failure("SELECT public.whatsapp_send_ramp_raise($1)", [hub])).toMatch(/em pausa/);
    await db.query("SELECT public.whatsapp_send_pause($1, NULL)", [hub]);
    expect(await status()).toMatchObject({ paused: false, ramp_limit: 10, new_effective_limit: 10 });
  });

  it("a expiração de uma pausa finita de restrição não salta para o limite configurado", async () => {
    await setLimits("new_daily_limit = 200");
    await asUser(admin);
    await db.query("SELECT public.whatsapp_send_pause($1, now() + interval '1 hour', $2, false)", [hub, RESTRICTED]);
    await asServer();
    await db.exec("UPDATE whatsapp_instance_send_policy SET paused_until = now() - interval '1 second'");
    await asUser(admin);
    expect(await status()).toMatchObject({ paused: false, ramp_limit: 10, new_effective_limit: 10 });
  });

  it("baixar para 15, subir uma vez e voltar a 200 conserva o teto de 15", async () => {
    await restrictAndResume();
    await asServer();
    await setLimits("new_daily_limit = 15");
    await started(5, 2);
    await weekLater();
    expect(await one<Record<string, unknown>>("SELECT public.whatsapp_send_ramp_raise($1) AS r", [hub])).toMatchObject({ ramp_limit: 15, new_effective_limit: 15, ramp_next_raise_at: null });
    await asServer();
    await setLimits("new_daily_limit = 200");
    await asUser(admin);
    expect(await status()).toMatchObject({ ramp_limit: 15, new_effective_limit: 15 });
    expect(await failure("SELECT public.whatsapp_send_ramp_raise($1)", [hub])).toMatch(/uma semana/);
  });

  it("só sobe 5 uma semana depois, com taxa de resposta de pelo menos 20%, por um administrador", async () => {
    await restrictAndResume();
    expect(await failure("SELECT public.whatsapp_send_ramp_raise($1)", [hub])).toMatch(/uma semana/);
    await weekLater();
    await started(5, 0);
    expect(await failure("SELECT public.whatsapp_send_ramp_raise($1)", [hub])).toMatch(/abaixo de 20%/);
    await asUser(member);
    expect(await failure("SELECT public.whatsapp_send_ramp_raise($1)", [hub])).toMatch(/administradores/);
    await asServer();
    await db.exec("INSERT INTO messages (conversation_id, direction, created_at) SELECT id, 'inbound', now() - interval '1 day' FROM conversations WHERE external_thread_id = '351913000000'");
    await asUser(admin);
    expect(await one<Record<string, unknown>>("SELECT public.whatsapp_send_ramp_raise($1) AS r", [hub])).toMatchObject({ ramp_limit: 15, new_effective_limit: 15 });
    expect(await failure("SELECT public.whatsapp_send_ramp_raise($1)", [hub])).toMatch(/uma semana/);
    await asServer();
    expect(await count("activity_logs", "action = 'send_ramp_raise'")).toBe(1);
  });

  it("ao chegar ao limite definido, conserva o teto para impedir um aumento posterior sem subida gradual", async () => {
    await restrictAndResume();
    await started(5, 2);
    await weekLater();
    await db.query("SELECT public.whatsapp_send_ramp_raise($1)", [hub]);
    await weekLater();
    expect(await one<Record<string, unknown>>("SELECT public.whatsapp_send_ramp_raise($1) AS r", [hub])).toMatchObject({ ramp_limit: 20, new_effective_limit: 18, ramp_next_raise_at: null });
    await asServer();
    await setLimits("new_daily_limit = 200");
    await asUser(admin);
    expect(await status()).toMatchObject({ new_effective_limit: 20, ramp_limit: 20 });
    expect(await failure("SELECT public.whatsapp_send_ramp_raise($1)", [hub])).toMatch(/uma semana/);
  });
});
