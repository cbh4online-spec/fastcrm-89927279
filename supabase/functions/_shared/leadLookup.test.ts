import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { existingLeadIdFromPhoneConflict, findExistingContact, findExistingLead, resolveInboundWhatsAppParty, recoverLeadFromPhoneConflict, whatsappDigitsToPhone } from "./leadLookup.ts";

Deno.test("número do WhatsApp passa a formato internacional", () => {
  assertEquals(whatsappDigitsToPhone("351912345678"), "+351912345678");
  assertEquals(whatsappDigitsToPhone("5511984237971"), "+5511984237971");
  assertEquals(whatsappDigitsToPhone("351 912 345 678@c.us"), "+351912345678");
});

Deno.test("sem número ou com LID demasiado longo não há telefone", () => {
  assertEquals(whatsappDigitsToPhone(""), null);
  assertEquals(whatsappDigitsToPhone(null), null);
  assertEquals(whatsappDigitsToPhone("12345"), null);
  assertEquals(whatsappDigitsToPhone("1234567890123456"), null);
});

Deno.test("recusa por telefone repetido devolve a lead existente", () => {
  const id = "8bf6e30f-e9fe-4c61-b782-6e4363b6e3d6";
  assertEquals(existingLeadIdFromPhoneConflict({ code: "23505", details: `existing_lead_id=${id}` }), id);
});

Deno.test("outros erros não são tratados como telefone repetido", () => {
  assertEquals(existingLeadIdFromPhoneConflict({ code: "23505", details: "Key (workspace_id, email)=(x, y) already exists." }), null);
  assertEquals(existingLeadIdFromPhoneConflict({ code: "42501", details: "existing_lead_id=8bf6e30f-e9fe-4c61-b782-6e4363b6e3d6" }), null);
  assertEquals(existingLeadIdFromPhoneConflict(null), null);
});

Deno.test("procura passa email e telefone à base de dados e devolve a lead", async () => {
  const calls: unknown[] = [];
  const admin = {
    rpc: (name: string, args: unknown) => {
      calls.push([name, args]);
      return Promise.resolve({ data: [{ id: "a", name: "Ana", matched_by: "phone" }], error: null });
    },
  };
  const r = await findExistingLead(admin, "ws", { email: " ", phone: " 912 345 678 " });
  assertEquals(r, { lead: { id: "a", name: "Ana", matched_by: "phone" }, error: null });
  assertEquals(calls, [["lead_find_existing", { p_workspace: "ws", p_email: null, p_phone: "912 345 678" }]]);
});

Deno.test("sem email nem telefone não consulta; falha de leitura não lança", async () => {
  let called = 0;
  const admin = { rpc: () => { called++; return Promise.resolve({ data: null, error: { message: "boom" } }); } };
  assertEquals(await findExistingLead(admin, "ws", {}), { lead: null, error: null });
  assertEquals(called, 0);
  assertEquals(await findExistingLead(admin, "ws", { phone: "912345678" }), { lead: null, error: "boom" });
});

Deno.test("formulários recuperam a lead recusada apenas no mesmo workspace e ativa", async () => {
  const id = "8bf6e30f-e9fe-4c61-b782-6e4363b6e3d6";
  const calls: unknown[] = [];
  const query = {
    select: (value: string) => { calls.push(["select", value]); return query; },
    eq: (key: string, value: string) => { calls.push(["eq", key, value]); return query; },
    is: (key: string, value: null) => { calls.push(["is", key, value]); return query; },
    maybeSingle: () => Promise.resolve({ data: { id, name: "Ana" }, error: null }),
  };
  const admin = { from: (table: string) => { calls.push(["from", table]); return query; } };
  assertEquals(await recoverLeadFromPhoneConflict(admin, "ws", { code: "23505", details: `existing_lead_id=${id}` }), { id, name: "Ana" });
  assertEquals(calls, [["from", "leads"], ["select", "id, name"], ["eq", "workspace_id", "ws"], ["eq", "id", id], ["is", "archived_at", null]]);
});

Deno.test("sem recusa específica não consulta nem muda criação noutros workspaces", async () => {
  const admin = { from: () => { throw new Error("não deve consultar"); } };
  assertEquals(await recoverLeadFromPhoneConflict(admin, "ws", null), null);
  assertEquals(await recoverLeadFromPhoneConflict(admin, "ws", { code: "23505", details: "email already exists" }), null);
});

Deno.test("número que só existe como contacto liga ao contacto e não cria lead", () => {
  assertEquals(resolveInboundWhatsAppParty({ id: "c1" }, null), { contactId: "c1", leadId: null, createLead: false });
});

Deno.test("com lead e contacto prefere o contacto e mantém a lead ligada", () => {
  assertEquals(resolveInboundWhatsAppParty({ id: "c1" }, { id: "l1" }), { contactId: "c1", leadId: "l1", createLead: false });
});

Deno.test("só lead usa a lead; sem ninguém cria lead", () => {
  assertEquals(resolveInboundWhatsAppParty(null, { id: "l1" }), { contactId: null, leadId: "l1", createLead: false });
  assertEquals(resolveInboundWhatsAppParty(null, null), { contactId: null, leadId: null, createLead: true });
});

Deno.test("procura de contacto passa o telefone à base de dados e nunca lança", async () => {
  const calls: unknown[] = [];
  const admin = { rpc: (name: string, args: unknown) => { calls.push([name, args]); return Promise.resolve({ data: [{ id: "c1", name: "Ana" }], error: null }); } };
  assertEquals(await findExistingContact(admin, "ws", " +351 912 345 678 "), { contact: { id: "c1", name: "Ana" }, error: null });
  assertEquals(calls, [["contact_find_by_phone", { p_workspace: "ws", p_phone: "+351 912 345 678" }]]);
  assertEquals(await findExistingContact(admin, "ws", ""), { contact: null, error: null });
  const failing = { rpc: () => Promise.reject(new Error("down")) };
  assertEquals(await findExistingContact(failing, "ws", "912345678"), { contact: null, error: "down" });
});
