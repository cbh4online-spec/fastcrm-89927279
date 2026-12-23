// Acesso ao whatsapp-pro-webhook: o token da instância é sempre obrigatório.
// As dependências são injetadas, por isso nenhum teste toca na base de dados.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

Deno.env.set("SUPABASE_URL", "https://stub.supabase.co");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-key");

const { handleRequest } = await import("./index.ts");

const WS_A = "11111111-1111-4111-8111-111111111111";
const WS_B = "22222222-2222-4222-8222-222222222222";
const INST_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const INST_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const INST_NO_TOKEN = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

const instances = [
  { id: INST_A, workspace_id: WS_A, webhook_token: "token-a", provider_name: "zapi" },
  { id: INST_B, workspace_id: WS_B, webhook_token: "token-b", provider_name: "zapi" },
  { id: INST_NO_TOKEN, workspace_id: WS_A, webhook_token: null, provider_name: "zapi" },
];

function setup(opts: { lookupFails?: boolean } = {}) {
  const calls = { resolve: 0, audit: [] as string[], processed: [] as string[] };
  const deps = {
    resolveInstance: (id: string | null, ws: string | null) => {
      calls.resolve++;
      if (opts.lookupFails) return Promise.reject(new Error("db down"));
      return Promise.resolve(instances.find((i) => (id ? i.id === id : i.workspace_id === ws)) ?? null);
    },
    audit: (e: { outcome: string }) => { calls.audit.push(e.outcome); return Promise.resolve(); },
    process: (d: { instance: { id: string } }) => {
      calls.processed.push(d.instance.id);
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    },
  };
  return { calls, deps };
}

function req(query: Record<string, string>, headers: Record<string, string> = {}) {
  const u = new URL("https://stub.local/whatsapp-pro-webhook");
  for (const [k, v] of Object.entries(query)) u.searchParams.set(k, v);
  return new Request(u, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ phone: "351900000000", text: "olá" }),
  });
}

const t = (name: string, fn: () => Promise<void>) =>
  Deno.test({ name, sanitizeOps: false, sanitizeResources: false, fn });

async function refused(res: Response, calls: ReturnType<typeof setup>["calls"]) {
  assertEquals(res.status, 401);
  assertEquals(await res.json(), { ok: false, error: "unauthorized" });
  assertEquals(calls.processed, []);
}

t("instância sem token configurado é recusada, com ou sem token no pedido", async () => {
  const a = setup();
  await refused(await handleRequest(req({ instance_id: INST_NO_TOKEN, token: "qualquer" }), a.deps), a.calls);
  const b = setup();
  await refused(await handleRequest(req({ instance_id: INST_NO_TOKEN }), b.deps), b.calls);
  assertEquals(b.calls.resolve, 0); // sem token no pedido nem chega a ler a instância
});

t("pedido sem token é recusado", async () => {
  const { calls, deps } = setup();
  await refused(await handleRequest(req({ instance_id: INST_A }), deps), calls);
});

t("token errado é recusado", async () => {
  const { calls, deps } = setup();
  await refused(await handleRequest(req({ instance_id: INST_A, token: "token-x" }), deps), calls);
  assertEquals(calls.audit, ["invalid"]);
});

t("token de outra instância é recusado", async () => {
  const { calls, deps } = setup();
  await refused(await handleRequest(req({ instance_id: INST_A, token: "token-b" }), deps), calls);
});

t("instância de outro workspace é recusada mesmo com o token certo", async () => {
  const { calls, deps } = setup();
  await refused(await handleRequest(req({ instance_id: INST_B, workspace_id: WS_A, token: "token-b" }), deps), calls);
});

t("instância inexistente, ids inválidos ou sem instância são recusados", async () => {
  const a = setup();
  await refused(await handleRequest(req({ instance_id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", token: "token-a" }), a.deps), a.calls);
  const b = setup();
  await refused(await handleRequest(req({ instance_id: "x' or 1=1", token: "token-a" }), b.deps), b.calls);
  assertEquals(b.calls.resolve, 0);
  const c = setup();
  await refused(await handleRequest(req({ token: "token-a" }), c.deps), c.calls);
  assertEquals(c.calls.resolve, 0);
});

t("falha ao ler a instância recusa (fail-closed)", async () => {
  const { calls, deps } = setup({ lookupFails: true });
  await refused(await handleRequest(req({ instance_id: INST_A, token: "token-a" }), deps), calls);
});

t("token certo é aceite, por parâmetro, por cabeçalho e só com o workspace", async () => {
  const { calls, deps } = setup();
  assertEquals((await handleRequest(req({ instance_id: INST_A, workspace_id: WS_A, token: "token-a" }), deps)).status, 200);
  assertEquals((await handleRequest(req({ instance_id: INST_A }, { "x-webhook-token": "token-a" }), deps)).status, 200);
  assertEquals((await handleRequest(req({ workspace_id: WS_B, token: "token-b" }), deps)).status, 200);
  assertEquals(calls.processed, [INST_A, INST_A, INST_B]);
  assertEquals(calls.audit, ["valid", "valid", "valid"]);
});
