import { assertEquals } from "jsr:@std/assert@1";
import { chooseZapiTargetWorkspace, resolveZapiTargetWorkspace, threadKeysForPhone } from "./zapiSharedInstanceRouting.ts";

const URL_WS = "ws-metodopare";
const OTHER = "ws-mymya-hub";

Deno.test("instância de um só workspace fica sempre no workspace do URL", () => {
  assertEquals(
    chooseZapiTargetWorkspace({
      defaultWorkspaceId: URL_WS,
      isGroup: false,
      sharingWorkspaceIds: [URL_WS],
      candidates: [{ workspaceId: URL_WS, lastOutboundAt: "2026-12-01T10:00:00Z" }],
    }),
    URL_WS,
  );
});

Deno.test("instância partilhada: vai para quem escreveu por último", () => {
  assertEquals(
    chooseZapiTargetWorkspace({
      defaultWorkspaceId: URL_WS,
      isGroup: false,
      sharingWorkspaceIds: [URL_WS, OTHER],
      candidates: [
        { workspaceId: URL_WS, lastOutboundAt: "2026-11-30T10:00:00Z" },
        { workspaceId: OTHER, lastOutboundAt: "2026-12-01T09:00:00Z" },
      ],
    }),
    OTHER,
  );
});

Deno.test("instância partilhada: o workspace do URL ganha quando escreveu por último", () => {
  assertEquals(
    chooseZapiTargetWorkspace({
      defaultWorkspaceId: URL_WS,
      isGroup: false,
      sharingWorkspaceIds: [URL_WS, OTHER],
      candidates: [
        { workspaceId: URL_WS, lastOutboundAt: "2026-12-02T10:00:00Z" },
        { workspaceId: OTHER, lastOutboundAt: "2026-12-01T09:00:00Z" },
      ],
    }),
    URL_WS,
  );
});

Deno.test("sem conversa/outbound em nenhum workspace fica no workspace do URL", () => {
  assertEquals(
    chooseZapiTargetWorkspace({
      defaultWorkspaceId: URL_WS,
      isGroup: false,
      sharingWorkspaceIds: [URL_WS, OTHER],
      candidates: [],
    }),
    URL_WS,
  );
  assertEquals(
    chooseZapiTargetWorkspace({
      defaultWorkspaceId: URL_WS,
      isGroup: false,
      sharingWorkspaceIds: [URL_WS, OTHER],
      candidates: [{ workspaceId: OTHER, lastOutboundAt: null }],
    }),
    URL_WS,
  );
});

Deno.test("grupo sem regra fica no workspace do URL", () => {
  assertEquals(
    chooseZapiTargetWorkspace({
      defaultWorkspaceId: URL_WS,
      isGroup: true,
      sharingWorkspaceIds: [URL_WS, OTHER],
      candidates: [{ workspaceId: OTHER, lastOutboundAt: "2026-12-01T09:00:00Z" }],
    }),
    URL_WS,
  );
});

Deno.test("grupo com regra vai para o workspace escolhido", () => {
  assertEquals(
    chooseZapiTargetWorkspace({
      defaultWorkspaceId: URL_WS,
      isGroup: true,
      groupTargetWorkspaceId: OTHER,
      sharingWorkspaceIds: [URL_WS, OTHER],
      candidates: [],
    }),
    OTHER,
  );
});

Deno.test("regra para workspace fora da instância é ignorada", () => {
  assertEquals(
    chooseZapiTargetWorkspace({
      defaultWorkspaceId: URL_WS,
      isGroup: true,
      groupTargetWorkspaceId: "ws-estranho",
      sharingWorkspaceIds: [URL_WS, OTHER],
      candidates: [],
    }),
    URL_WS,
  );
});

Deno.test("empate: o workspace do URL ganha", () => {
  const ts = "2026-12-01T09:00:00Z";
  assertEquals(
    chooseZapiTargetWorkspace({
      defaultWorkspaceId: URL_WS,
      isGroup: false,
      sharingWorkspaceIds: [URL_WS, OTHER],
      candidates: [
        { workspaceId: OTHER, lastOutboundAt: ts },
        { workspaceId: URL_WS, lastOutboundAt: ts },
      ],
    }),
    URL_WS,
  );
});

Deno.test("ignora workspaces que não partilham a instância e datas inválidas", () => {
  assertEquals(
    chooseZapiTargetWorkspace({
      defaultWorkspaceId: URL_WS,
      isGroup: false,
      sharingWorkspaceIds: [URL_WS, OTHER],
      candidates: [
        { workspaceId: "ws-estranho", lastOutboundAt: "2026-12-02T23:00:00Z" },
        { workspaceId: OTHER, lastOutboundAt: "data-invalida" },
      ],
    }),
    URL_WS,
  );
});

Deno.test("chaves de conversa: dígitos e +dígitos", () => {
  assertEquals(threadKeysForPhone("+351 912 573 978"), ["351912573978", "+351912573978"]);
  assertEquals(threadKeysForPhone(""), []);
});

// Cliente falso mínimo: cada tabela devolve linhas conforme os filtros pedidos.
// deno-lint-ignore no-explicit-any
function fakeAdmin(tables: Record<string, (filters: unknown[][]) => unknown[]>): any {
  return {
    from(table: string) {
      const filters: unknown[][] = [];
      // deno-lint-ignore no-explicit-any
      const q: any = {
        select: () => q,
        order: () => q,
        limit: () => q,
        eq: (k: string, v: unknown) => (filters.push(["eq", k, v]), q),
        neq: (k: string, v: unknown) => (filters.push(["neq", k, v]), q),
        in: (k: string, v: unknown) => (filters.push(["in", k, v]), q),
        is: (k: string, v: unknown) => (filters.push(["is", k, v]), q),
        then: (resolve: (r: unknown) => void) => resolve({ data: tables[table]?.(filters) ?? [], error: null }),
      };
      return q;
    },
  };
}

const sharedConns = () => [
  { id: "c1", workspace_id: URL_WS, instance_id: "I" },
  { id: "c2", workspace_id: OTHER, instance_id: "I" },
];

Deno.test("mensagem só com LID vai para o workspace da conversa com esse LID", async () => {
  const admin = fakeAdmin({
    whatsapp_zapi_connections: sharedConns,
    conversations: (f) => f.some((x) => x[1] === "channel_metadata->>chat_lid" && x[2] === "4642943565855") ? [{ workspace_id: OTHER }] : [],
  });
  const r = await resolveZapiTargetWorkspace(admin, {
    defaultConnection: { id: "c1", workspace_id: URL_WS, instance_id: "I" },
    isGroup: false,
    phoneDigits: "",
    chatLid: "4642943565855",
  });
  assertEquals([r.workspaceId, r.rerouted], [OTHER, true]);
});

Deno.test("LID desconhecido fica no workspace do URL", async () => {
  const admin = fakeAdmin({ whatsapp_zapi_connections: sharedConns, conversations: () => [] });
  const r = await resolveZapiTargetWorkspace(admin, {
    defaultConnection: { id: "c1", workspace_id: URL_WS, instance_id: "I" },
    isGroup: false,
    phoneDigits: "",
    chatLid: "999",
  });
  assertEquals([r.workspaceId, r.rerouted], [URL_WS, false]);
});

Deno.test("resolver consulta a regra do grupo e devolve a ligação do destino", async () => {
  const admin = fakeAdmin({
    whatsapp_zapi_connections: sharedConns,
    whatsapp_group_workspace_routes: (f) => f.some((x) => x[1] === "group_id" && x[2] === "G1")
      ? [{ target_workspace_id: OTHER }]
      : [],
  });
  const routed = await resolveZapiTargetWorkspace(admin, {
    defaultConnection: { id: "c1", workspace_id: URL_WS, instance_id: "I" },
    isGroup: true,
    groupId: "G1",
    phoneDigits: "",
  });
  assertEquals([routed.workspaceId, routed.connection.id, routed.rerouted], [OTHER, "c2", true]);

  const fallback = await resolveZapiTargetWorkspace(admin, {
    defaultConnection: { id: "c1", workspace_id: URL_WS, instance_id: "I" },
    isGroup: true,
    groupId: "G2",
    phoneDigits: "",
  });
  assertEquals([fallback.workspaceId, fallback.connection.id, fallback.rerouted], [URL_WS, "c1", false]);
});
