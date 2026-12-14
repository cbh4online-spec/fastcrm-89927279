import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  checkGroupAvailability,
  groupLookupKeys,
  parseLiveGroupResponse,
  resolveSendTarget,
  zapiGroupRecipient,
  type GroupAvailabilityDeps,
  type KnownGroupRow,
} from "../../../../supabase/functions/_shared/whatsappGroupSend";
import { isZapiGroupSelectable } from "@/components/inbox/QuickWhatsAppZapiDialog";

// Nenhum teste fala com a Z-API: a leitura à instância é sempre uma função falsa.
const GROUP = "120363019502650977-group";
const LEGACY_GROUP = "5511999999999-1623281429";
const PHONE = "351912345678";
const WS_A = "11111111-2222-4333-8444-555555555555";
const WS_B = "99999999-8888-4777-8666-555555555555";

const groupConv = (id = GROUP) => ({ external_thread_id: id, channel_metadata: { is_group: true, group_id: id } });
const phoneConv = (phone = PHONE) => ({ external_thread_id: phone, channel_metadata: { phone } });

describe("identificador de grupo para a Z-API", () => {
  it("aceita o formato atual, o legado e @g.us", () => {
    expect(zapiGroupRecipient(GROUP)).toBe(GROUP);
    expect(zapiGroupRecipient(LEGACY_GROUP)).toBe(LEGACY_GROUP);
    expect(zapiGroupRecipient("120363019502650977@g.us")).toBe(GROUP);
  });

  it("nunca aceita um telefone, um LID ou texto como grupo", () => {
    for (const v of [PHONE, `+${PHONE}`, `${PHONE}@c.us`, "123456789@lid", "grupo", "", null, "abc-group", "1234-group"]) {
      expect(zapiGroupRecipient(v)).toBeNull();
    }
  });

  it("procura o mesmo grupo nas formas guardadas pelo webhook e pela sincronização", () => {
    expect(groupLookupKeys("120363019502650977@g.us")).toEqual([GROUP, "120363019502650977", "120363019502650977@g.us"]);
    expect(groupLookupKeys(PHONE)).toEqual([]);
  });
});

describe("destino do envio", () => {
  it("destinatário individual: telefone só com dígitos", () => {
    expect(resolveSendTarget({ phone: "+351 912 345 678" })).toEqual({ ok: true, kind: "phone", phone: PHONE });
    expect(resolveSendTarget({ conversation: phoneConv() })).toEqual({ ok: true, kind: "phone", phone: PHONE });
  });

  it("grupo: por id explícito ou pela conversa de grupo", () => {
    expect(resolveSendTarget({ groupId: GROUP })).toEqual({ ok: true, kind: "group", groupId: GROUP });
    expect(resolveSendTarget({ conversation: groupConv() })).toEqual({ ok: true, kind: "group", groupId: GROUP });
    expect(resolveSendTarget({ groupId: GROUP, conversation: groupConv() })).toMatchObject({ ok: true, kind: "group" });
  });

  it("identificador inválido é recusado (um telefone nunca passa por grupo)", () => {
    expect(resolveSendTarget({ groupId: PHONE })).toEqual({ ok: false, code: "INVALID_GROUP_ID" });
    expect(resolveSendTarget({ groupId: "qualquer-coisa" })).toEqual({ ok: false, code: "INVALID_GROUP_ID" });
  });

  it("um grupo nunca segue como contacto individual", () => {
    expect(resolveSendTarget({ phone: GROUP })).toEqual({ ok: false, code: "INVALID_RECIPIENT" });
  });

  it("grupo e conversa têm de coincidir", () => {
    expect(resolveSendTarget({ groupId: GROUP, conversation: phoneConv() })).toEqual({ ok: false, code: "CONVERSATION_TARGET_MISMATCH" });
    expect(resolveSendTarget({ groupId: LEGACY_GROUP, conversation: groupConv() })).toEqual({ ok: false, code: "CONVERSATION_TARGET_MISMATCH" });
    expect(resolveSendTarget({ phone: PHONE, conversation: groupConv() })).toEqual({ ok: false, code: "CONVERSATION_TARGET_MISMATCH" });
  });

  it("sem destino não envia", () => {
    expect(resolveSendTarget({})).toEqual({ ok: false, code: "NO_DESTINATION" });
  });
});

/** Base falsa: grupos guardados por workspace, como whatsapp_zapi_groups. */
function depsFor(
  workspaceId: string,
  rows: (KnownGroupRow & { workspace_id: string })[],
  live: GroupAvailabilityDeps["fetchLiveGroup"],
  instancePhone: string | null = null,
): GroupAvailabilityDeps {
  return {
    findKnownGroup: async (keys) => rows.find((r) => r.workspace_id === workspaceId && keys.includes(r.group_id)) ?? null,
    fetchLiveGroup: live,
    instancePhone,
  };
}

const liveOk = (participants: string[] | null = null) =>
  vi.fn(async () => ({ reachable: true as const, available: true, participants }));

describe("grupo disponível na instância", () => {
  it("permite quando a instância tem o grupo", async () => {
    const live = liveOk();
    const res = await checkGroupAvailability(GROUP, depsFor(WS_A, [{ workspace_id: WS_A, group_id: GROUP, status: "ACTIVE" }], live));
    expect(res).toEqual({ ok: true });
    expect(live).toHaveBeenCalledWith(GROUP);
  });

  it("instância sem acesso ao grupo: a leitura devolve 404", async () => {
    const live = vi.fn(async () => parseLiveGroupResponse(404, { error: "not found" }, GROUP));
    const res = await checkGroupAvailability(GROUP, depsFor(WS_A, [], live));
    expect(res).toEqual({ ok: false, code: "GROUP_NOT_AVAILABLE" });
  });

  it("instância sem acesso ao grupo: o número da instância não está nos participantes", async () => {
    const res = await checkGroupAvailability(GROUP, depsFor(WS_A, [], liveOk(["351900000001", "351900000002"]), "351911111111"));
    expect(res).toEqual({ ok: false, code: "GROUP_NOT_AVAILABLE" });
    const ok = await checkGroupAvailability(GROUP, depsFor(WS_A, [], liveOk(["351911111111@c.us"]), "351911111111"));
    expect(ok).toEqual({ ok: true });
  });

  it("grupo de que a instância saiu é recusado sem perguntar à Z-API", async () => {
    const live = liveOk();
    const res = await checkGroupAvailability(GROUP, depsFor(WS_A, [{ workspace_id: WS_A, group_id: GROUP, status: "LEFT" }], live));
    expect(res).toEqual({ ok: false, code: "GROUP_NOT_AVAILABLE" });
    expect(live).not.toHaveBeenCalled();
  });

  it("id da instância guardado como telefone não causa falsa ausência após confirmação live", async () => {
    const live = liveOk(["351925990747@c.us"]);
    expect(await checkGroupAvailability(GROUP, depsFor(WS_A, [], live, "3F2AB27A354CB2F2EFBFFA4054C6596D")))
      .toEqual({ ok: true });
    expect(live).toHaveBeenCalledWith(GROUP);
  });

  it("telefone inválido nunca dispensa confirmação de acesso pela instância", async () => {
    const live = vi.fn(async () => parseLiveGroupResponse(404, null, GROUP));
    expect(await checkGroupAvailability(GROUP, depsFor(WS_A, [], live, "3F2AB27A354CB2F2EFBFFA4054C6596D")))
      .toEqual({ ok: false, code: "GROUP_NOT_AVAILABLE" });
  });

  it("confirma o próprio participante oculto por LID através do dispositivo da mesma instância", async () => {
    const live = vi.fn(async () => parseLiveGroupResponse(200, {
      phone: GROUP, participants: [{ phone: '123456789012345@lid', lid: '123456789012345' }],
    }, GROUP));
    const deps = depsFor(WS_A, [], live, PHONE);
    deps.fetchInstanceIdentity = vi.fn(async () => ({ phone: PHONE, lid: '123456789012345@lid' }));
    expect(await checkGroupAvailability(GROUP, deps)).toEqual({ ok: true });
    expect(deps.fetchInstanceIdentity).toHaveBeenCalledOnce();
  });

  it("LID de outro dispositivo não autoriza o grupo", async () => {
    const deps = depsFor(WS_A, [], vi.fn(async () => parseLiveGroupResponse(200, {
      phone: GROUP, participants: [{ phone: '123456789012345@lid' }],
    }, GROUP)), PHONE);
    deps.fetchInstanceIdentity = async () => ({ lid: '999999999999999@lid' });
    expect(await checkGroupAvailability(GROUP, deps)).toEqual({ ok: false, code: 'GROUP_NOT_AVAILABLE' });
  });

  it("falha ao ler identidade do dispositivo mantém o envio bloqueado", async () => {
    const deps = depsFor(WS_A, [], vi.fn(async () => parseLiveGroupResponse(200, {
      phone: GROUP, participants: [{ phone: '123456789012345@lid' }],
    }, GROUP)), PHONE);
    deps.fetchInstanceIdentity = async () => null;
    expect(await checkGroupAvailability(GROUP, deps)).toEqual({ ok: false, code: 'GROUP_CHECK_FAILED' });
  });

  it("grupo só de administradores é recusado quando a instância não é admin", async () => {
    const rows = [{ workspace_id: WS_A, group_id: GROUP, status: "ACTIVE", admin_only_message: true, is_admin: false }];
    expect(await checkGroupAvailability(GROUP, depsFor(WS_A, rows, liveOk()))).toEqual({ ok: false, code: "GROUP_ADMIN_ONLY" });
  });

  it("falha de rede na confirmação não envia", async () => {
    const res = await checkGroupAvailability(GROUP, depsFor(WS_A, [], vi.fn(async () => parseLiveGroupResponse(503, null, GROUP))));
    expect(res).toEqual({ ok: false, code: "GROUP_CHECK_FAILED" });
  });

  it("resposta de outro grupo não confirma o pedido", () => {
    expect(parseLiveGroupResponse(200, { phone: LEGACY_GROUP }, GROUP)).toEqual({ reachable: true, available: false });
    expect(parseLiveGroupResponse(200, { phone: GROUP, participants: [{ phone: PHONE }] }, GROUP))
      .toMatchObject({ available: true, participants: [PHONE] });
  });
});

describe("isolamento entre workspaces", () => {
  it("a cópia de outro workspace nunca autoriza: decide sempre a instância deste workspace", async () => {
    const rows = [{ workspace_id: WS_B, group_id: GROUP, status: "ACTIVE" }];
    const live = vi.fn(async () => parseLiveGroupResponse(404, null, GROUP));
    expect(await checkGroupAvailability(GROUP, depsFor(WS_A, rows, live))).toEqual({ ok: false, code: "GROUP_NOT_AVAILABLE" });
    expect(live).toHaveBeenCalledTimes(1);
  });

  it("uma recusa noutro workspace não afeta este", async () => {
    const rows = [{ workspace_id: WS_B, group_id: GROUP, status: "LEFT" }];
    expect(await checkGroupAvailability(GROUP, depsFor(WS_A, rows, liveOk()))).toEqual({ ok: true });
  });

  it("whatsapp-zapi-send lê grupos, conversa e ligação só do workspace do pedido", () => {
    const src = readFileSync(resolve(__dirname, "../../../../supabase/functions/whatsapp-zapi-send/index.ts"), "utf8");
    const groupsQuery = src.slice(src.indexOf(".from('whatsapp_zapi_groups')"), src.indexOf("fetchLiveGroup"));
    expect(groupsQuery).toContain(".eq('workspace_id', workspaceId)");
    expect(src).toMatch(/from\('whatsapp_zapi_connections'\)[\s\S]{0,200}\.eq\('workspace_id', workspaceId\)/);
    expect(src).toContain("conversation_not_in_workspace");
    // A verificação do grupo acontece antes de qualquer envio.
    expect(src.indexOf("checkGroupAvailability(")).toBeLessThan(src.indexOf("await zapiCall(creds, zapiPath"));
  });
});

describe("escolha do grupo no diálogo", () => {
  it("grupos de que a instância saiu não se podem escolher", () => {
    expect(isZapiGroupSelectable("ACTIVE")).toBe(true);
    expect(isZapiGroupSelectable("SYNC_ERROR")).toBe(true);
    expect(isZapiGroupSelectable("LEFT")).toBe(false);
    expect(isZapiGroupSelectable("removed")).toBe(false);
  });
});
