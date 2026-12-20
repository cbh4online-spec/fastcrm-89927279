import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

// Runs the real SQL of migrations 0276/0277/0280 in an isolated database:
// shared-phone creation, cross-workspace sync by normalised phone, contact lookup.
const hub = "00000000-0000-4000-8000-0000000000a1"; // regra de telefone ligada (como o myMYA Hub)
const supplier = "00000000-0000-4000-8000-0000000000b1"; // origem (como a PHARLISS)
const other = "00000000-0000-4000-8000-0000000000c1"; // sem regra
const member = "00000000-0000-4000-8000-0000000000d1";
const outsider = "00000000-0000-4000-8000-0000000000d2";
const ana = "00000000-0000-4000-8000-000000000001";
const link = "00000000-0000-4000-8000-0000000000e1";
let db: PGlite;

function definition(path: string, name: string, delimiter = "$function$") {
  const text = readFileSync(path, "utf8");
  const start = text.indexOf(`CREATE OR REPLACE FUNCTION public.${name}(`);
  if (start < 0) throw new Error(`Missing function ${name}`);
  const body = text.indexOf(delimiter, start);
  const end = text.indexOf(delimiter, body + delimiter.length);
  return text.slice(start, end + delimiter.length) + ";";
}
async function count(table: string, where = "true") {
  const result = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${table} WHERE ${where}`);
  return result.rows[0]?.n;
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
const asUser = (uid: string) => db.query("SELECT set_config('test.uid', $1, true)", [uid]);
const newLead = (phone: string, name = "Rita Costa") => JSON.stringify({ workspace_id: hub, name, phone, tags: ["salão"] });

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('test.uid', true), '')::uuid $$;
    CREATE TABLE leads (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, created_by uuid, lead_type text, name text,
      email text, phone text, source text, status text, tags text[], notes text, linkedin_url text, facebook_url text,
      instagram_url text, twitter_url text, company_name text, tax_id text, website text, industry text,
      number_of_employees text, annual_revenue numeric, contact_person text, contact_person_role text, address text,
      address_number text, address_floor text, city text, postal_code text, country text, cae_codes text[],
      cae_description text, legal_nature text, capital_social text, founding_date text, region text, county text,
      parish text, fax text, about text, activity_description text, racius_url text, ghl_contact_id text,
      created_at timestamptz NOT NULL DEFAULT clock_timestamp(), first_contacted_at timestamptz,
      contact_paused boolean, contact_pause_hard boolean, is_blocked boolean,
      archived_at timestamptz, merged_into_lead_id uuid,
      shared_phone boolean NOT NULL DEFAULT false, shared_phone_reason text,
      shared_phone_confirmed_by uuid, shared_phone_confirmed_at timestamptz
    );
    CREATE TABLE lead_dedupe_settings (workspace_id uuid PRIMARY KEY, phone_dedupe_enabled boolean NOT NULL DEFAULT true);
    CREATE TABLE lead_duplicate_skips (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid,
      existing_lead_id uuid, norm_phone text, attempted jsonb);
    CREATE TABLE entity_notes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, entity_type text,
      entity_id uuid, content text, note_type text, created_by uuid);
    CREATE TABLE activity_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, user_id uuid,
      table_name text, record_id uuid, action text, new_data jsonb, module text);
    CREATE TABLE contacts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, name text, phone text,
      whatsapp_number text, archived_at timestamptz, deleted_at timestamptz, created_at timestamptz DEFAULT now());
    CREATE TABLE workspace_supply_links (id uuid PRIMARY KEY, supplier_workspace_id uuid, buyer_workspace_id uuid,
      origin_label text, active boolean, sync_crm boolean);
    CREATE TABLE workspace_record_links (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), link_id uuid,
      entity_type text, source_id uuid, target_id uuid, UNIQUE(link_id, entity_type, source_id));
    CREATE TABLE opportunities (id uuid PRIMARY KEY, lead_id uuid);
    CREATE TABLE tasks (id uuid PRIMARY KEY, related_type text, related_id uuid, status text);
    CREATE TABLE task_sequence_enrollments (id uuid PRIMARY KEY, lead_id uuid, sequence_id uuid, status text);
    CREATE TABLE conversations (id uuid PRIMARY KEY, lead_id uuid);
    CREATE FUNCTION is_workspace_member(_user_id uuid, _workspace_id uuid) RETURNS boolean LANGUAGE sql STABLE
      AS $$ SELECT _user_id = '${member}' AND _workspace_id = '${hub}' $$;
    CREATE FUNCTION is_super_admin(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE AS 'SELECT false';
    CREATE FUNCTION _lead_merge_require_privileged() RETURNS void LANGUAGE sql AS 'SELECT';
    CREATE FUNCTION unaccent_safe(text) RETURNS text LANGUAGE sql IMMUTABLE AS 'SELECT $1';
  `);
  await db.exec(definition("drizzle/migrations/0140_sj_safe_historical_import.sql", "sj_norm_phone", "$$"));
  for (const name of ["lead_find_existing", "leads_phone_dedupe_reset", "leads_phone_dedupe_finish"]) {
    await db.exec(definition("drizzle/migrations/0276_lead_phone_dedupe_prevention.sql", name));
  }
  for (const name of ["lead_dedupe_name_norm", "lead_dedupe_name_generic", "lead_dedupe_names_safe"]) {
    await db.exec(definition("drizzle/migrations/0277_lead_phone_merge_and_review.sql", name));
  }
  for (const name of ["leads_phone_dedupe", "leads_shared_phone_guard", "lead_create_shared_phone", "lead_dedupe_classify",
    "crm_sync_lead_resolve", "crm_sync_lead_apply", "crm_sync_to_linked_workspace", "crm_sync_reprocess_unlinked_leads",
    "contact_find_by_phone"]) {
    await db.exec(definition("drizzle/migrations/0280_lead_shared_phone_sync_contacts.sql", name));
  }
  await db.exec(definition("drizzle/migrations/0281_lead_sync_reprocess_workspace_isolation.sql", "crm_sync_reprocess_unlinked_leads"));
  await db.exec(`
    CREATE TRIGGER a_leads_phone_dedupe_reset BEFORE INSERT ON leads FOR EACH STATEMENT EXECUTE FUNCTION leads_phone_dedupe_reset();
    CREATE TRIGGER a_leads_phone_dedupe BEFORE INSERT ON leads FOR EACH ROW EXECUTE FUNCTION leads_phone_dedupe();
    CREATE TRIGGER z_leads_phone_dedupe_finish AFTER INSERT ON leads FOR EACH STATEMENT EXECUTE FUNCTION leads_phone_dedupe_finish();
    CREATE TRIGGER leads_shared_phone_guard BEFORE UPDATE OF shared_phone, shared_phone_reason, shared_phone_confirmed_by, shared_phone_confirmed_at
      ON leads FOR EACH ROW EXECUTE FUNCTION leads_shared_phone_guard();
    CREATE TRIGGER trg_crm_sync_leads AFTER INSERT OR UPDATE OF name, email, phone ON leads
      FOR EACH ROW EXECUTE FUNCTION crm_sync_to_linked_workspace();
    INSERT INTO lead_dedupe_settings (workspace_id) VALUES ('${hub}');
    INSERT INTO workspace_supply_links VALUES ('${link}', '${supplier}', '${hub}', 'Pharliss', true, true);
    INSERT INTO leads (id, workspace_id, name, phone) VALUES ('${ana}', '${hub}', 'Ana Silva', '+351912345678');
  `);
});
beforeEach(async () => { await db.exec("BEGIN"); });
afterEach(async () => { await db.exec("ROLLBACK"); });
afterAll(async () => { await db.close(); });

describe("criação manual com telefone repetido", () => {
  it("recusa a criação normal e indica a lead existente", async () => {
    await asUser(member);
    const message = await failure("INSERT INTO leads (workspace_id, name, phone) VALUES ($1, 'Rita Costa', '912 345 678')", [hub]);
    expect(message).toContain("Já existe uma lead ativa com este telefone: Ana Silva");
    expect(await count("leads", `workspace_id='${hub}'`)).toBe(1);
  });

  it("«Criar mesmo assim» cria a lead e regista o motivo, a nota e a auditoria", async () => {
    await asUser(member);
    const created = await db.query<{ id: string; shared_phone: boolean; shared_phone_reason: string; created_by: string }>(
      "SELECT * FROM lead_create_shared_phone($1::jsonb, $2)", [newLead("912 345 678"), "  Colega do   mesmo salão "]);
    const row = created.rows[0];
    expect(row?.shared_phone).toBe(true);
    expect(row?.shared_phone_reason).toBe("Colega do mesmo salão");
    expect(row?.created_by).toBe(member);
    expect(await count("leads", `workspace_id='${hub}' AND archived_at IS NULL`)).toBe(2);
    expect(await count("entity_notes", `entity_id='${row?.id}' AND content LIKE '%Ana Silva%' AND content LIKE '%Colega do mesmo salão%'`)).toBe(1);
    expect(await count("activity_logs", `record_id='${row?.id}' AND action='shared_phone_create' AND new_data->>'existing_lead_id'='${ana}'`)).toBe(1);
    // A exceção vale só para essa lead: a criação normal seguinte volta a ser recusada.
    expect(await failure("INSERT INTO leads (workspace_id, name, phone) VALUES ($1, 'Outra', '+351 912345678')", [hub])).toContain("lead ativa com este telefone");
  });

  it("não existe para servidores, não membros, sem motivo ou sem telefone repetido", async () => {
    expect(await failure("SELECT lead_create_shared_phone($1::jsonb, 'Colega do mesmo salão')", [newLead("912345678")])).toContain("criação manual");
    await asUser(outsider);
    expect(await failure("SELECT lead_create_shared_phone($1::jsonb, 'Colega do mesmo salão')", [newLead("912345678")])).toContain("Sem acesso");
    await asUser(member);
    expect(await failure("SELECT lead_create_shared_phone($1::jsonb, 'ok')", [newLead("912345678")])).toContain("motivo");
    expect(await failure("SELECT lead_create_shared_phone($1::jsonb, 'Colega do mesmo salão')", [newLead("966000111")])).toContain("já não está repetido");
    expect(await count("leads", `workspace_id='${hub}'`)).toBe(1);
  });

  it("importações não conseguem usar a marca: a linha repetida é ignorada e a marca não se põe à mão", async () => {
    await db.query(`INSERT INTO leads (workspace_id, name, phone, shared_phone, shared_phone_reason) VALUES
      ($1, 'Rita Costa', '912345678', true, 'forçado'), ($1, 'Nova Pessoa', '966000111', true, 'forçado')`, [hub]);
    expect(await count("leads", `workspace_id='${hub}'`)).toBe(2);
    expect(await count("leads", "shared_phone")).toBe(0);
    expect(await count("lead_duplicate_skips", `existing_lead_id='${ana}'`)).toBe(1);
    await asUser(member);
    await db.query("UPDATE leads SET shared_phone = true, shared_phone_reason = 'à mão' WHERE id = $1", [ana]);
    expect(await count("leads", "shared_phone")).toBe(0);
  });

  it("um grupo com telefone partilhado confirmado nunca é seguro para fundir", async () => {
    await asUser(member);
    await db.query("SELECT lead_create_shared_phone($1::jsonb, 'Mesma pessoa? não, é a irmã')", [newLead("912345678", "Ana Silva")]);
    const result = await db.query<{ group_class: string; review_reason: string }>("SELECT group_class, review_reason FROM lead_dedupe_classify($1)", [hub]);
    expect(result.rows).toHaveLength(2);
    expect(result.rows.every((r) => r.group_class === "review" && r.review_reason === "telefone_partilhado")).toBe(true);
  });
});

describe("sincronização entre workspaces pelo telefone normalizado", () => {
  it("reprocessar isola inserções e atualizações ao comprador e restaura a sincronização normal", async () => {
    await db.exec("UPDATE workspace_supply_links SET active = false");
    await db.query(`INSERT INTO leads (workspace_id, name, phone, email) VALUES
      ($1, 'Ana Silva', '912345678', 'ana@example.test'), ($1, 'Carla Nunes', '934000999', NULL)`, [supplier]);
    await db.exec("UPDATE workspace_supply_links SET active = true");
    await db.query(`INSERT INTO workspace_supply_links VALUES
      ('00000000-0000-4000-8000-0000000000e2', $1, $2, 'Hub', true, true)`, [hub, other]);
    await db.query("SELECT set_config('fastcrm.merge_skip_crm_sync_workspace', $1, true)", [supplier]);
    await db.query("SELECT crm_sync_reprocess_unlinked_leads($1, true)", [hub]);
    expect((await db.query<{ value: string }>("SELECT current_setting('fastcrm.merge_skip_crm_sync_workspace') AS value")).rows[0]?.value).toBe(supplier);
    await db.query("SELECT crm_sync_reprocess_unlinked_leads($1, false)", [hub]);
    expect(await count("leads", `workspace_id='${hub}'`)).toBe(2);
    expect(await count("leads", `id='${ana}' AND email='ana@example.test'`)).toBe(1);
    expect(await count("leads", `workspace_id='${other}'`)).toBe(0);
    expect(await count("workspace_record_links", "link_id='00000000-0000-4000-8000-0000000000e2'")).toBe(0);
    expect((await db.query<{ value: string }>("SELECT current_setting('fastcrm.merge_skip_crm_sync_workspace') AS value")).rows[0]?.value).toBe(supplier);
    await db.query("UPDATE leads SET name='Ana Silva editada' WHERE id=$1", [ana]);
    expect(await count("leads", `workspace_id='${other}' AND name='Ana Silva editada'`)).toBe(1);
  });

  it("lead de origem com o telefone noutro formato liga à existente e só preenche vazios", async () => {
    const src = await db.query<{ id: string }>(
      "INSERT INTO leads (workspace_id, name, phone, email) VALUES ($1, 'Ana S.', '912 345 678', 'ana@example.test') RETURNING id", [supplier]);
    expect(await count("leads", `workspace_id='${hub}'`)).toBe(1);
    expect(await count("workspace_record_links", `source_id='${src.rows[0]?.id}' AND target_id='${ana}'`)).toBe(1);
    expect(await count("leads", `id='${ana}' AND name='Ana Silva' AND phone='+351912345678' AND email='ana@example.test' AND 'Pharliss' = ANY(tags)`)).toBe(1);
  });

  it("com telefone partilhado liga à lead do mesmo nome", async () => {
    await asUser(member);
    const rita = await db.query<{ id: string }>("SELECT id FROM lead_create_shared_phone($1::jsonb, 'Colega do mesmo salão')", [newLead("912345678")]);
    await asUser("");
    const src = await db.query<{ id: string }>("INSERT INTO leads (workspace_id, name, phone) VALUES ($1, 'rita costa', '00351912345678') RETURNING id", [supplier]);
    expect(await count("workspace_record_links", `source_id='${src.rows[0]?.id}' AND target_id='${rita.rows[0]?.id}'`)).toBe(1);
    expect(await count("leads", `workspace_id='${hub}'`)).toBe(2);
  });

  it("lead nova na origem continua a ser copiada", async () => {
    await db.query("INSERT INTO leads (workspace_id, name, phone) VALUES ($1, 'Bruno Reis', '933111222')", [supplier]);
    expect(await count("leads", `workspace_id='${hub}' AND name='Bruno Reis' AND source='Pharliss'`)).toBe(1);
  });

  it("reprocessamento: simulação não escreve; a execução liga as cópias pendentes sem duplicar", async () => {
    await db.exec(`UPDATE workspace_supply_links SET active = false`);
    await db.query("INSERT INTO leads (workspace_id, name, phone) VALUES ($1, 'Ana Silva', '912345678'), ($1, 'Carla Nunes', '934000999')", [supplier]);
    await db.exec(`UPDATE workspace_supply_links SET active = true`);
    const dry = await db.query<{ r: Record<string, number> }>("SELECT crm_sync_reprocess_unlinked_leads($1, true) AS r", [hub]);
    expect(dry.rows[0]?.r).toMatchObject({ pending: 2, linked_to_existing: 1, created_new: 1, failed: 0 });
    expect(await count("workspace_record_links")).toBe(0);
    expect(await count("leads", `workspace_id='${hub}'`)).toBe(1);
    const run = await db.query<{ r: Record<string, number> }>("SELECT crm_sync_reprocess_unlinked_leads($1, false) AS r", [hub]);
    expect(run.rows[0]?.r).toMatchObject({ pending: 2, linked_to_existing: 1, created_new: 1, failed: 0 });
    expect(await count("workspace_record_links")).toBe(2);
    expect(await count("leads", `workspace_id='${hub}'`)).toBe(2);
    expect(await count("leads", `workspace_id='${hub}' AND phone IS NOT NULL AND sj_norm_phone(phone)='+351912345678'`)).toBe(1);
    const again = await db.query<{ r: Record<string, number> }>("SELECT crm_sync_reprocess_unlinked_leads($1, false) AS r", [hub]);
    expect(again.rows[0]?.r).toMatchObject({ pending: 0 });
  });
});

describe("contacto pelo telefone em qualquer formato", () => {
  it("encontra o contacto ativo do workspace com a regra ligada, por telefone ou WhatsApp", async () => {
    await db.query(`INSERT INTO contacts (id, workspace_id, name, phone, whatsapp_number) VALUES
      ('00000000-0000-4000-8000-0000000000f1', $1, 'Cliente Marta', '961 222 333', NULL),
      ('00000000-0000-4000-8000-0000000000f2', $1, 'Cliente Rui', NULL, '+351 962 444 555'),
      ('00000000-0000-4000-8000-0000000000f3', $2, 'Fora', '961222333', NULL)`, [hub, other]);
    const byPhone = await db.query<{ name: string }>("SELECT name FROM contact_find_by_phone($1, '+351961222333')", [hub]);
    expect(byPhone.rows).toEqual([{ name: "Cliente Marta" }]);
    const byWhatsApp = await db.query<{ name: string }>("SELECT name FROM contact_find_by_phone($1, '+351962444555')", [hub]);
    expect(byWhatsApp.rows).toEqual([{ name: "Cliente Rui" }]);
    expect((await db.query("SELECT 1 FROM contact_find_by_phone($1, '+351961222333')", [other])).rows).toHaveLength(0);
    await db.exec("UPDATE contacts SET archived_at = now() WHERE name = 'Cliente Marta'");
    expect((await db.query("SELECT 1 FROM contact_find_by_phone($1, '+351961222333')", [hub])).rows).toHaveLength(0);
  });
});
