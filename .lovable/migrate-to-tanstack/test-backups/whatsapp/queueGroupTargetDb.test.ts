// Runs only in an isolated database; never touches the real queue.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";

const ws = "00000000-0000-0000-0000-000000000001";
const otherWs = "00000000-0000-0000-0000-000000000002";
const user = "00000000-0000-0000-0000-0000000000u1".replace("u", "a");
const lead = "00000000-0000-0000-0000-0000000000b1";
const contact = "00000000-0000-0000-0000-0000000000c1";
const group = "120363430376271432-group";
let db: PGlite;

const insert = (cols: Record<string, unknown>) => {
  const keys = Object.keys(cols);
  return db.query(
    `INSERT INTO public.whatsapp_scheduled_messages(${keys.join(",")}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(",")})`,
    Object.values(cols),
  );
};
const asUser = async (fn: () => Promise<unknown>) => {
  await db.exec(`SET ROLE authenticated; SET request.jwt.claim.sub = '${user}';`);
  try { return await fn(); } finally { await db.exec("RESET ROLE"); }
};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO authenticated; GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
    CREATE TABLE public.workspace_members(workspace_id uuid, user_id uuid);
    CREATE FUNCTION public.is_workspace_member(_user_id uuid, _workspace_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$
      SELECT EXISTS (SELECT 1 FROM public.workspace_members m WHERE m.workspace_id = _workspace_id AND m.user_id = _user_id) $$;
    CREATE TABLE public.whatsapp_zapi_groups(workspace_id uuid, group_id text);
    CREATE TABLE public.conversations(workspace_id uuid, channel text, external_thread_id text, channel_metadata jsonb);
    CREATE TABLE public.whatsapp_scheduled_messages(id serial PRIMARY KEY, workspace_id uuid NOT NULL, created_by uuid, lead_id uuid, contact_id uuid,
      to_phone text NOT NULL, body text, status text NOT NULL DEFAULT 'pending', metadata jsonb DEFAULT '{}', updated_at timestamptz DEFAULT now());
    CREATE FUNCTION public.noop() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
    CREATE TRIGGER trg_wa_scheduled_updated_at BEFORE UPDATE ON public.whatsapp_scheduled_messages FOR EACH ROW EXECUTE FUNCTION public.noop();
    CREATE TRIGGER whatsapp_scheduled_contact_pause BEFORE INSERT OR UPDATE ON public.whatsapp_scheduled_messages FOR EACH ROW EXECUTE FUNCTION public.noop();
    ALTER TABLE public.whatsapp_scheduled_messages ENABLE ROW LEVEL SECURITY;
    CREATE POLICY wa_sched_select_members ON public.whatsapp_scheduled_messages FOR SELECT USING (public.is_workspace_member(auth.uid(), workspace_id));
    CREATE POLICY wa_sched_insert_members ON public.whatsapp_scheduled_messages FOR INSERT WITH CHECK (public.is_workspace_member(auth.uid(), workspace_id) AND created_by = auth.uid());
    CREATE POLICY wa_sched_update_members ON public.whatsapp_scheduled_messages FOR UPDATE USING (public.is_workspace_member(auth.uid(), workspace_id));
    GRANT ALL ON public.whatsapp_scheduled_messages TO authenticated; GRANT USAGE ON SEQUENCE public.whatsapp_scheduled_messages_id_seq TO authenticated;
    INSERT INTO public.workspace_members VALUES ('${ws}','${user}'), ('${otherWs}','${user}');
    INSERT INTO public.whatsapp_zapi_groups VALUES ('${ws}','${group}');
    INSERT INTO public.whatsapp_scheduled_messages(workspace_id, lead_id, contact_id, to_phone, status) VALUES
      ('${ws}','${lead}',NULL,'+351911111111','sent'), ('${ws}',NULL,'${contact}','+351922222222','pending'),
      ('${ws}','${lead}',NULL,'${group}','failed');`);
  await db.exec(readFileSync("drizzle/migrations/0263_whatsapp_queue_group_target.sql", "utf8"));
}, 30000);
afterAll(async () => { await db.close(); });

it("keeps existing rows valid and only fills their target type", async () => {
  const r = await db.query<{ target_type: string; status: string; group_id: string | null }>(
    "SELECT target_type, status, group_id FROM public.whatsapp_scheduled_messages ORDER BY id");
  expect(r.rows).toEqual([
    { target_type: "lead", status: "sent", group_id: null },
    { target_type: "contact", status: "pending", group_id: null },
    { target_type: "lead", status: "failed", group_id: null },
  ]);
});

it("still accepts individual rows, with the target type defaulting to lead", async () => {
  await asUser(() => insert({ workspace_id: ws, created_by: user, lead_id: lead, to_phone: "+351933333333" }));
  await asUser(() => insert({ workspace_id: ws, created_by: user, contact_id: contact, to_phone: "+351944444444", target_type: "contact" }));
});

it("accepts a group row for a group of the workspace, with an optional quoted message", async () => {
  await asUser(() => insert({ workspace_id: ws, created_by: user, to_phone: group, target_type: "group", group_id: group, reply_to_message_id: "3EB0ABC" }));
});

it("refuses a group row without a group id", async () => {
  await expect(insert({ workspace_id: ws, created_by: user, to_phone: group, target_type: "group" })).rejects.toThrow(/group_target_check/);
});

it("refuses a group id that does not end in -group, or a group row tied to a lead or contact", async () => {
  await expect(insert({ workspace_id: ws, to_phone: "120363430376271432", target_type: "group", group_id: "120363430376271432" })).rejects.toThrow(/group_target_check/);
  await expect(insert({ workspace_id: ws, to_phone: group, target_type: "group", group_id: group, lead_id: lead })).rejects.toThrow(/group_target_check/);
  await expect(insert({ workspace_id: ws, to_phone: group, target_type: "group", group_id: group, contact_id: contact })).rejects.toThrow(/group_target_check/);
});

it("refuses a group id on an individual row and an unknown target type", async () => {
  await expect(insert({ workspace_id: ws, lead_id: lead, to_phone: "+351911111111", group_id: group })).rejects.toThrow(/group_target_check/);
  await expect(insert({ workspace_id: ws, to_phone: "+351911111111", target_type: "broadcast" })).rejects.toThrow(/target_type_check/);
});

it("refuses a group of another workspace, even for a member of both", async () => {
  await expect(asUser(() => insert({ workspace_id: otherWs, created_by: user, to_phone: group, target_type: "group", group_id: group })))
    .rejects.toThrow(/row-level security/);
});

it("refuses turning a queued row into a group row of another workspace's group", async () => {
  await expect(asUser(() => db.query(
    "UPDATE public.whatsapp_scheduled_messages SET target_type='group', group_id=$1, to_phone=$1, lead_id=NULL WHERE to_phone='+351933333333'",
    ["999999999999-group"]))).rejects.toThrow(/row-level security/);
});

it("recognises a group known only through its conversation", async () => {
  const g = "120363000000000001-group";
  await db.query("INSERT INTO public.conversations VALUES ($1,'whatsapp',$2,'{\"is_group\":\"true\"}')", [ws, g]);
  await asUser(() => insert({ workspace_id: ws, created_by: user, to_phone: g, target_type: "group", group_id: g }));
});
