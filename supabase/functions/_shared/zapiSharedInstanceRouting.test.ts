import { assertEquals } from "jsr:@std/assert@1";
import { chooseZapiTargetWorkspace, threadKeysForPhone } from "./zapiSharedInstanceRouting.ts";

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

Deno.test("grupos ficam sempre no workspace do URL", () => {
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
