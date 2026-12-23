import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

// Execute the real merge/undo/classification SQL in an isolated database.
// The fixture intentionally has an outgoing CRM link, unlike myMYA Hub today.
const ws = "430c7917-8398-4c71-9c2d-d39389ad04e5";
const buyer = "00000000-0000-4000-8000-000000000010";
const principal = "00000000-0000-4000-8000-000000000001";
const secondary = "00000000-0000-4000-8000-000000000002";
let db: PGlite;
function definition(path: string, name: string, delimiter = "$function$") {
  const text = readFileSync(path, "utf8");
  const start = text.indexOf(`CREATE OR REPLACE FUNCTION public.${name}(`);
  if (start < 0) throw new Error(`Missing function ${name}`);
  const body = text.indexOf(delimiter, start);
  const end = text.indexOf(delimiter, body + delimiter.length);
  return text.slice(start, end + delimiter.length + 1);
}
async function count(table: string, where = "true") {
  const result = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${table} WHERE ${where}`);
  return result.rows[0]?.n;
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE TABLE leads (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, name text,
      phone text, email text, company_name text, city text, notes text, tags text[],
      tax_id text, status text, lead_type text, source text,
      created_at timestamptz DEFAULT now(), first_contacted_at timestamptz, last_contact_at timestamptz,
      contact_paused boolean, contact_pause_hard boolean, is_blocked boolean,
      archived_at timestamptz, archived_by uuid, archive_reason text, merged_into_lead_id uuid
    );
    CREATE TABLE lead_merge_log (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), batch_id uuid, workspace_id uuid, norm_phone text,
      principal_lead_id uuid, secondary_lead_id uuid, moved jsonb, principal_before jsonb,
      secondary_before jsonb, details jsonb, undone_at timestamptz
    );
    CREATE TABLE tasks (id uuid PRIMARY KEY, workspace_id uuid, related_type text, related_id uuid,
      status text, sequence_id uuid, sequence_enrollment_id uuid, sequence_stopped_at timestamptz);
    CREATE TABLE task_sequence_enrollments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid,
      lead_id uuid, sequence_id uuid, status text, stop_reason text, stopped_at timestamptz, next_run_at timestamptz);
    CREATE TABLE sequence_message_log (id uuid PRIMARY KEY, workspace_id uuid, lead_id uuid, task_id uuid, status text, error_message text);
    CREATE TABLE opportunities (id uuid PRIMARY KEY, lead_id uuid);
    CREATE TABLE conversations (id uuid PRIMARY KEY, lead_id uuid);
    CREATE TABLE custom_field_values (id uuid PRIMARY KEY, entity_id uuid, custom_field_id uuid);
    CREATE TABLE outreach_validations (id uuid PRIMARY KEY, workspace_id uuid, entity_type text, entity_id uuid);
    CREATE TABLE workspace_record_links (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), link_id uuid,
      entity_type text, source_id uuid, target_id uuid, UNIQUE(link_id, entity_type, source_id));
    CREATE TABLE professional_prospecting_profiles (id uuid PRIMARY KEY, converted_lead_id uuid);
    CREATE TABLE workspace_supply_links (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), supplier_workspace_id uuid,
      buyer_workspace_id uuid, origin_label text, active boolean, sync_crm boolean);
    CREATE FUNCTION _lead_merge_require_privileged() RETURNS void LANGUAGE sql AS 'SELECT';
    CREATE FUNCTION sj_norm_phone(text) RETURNS text LANGUAGE sql IMMUTABLE AS 'SELECT $1';
    CREATE FUNCTION unaccent_safe(text) RETURNS text LANGUAGE sql IMMUTABLE AS 'SELECT $1';
  `);
  for (const name of ["lead_dedupe_name_norm", "lead_dedupe_name_generic", "lead_dedupe_names_safe", "_lead_merge_apply", "lead_merge_undo"]) {
    await db.exec(definition("drizzle/migrations/0277_lead_phone_merge_and_review.sql", name));
  }
  await db.exec(definition("drizzle/migrations/0278_lead_dedupe_classify_companies.sql", "lead_dedupe_classify"));
  await db.exec(definition("drizzle/migrations/0158_crm_sync_non_destructive.sql", "crm_sync_to_linked_workspace", "$$"));
  await db.exec(readFileSync("drizzle/migrations/0279_lead_merge_review_safety.sql", "utf8"));
  await db.exec(`
    INSERT INTO leads (id, workspace_id, name, phone, email) VALUES
      ('${principal}', '${ws}', 'Ana Silva', '+351912345678', NULL),
      ('${secondary}', '${ws}', 'Ana Silva', '+351912345678', 'ana@example.test');
    INSERT INTO workspace_supply_links (supplier_workspace_id, buyer_workspace_id, origin_label, active, sync_crm)
      VALUES ('${ws}', '${buyer}', 'QA', true, true);
    CREATE TRIGGER sync AFTER UPDATE OF name, email, phone ON leads
      FOR EACH ROW EXECUTE FUNCTION crm_sync_to_linked_workspace();
  `);
});
beforeEach(async () => { await db.exec("BEGIN"); });
afterEach(async () => { await db.exec("ROLLBACK"); });
afterAll(async () => { await db.close(); });

describe("merge review safety", () => {
  it("merges and undoes email without writing into the linked workspace, then restores normal sync", async () => {
    await db.query("SELECT _lead_merge_apply($1, $2, $3, $4::uuid[], gen_random_uuid())", [ws, "+351912345678", principal, [secondary]]);
    expect(await count("leads", `workspace_id='${buyer}'`)).toBe(0);
    expect(await count("leads", `id='${secondary}' AND archived_at IS NOT NULL`)).toBe(1);
    await db.exec("SELECT lead_merge_undo(id) FROM lead_merge_log");
    expect(await count("leads", `workspace_id='${buyer}'`)).toBe(0);
    expect(await count("leads", `id='${secondary}' AND archived_at IS NULL AND email='ana@example.test'`)).toBe(1);
    await db.exec(`UPDATE leads SET email='edited@example.test' WHERE id='${principal}'`);
    expect(await count("leads", `workspace_id='${buyer}' AND email='edited@example.test'`)).toBe(1);
  });

  it.each(["active", "paused"])("classifies a secondary %s enrollment in the same sequence as review", async (status) => {
    await db.query(`INSERT INTO task_sequence_enrollments (workspace_id, lead_id, sequence_id, status)
      VALUES ($1, $2, $4, $5), ($1, $3, $4, $5)`, [ws, principal, secondary, buyer, status]);
    const result = await db.query<{ group_class: string; review_reason: string }>("SELECT group_class, review_reason FROM lead_dedupe_classify($1)", [ws]);
    expect(result.rows).toHaveLength(2);
    expect(result.rows.every(r => r.group_class === "review" && r.review_reason === "inscricao_ativa_noutra_lead")).toBe(true);
  });

  it("refuses a stale merge selection with an active secondary enrollment", async () => {
    await db.query("INSERT INTO task_sequence_enrollments(workspace_id,lead_id,status) VALUES($1,$2,'active')", [ws, secondary]);
    await expect(db.query("SELECT _lead_merge_apply($1,$2,$3,$4::uuid[],gen_random_uuid())", [ws, "+351912345678", principal, [secondary]])).rejects.toThrow("inscricao_ativa_noutra_lead");
  });
});