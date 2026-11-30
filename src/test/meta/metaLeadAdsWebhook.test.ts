import { describe, expect, it } from "vitest";
import { handleLeadAdsPayload } from "../../../supabase/functions/_shared/metaLeadAds/handler";

const SECRET = "segredo-da-app";
const PAGE = "1099529166585791";
const FORM = "984009127736509";
const WORKSPACE = "430c7917-8398-4c71-9c2d-d39389ad04e5";

async function sign(body: Uint8Array) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return "sha256=" + Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, new Uint8Array(body))), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Cliente falso: só o que o fluxo usa (select/eq/maybeSingle, upsert, insert, rpc). */
function fakeAdmin(state: { pages: any[]; forms: any[]; rpcCalls: any[]; notifications: any[]; rpcError?: { message: string } }) {
  return {
    from(table: string) {
      const rows = table === "meta_lead_pages" ? state.pages : table === "meta_lead_forms" ? state.forms : state.notifications;
      const filters: [string, unknown][] = [];
      const builder: any = {
        select: () => builder,
        eq: (column: string, value: unknown) => { filters.push([column, value]); return builder; },
        maybeSingle: async () => ({ data: rows.find((row) => filters.every(([column, value]) => row[column] === value)) ?? null, error: null }),
        upsert: async (row: any) => { if (!rows.some((item) => item.form_id === row.form_id)) rows.push({ tags: [], ...row }); return { error: null }; },
        insert: async (row: any) => { rows.push(row); return { error: null }; },
      };
      return builder;
    },
    rpc: async (name: string, params: any) => {
      state.rpcCalls.push({ name, params });
      if (state.rpcError) return { data: null, error: state.rpcError };
      if (name === "apply_lead_origin") {
        const campaign = params.p_campaign as string | null;
        const course = campaign ? campaign.split("|").map((part: string) => part.trim()).filter(Boolean)[1] ?? campaign : null;
        return { data: { course, campaign, ad: params.p_ad, form: params.p_form, platform: params.p_platform === "ig" ? "Instagram" : null }, error: null };
      }
      return { data: { status: "accepted", meta_lead_id: "m1", lead_id: "l1", disposition: "created" }, error: null };
    },
  };
}

const graph = (overrides: { leadStatus?: number; leadCode?: number; namesStatus?: number } = {}) => (async (input: URL | string) => {
  const url = new URL(String(input));
  const id = url.pathname.split("/").pop();
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  if (id === FORM) {
    return reply({ id: FORM, name: "myMIA | Free PT", status: "ACTIVE", questions: [{ key: "tem_microscopio", label: "Já tem microscópio capilar?", options: [{ key: "nao", value: "Ainda não" }] }] });
  }
  if (overrides.leadStatus) return reply({ error: { code: overrides.leadCode ?? 2 } }, overrides.leadStatus);
  if (url.searchParams.get("fields") === "campaign_name,adset_name,ad_name,platform") {
    if (overrides.namesStatus) return reply({ error: { code: 200 } }, overrides.namesStatus);
    return reply({ id, campaign_name: "ENSI | Iniciação Jan 2027 | Leads | Portugal | 300 EUR", adset_name: "PT 25-55", ad_name: "Vídeo Relatório", platform: "ig" });
  }
  return reply({ id, form_id: FORM, created_time: "2026-11-28T19:00:00+0000", campaign_id: "120254989782350184",
    field_data: [{ name: "full_name", values: ["Ana Silva"] }, { name: "email", values: ["ana@exemplo.pt"] }, { name: "tem_microscopio", values: ["nao"] }] });
}) as typeof fetch;

const newState = (page: Record<string, unknown> = {}) => ({
  pages: [{ page_id: PAGE, workspace_id: WORKSPACE, page_name: "My Mia", page_access_token: "token-de-pagina", accept_all_forms: true, default_tags: ["myMIA"], is_active: true, ...page }],
  forms: [] as any[], rpcCalls: [] as any[], notifications: [] as any[],
});

async function deliver(state: ReturnType<typeof newState>, fetchImpl = graph(), leadId = "555", signature?: string) {
  const body = new TextEncoder().encode(JSON.stringify({ object: "page", entry: [{ id: PAGE, changes: [{ field: "leadgen", value: { leadgen_id: leadId, form_id: FORM, page_id: PAGE } }] }] }));
  const response = await handleLeadAdsPayload(fakeAdmin(state), { appId: "1", appSecret: SECRET }, body, signature ?? await sign(body), fetchImpl);
  return { status: response.status, body: await response.json() };
}

describe("webhook genérico de Meta Lead Ads", () => {
  it("regista o formulário novo e grava o lead no workspace da Página", async () => {
    const state = newState();
    const result = await deliver(state);
    expect(result).toMatchObject({ status: 200, body: { status: "accepted", accepted: 1 } });
    expect(state.forms[0]).toMatchObject({ form_id: FORM, form_name: "myMIA | Free PT", enabled: true, workspace_id: WORKSPACE });
    const params = state.rpcCalls[0].params;
    expect(params).toMatchObject({ p_workspace_id: WORKSPACE, p_page_id: PAGE, p_form_id: FORM, p_lead_id_external: "555", p_tags: ["myMIA"] });
    expect(params.p_notes).toContain("Já tem microscópio capilar?\nAinda não");
    expect(state.notifications).toHaveLength(1);
  });

  it("grava a origem (formação, campanha, anúncio) e mostra-a no aviso", async () => {
    const state = newState();
    await deliver(state);
    const origin = state.rpcCalls.find((call) => call.name === "apply_lead_origin");
    expect(origin.params).toMatchObject({ p_lead_id: "l1", p_meta_lead_id: "m1", p_ad: "Vídeo Relatório", p_platform: "ig", p_form: "myMIA | Free PT", p_mark_new: true });
    expect(state.notifications[0]).toMatchObject({ title: "Nova lead · Iniciação Jan 2027" });
    expect(state.notifications[0].message).toContain("anúncio «Vídeo Relatório», Instagram");
    expect(state.notifications[0].metadata).toMatchObject({ course: "Iniciação Jan 2027", lead_id: "l1" });
  });

  it("sem acesso aos nomes da campanha, o lead entra e o aviso usa o formulário", async () => {
    const state = newState();
    const result = await deliver(state, graph({ namesStatus: 403 }));
    expect(result.body).toMatchObject({ status: "accepted", accepted: 1 });
    expect(state.notifications[0].title).toBe("Nova lead dos anúncios Meta");
    expect(state.notifications[0].message).toContain("«myMIA | Free PT»");
  });

  it("recusa assinaturas inválidas sem tocar em nada", async () => {
    const state = newState();
    expect((await deliver(state, graph(), "555", "sha256=00")).status).toBe(401);
    expect(state.rpcCalls).toHaveLength(0);
  });

  it("ignora Páginas não ligadas e formulários desativados", async () => {
    const off = newState({ is_active: false });
    expect((await deliver(off)).body).toMatchObject({ status: "ignored", ignored: 1 });
    const manual = newState({ accept_all_forms: false });
    expect((await deliver(manual)).body).toMatchObject({ status: "ignored", ignored: 1 });
    expect(manual.forms[0]).toMatchObject({ form_id: FORM, enabled: false });
    expect(manual.rpcCalls).toHaveLength(0);
  });

  it("pede nova entrega em falhas temporárias, mas não quando o token foi recusado", async () => {
    expect((await deliver(newState(), graph({ leadStatus: 500 }))).status).toBe(503);
    expect((await deliver(newState(), graph({ leadStatus: 400, leadCode: 190 }))).body).toMatchObject({ status: "ignored" });
    const storeDown = newState();
    (storeDown as any).rpcError = { message: "connection reset" };
    expect((await deliver(storeDown)).status).toBe(503);
  });

  it("guarda mensagens do Messenger só de Páginas com mensagens ligadas e pede nova entrega se falhar", async () => {
    const send = async (state: ReturnType<typeof newState>, normalize: any) => {
      const body = new TextEncoder().encode(JSON.stringify({ object: "page", entry: [{ id: PAGE, time: 1, messaging: [
        { sender: { id: "777" }, recipient: { id: PAGE }, timestamp: 1795900000000, message: { mid: "m_1", text: "Quero saber mais" } }] }] }));
      const profile = (async () => new Response(JSON.stringify({ first_name: "Ana", last_name: "Silva" }))) as typeof fetch;
      const response = await handleLeadAdsPayload(fakeAdmin(state), { appId: "1", appSecret: SECRET }, body, await sign(body), profile, normalize);
      return { status: response.status, body: await response.json() };
    };
    const stored: any[] = [];
    const normalize = async (_admin: unknown, message: any) => { stored.push(message); return { is_duplicate: false }; };

    expect((await send(newState(), normalize)).body).toMatchObject({ status: "ignored", messages: 0 });
    expect(stored).toHaveLength(0);

    const on = await send(newState({ messaging_enabled: true }), normalize);
    expect(on).toMatchObject({ status: 200, body: { status: "accepted", messages: 1 } });
    expect(stored[0]).toMatchObject({ workspace_id: WORKSPACE, channel: "messenger", sender_id: "777", sender_name: "Ana Silva",
      content: "Quero saber mais", external_message_id: "m_1", external_thread_id: `messenger_777_${PAGE}` });
    expect(stored[0].channel_metadata).toMatchObject({ source: "meta_page", page_id: PAGE, sender_id: "777" });
    // A pessoa reconhecida (ligação guardada ou Instagram) chega já com a ficha ligada.
    expect(stored[0].lead_id).toBe("l1");
    expect(stored[0].channel_metadata.from_name).toBe("Ana Silva");

    const failing = async () => { throw new Error("db"); };
    expect((await send(newState({ messaging_enabled: true }), failing)).status).toBe(503);
  });

  it("mensagem só com imagem: entra com «[Imagem]» e a cópia do anexo corre em segundo plano", async () => {
    const state = newState({ messaging_enabled: true });
    const body = new TextEncoder().encode(JSON.stringify({ object: "page", entry: [{ id: PAGE, time: 1, messaging: [
      { sender: { id: "777" }, recipient: { id: PAGE }, timestamp: 1795900000000,
        message: { mid: "m_img", attachments: [{ type: "image", payload: { url: "https://scontent.xx.fbcdn.net/v/t1/a.jpg" } }] } }] }] }));
    const stored: any[] = [];
    const normalize = async (_admin: unknown, message: any) => { stored.push(message); return { is_duplicate: false, message_id: "msg-1" }; };
    const background: Promise<unknown>[] = [];
    const graph = (async () => new Response(JSON.stringify({ first_name: "Ana" }))) as typeof fetch;
    const response = await handleLeadAdsPayload(fakeAdmin(state), { appId: "1", appSecret: SECRET }, body, await sign(body), graph, normalize, (task) => background.push(task));
    expect(response.status).toBe(200);
    expect(stored[0]).toMatchObject({ content: "[Imagem]", attachments: [{ type: "image", source_type: "image", url: "https://scontent.xx.fbcdn.net/v/t1/a.jpg" }] });
    expect(background).toHaveLength(1);
  });
});
