// Acesso ao ingest-product-signal: só sessão de um membro do workspace.
// As dependências são injetadas, por isso nenhum teste toca na base de dados.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

Deno.env.set("SUPABASE_URL", "https://stub.supabase.co");
Deno.env.set("SUPABASE_ANON_KEY", "anon-key");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-key");

const { handleRequest } = await import("./index.ts");

const WS_A = "11111111-1111-4111-8111-111111111111";
const WS_B = "22222222-2222-4222-8222-222222222222";
const MEMBER_OF_A = "user-a";

function setup(userId: string | null = MEMBER_OF_A) {
  const calls = { authenticate: 0, isMember: 0, ingest: [] as string[] };
  const deps = {
    authenticate: () => { calls.authenticate++; return Promise.resolve(userId); },
    isMember: (u: string, ws: string) => { calls.isMember++; return Promise.resolve(u === MEMBER_OF_A && ws === WS_A); },
    ingest: (ws: string) => { calls.ingest.push(ws); return Promise.resolve({ success: true, signal_id: "s1" }); },
  };
  return { calls, deps };
}

function req(headers: Record<string, string>, body: unknown = { email: "a@b.pt", event_type: "signup" }) {
  return new Request("https://stub.local/ingest-product-signal", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

Deno.test({ name: "chave inventada é recusada com 401, sem ler nem escrever", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { calls, deps } = setup();
  const res = await handleRequest(req({ "x-api-key": "qualquer-coisa", "x-workspace-id": WS_A }), deps);
  assertEquals(res.status, 401);
  assertEquals(await res.json(), { error: "Unauthorized" });
  assertEquals(calls, { authenticate: 0, isMember: 0, ingest: [] });
});

Deno.test({ name: "chave de outro workspace é recusada, mesmo com sessão válida", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { calls, deps } = setup();
  const res = await handleRequest(
    req({ "x-api-key": "chave-do-workspace-b", "x-workspace-id": WS_A, Authorization: "Bearer jwt" }),
    deps,
  );
  assertEquals(res.status, 401);
  await res.text();
  assertEquals(calls.ingest, []);
});

Deno.test({ name: "chave vazia também é recusada", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { calls, deps } = setup();
  const res = await handleRequest(req({ "x-api-key": "", "x-workspace-id": WS_A }), deps);
  assertEquals(res.status, 401);
  await res.text();
  assertEquals(calls.ingest, []);
});

Deno.test({ name: "sem sessão válida devolve 401", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { calls, deps } = setup(null);
  const res = await handleRequest(req({ "x-workspace-id": WS_A }), deps);
  assertEquals(res.status, 401);
  await res.text();
  assertEquals(calls.isMember, 0);
  assertEquals(calls.ingest, []);
});

Deno.test({ name: "utilizador de fora do workspace é recusado com 403", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { calls, deps } = setup();
  const res = await handleRequest(req({ Authorization: "Bearer jwt", "x-workspace-id": WS_B }), deps);
  assertEquals(res.status, 403);
  assertEquals(await res.json(), { error: "Forbidden" });
  assertEquals(calls.ingest, []);
});

Deno.test({ name: "workspace em falta ou inválido devolve 400 sem escrever", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { calls, deps } = setup();
  const res = await handleRequest(req({ Authorization: "Bearer jwt", "x-workspace-id": "x' or 1=1" }), deps);
  assertEquals(res.status, 400);
  await res.text();
  assertEquals(calls.ingest, []);
});

Deno.test({ name: "membro do workspace é aceite e escreve só no seu workspace", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { calls, deps } = setup();
  const res = await handleRequest(req({ Authorization: "Bearer jwt", "x-workspace-id": WS_A }), deps);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
  assertEquals(calls.ingest, [WS_A]);
});

Deno.test({ name: "erro interno não devolve a mensagem original", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { deps } = setup();
  deps.ingest = () => Promise.reject(new Error('relation "leads" violates constraint xyz'));
  const res = await handleRequest(req({ Authorization: "Bearer jwt", "x-workspace-id": WS_A }), deps);
  assertEquals(res.status, 500);
  assertEquals(await res.json(), { error: "Internal server error" });
});
