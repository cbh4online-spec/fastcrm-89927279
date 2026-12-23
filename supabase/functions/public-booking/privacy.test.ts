import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { stub } from "https://deno.land/std@0.224.0/testing/mock.ts";

Deno.test("save_lead associa no servidor mas não revela nome nem id da ficha CRM", async () => {
  let handler: ((req: Request) => Promise<Response>) | undefined;
  let linkedMetadata: unknown;
  let createdCrmLeads = 0;
  const serve = stub(Deno, "serve", ((fn: typeof handler) => { handler = fn; return {}; }) as typeof Deno.serve);
  const env = stub(Deno.env, "get", (name: string) => name === "SUPABASE_URL" ? "https://booking.test" : "test-only-not-a-real-key");
  const fetchMock = stub(globalThis, "fetch", async (input, init) => {
    const request = new Request(input, init);
    const path = new URL(request.url).pathname;
    const json = (data: unknown) => new Response(JSON.stringify(data), { status: 200, headers: { "Content-Type": "application/json" } });
    if (path === "/rest/v1/booking_pages") return json({ id: "page", workspace_id: "ws", is_active: true });
    if (path === "/rest/v1/booking_leads" && request.method === "POST") return json({ id: "booking-only-id" });
    if (path === "/rest/v1/rpc/lead_find_existing") return json([{ id: "private-crm-id", name: "Nome privado", matched_by: "phone" }]);
    if (path === "/rest/v1/booking_leads" && request.method === "PATCH") {
      linkedMetadata = await request.json();
      return new Response(null, { status: 204 });
    }
    if (path === "/rest/v1/leads" && request.method === "POST") createdCrmLeads++;
    throw new Error(`Pedido inesperado: ${request.method} ${path}`);
  });
  try {
    await import("./index.ts");
    if (!handler) throw new Error("Handler não registado");
    const response = await handler(new Request("https://booking.test/functions/v1/public-booking", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save_lead", booking_page_id: "page", guest_name: "Visitante", guest_email: "visitor@example.test", guest_phone: "00351 912 345 678" }),
    }));
    assertEquals(response.status, 200);
    assertEquals(await response.json(), { success: true, lead_id: "booking-only-id" });
    assertEquals(linkedMetadata, { metadata: { crm_record_type: "lead", crm_record_id: "private-crm-id", crm_record_name: "Nome privado" } });
    assertEquals(createdCrmLeads, 0);
  } finally {
    fetchMock.restore(); env.restore(); serve.restore();
  }
});