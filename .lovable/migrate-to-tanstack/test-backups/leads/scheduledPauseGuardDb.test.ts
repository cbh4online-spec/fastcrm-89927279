// Runs only in an isolated database; never touches real leads or messages.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";

const ws = "00000000-0000-0000-0000-000000000001";
const soft = "00000000-0000-0000-0000-0000000000a1";
const hard = "00000000-0000-0000-0000-0000000000a2";
const free = "00000000-0000-0000-0000-0000000000a3";
let db: PGlite;

async function schedule(lead: string, metadata: Record<string, unknown>, phone = "+351000000000") {
  const r = await db.query<{ status: string; last_error: string | null }>(
    "INSERT INTO whatsapp_scheduled_messages(workspace_id, lead_id, to_phone, metadata) VALUES ($1,$2,$3,$4::jsonb) RETURNING status, last_error",
    [ws, lead, phone, JSON.stringify(metadata)],
  );
  return r.rows[0];
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TABLE leads(id uuid PRIMARY KEY, workspace_id uuid, contact_paused boolean DEFAULT false, contact_pause_hard boolean DEFAULT false, phone text, preferred_contact_phone text);
    CREATE TABLE whatsapp_scheduled_messages(id serial PRIMARY KEY, workspace_id uuid, lead_id uuid, to_phone text, status text DEFAULT 'pending', last_error text, metadata jsonb DEFAULT '{}');
    INSERT INTO leads VALUES ('${soft}','${ws}',true,false,'+351911111111',NULL), ('${hard}','${ws}',true,true,'+351922222222',NULL), ('${free}','${ws}',false,false,'+351933333333',NULL);
    CREATE FUNCTION public.lead_contact_blocked(p_workspace uuid, p_lead uuid, p_phone text) RETURNS boolean LANGUAGE sql STABLE AS $$
      SELECT EXISTS (SELECT 1 FROM public.leads l WHERE l.workspace_id = p_workspace AND l.contact_paused
        AND (l.id = p_lead OR right(regexp_replace(coalesce(l.phone,''),'\\D','','g'),9) = right(regexp_replace(coalesce(p_phone,''),'\\D','','g'),9))) $$;`);
  await db.exec(readFileSync("drizzle/migrations/0258_scheduled_whatsapp_pause_confirmed.sql", "utf8"));
  await db.exec(`CREATE TRIGGER whatsapp_scheduled_contact_pause BEFORE INSERT OR UPDATE ON public.whatsapp_scheduled_messages
    FOR EACH ROW EXECUTE FUNCTION public.whatsapp_scheduled_contact_pause_guard();`);
}, 30000);
afterAll(async () => { await db.close(); });

it("keeps a schedule the person confirmed for a «sem interesse» lead", async () => {
  expect((await schedule(soft, { dispatch: "browser", contact_pause_confirmed: true })).status).toBe("pending");
});

it("still lets it be claimed for sending later", async () => {
  const r = await db.query<{ status: string }>(
    "UPDATE whatsapp_scheduled_messages SET metadata = metadata || '{\"browser_state\":\"sending\"}' WHERE lead_id = $1 AND status = 'pending' RETURNING status", [soft]);
  expect(r.rows[0].status).toBe("pending");
});

it("cancels a schedule for a paused lead without the confirmation", async () => {
  const row = await schedule(soft, { dispatch: "browser" });
  expect(row.status).toBe("cancelled");
  expect(row.last_error).toContain("pausa de contacto");
});

it("cancels a confirmed schedule that would not leave the person's own session", async () => {
  expect((await schedule(soft, { contact_pause_confirmed: true })).status).toBe("cancelled");
});

it("always cancels for a «não contactar» lead, even when confirmed", async () => {
  expect((await schedule(hard, { dispatch: "browser", contact_pause_confirmed: true })).status).toBe("cancelled");
  expect((await schedule(soft, { dispatch: "browser", contact_pause_confirmed: true }, "+351 922 222 222")).status).toBe("cancelled");
});

it("leaves schedules for leads without a pause alone", async () => {
  expect((await schedule(free, { dispatch: "browser" }, "+351933333333")).status).toBe("pending");
});
