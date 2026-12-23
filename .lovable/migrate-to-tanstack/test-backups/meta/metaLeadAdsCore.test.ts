import { describe, expect, it } from "vitest";
import {
  ENSI_FORM_ID,
  isValidMetaSignature,
  mergeTags,
  normalizeLead,
  parseFormQuestions,
  parseGraphLead,
  selectLeadReferences,
} from "../../../supabase/functions/_shared/metaLeadAds/core";

const PAGE = "1099529166585791";
const FORM = "984009127736509";
const change = (value: Record<string, unknown>, field = "leadgen") => ({ field, value });
const envelope = (changes: unknown[], id = PAGE, object = "page") => ({ object, entry: [{ id, changes }] });

describe("selectLeadReferences", () => {
  it("aceita leadgen de qualquer Página e formulário", () => {
    const result = selectLeadReferences(envelope([change({ leadgen_id: "111", form_id: FORM, page_id: PAGE })]));
    expect(result).toEqual({ valid: true, references: [{ leadId: "111", formId: FORM, pageId: PAGE }], ignoredEvents: 0, invalidEvents: 0 });
  });

  it("exclui sempre o formulário ENSI, que tem fluxo próprio", () => {
    const result = selectLeadReferences(envelope([change({ leadgen_id: "111", form_id: ENSI_FORM_ID, page_id: PAGE })]));
    expect(result.references).toEqual([]);
    expect(result.ignoredEvents).toBe(1);
  });

  it("ignora outros campos, repetidos e Páginas que não coincidem com a entrada", () => {
    const result = selectLeadReferences(envelope([
      change({ item: "post" }, "feed"),
      change({ leadgen_id: "111", form_id: FORM, page_id: PAGE }),
      change({ leadgen_id: "111", form_id: FORM, page_id: PAGE }),
      change({ leadgen_id: "222", form_id: FORM, page_id: "999" }),
      change({ leadgen_id: "abc", form_id: FORM, page_id: PAGE }),
    ]));
    expect(result.references.map((reference) => reference.leadId)).toEqual(["111"]);
    expect(result.ignoredEvents).toBe(3);
    expect(result.invalidEvents).toBe(1);
  });

  it("rejeita envelopes malformados e ignora objetos que não são Página", () => {
    expect(selectLeadReferences({ object: "page" }).valid).toBe(false);
    expect(selectLeadReferences(envelope([], "não-é-id")).valid).toBe(false);
    const instagram = selectLeadReferences(envelope([change({ leadgen_id: "1", form_id: FORM, page_id: PAGE })], PAGE, "instagram"));
    expect(instagram).toMatchObject({ valid: true, references: [], ignoredEvents: 1 });
  });
});

describe("parseGraphLead", () => {
  it("valida a forma do lead e normaliza campos opcionais", () => {
    const lead = parseGraphLead({ id: "111", form_id: FORM, field_data: [{ name: "email", values: ["a@b.pt"] }] });
    expect(lead).toMatchObject({ id: "111", form_id: FORM, campaign_id: null, created_time: null });
    expect(parseGraphLead({ id: "111", form_id: FORM, field_data: "x" })).toBeNull();
    expect(parseGraphLead({ id: "111", form_id: FORM, field_data: [], ad_id: "não" })).toBeNull();
    expect(parseGraphLead({ id: "111", field_data: [] })).toBeNull();
  });
});

describe("normalizeLead", () => {
  const questions = parseFormQuestions([
    { key: "tipo_negocio", label: "Que tipo de negócio tem?", type: "CUSTOM", options: [{ key: "salao", value: "Salão de cabeleireiro" }] },
    { type: "EMAIL", label: "Email" },
  ]);
  const context = { appId: "1", pageId: PAGE, pageName: "My Mia", formName: "myMIA | Free PT", questions };
  const lead = parseGraphLead({
    id: "111", form_id: FORM, created_time: "2026-11-28T18:00:00+0000", campaign_id: "5", adset_id: null, ad_id: "7",
    field_data: [
      { name: "full_name", values: [" Ana Silva "] },
      { name: "email", values: ["ANA@Exemplo.PT"] },
      { name: "phone_number", values: ["+351 912 345 678"] },
      { name: "tipo_negocio", values: ["salao"] },
    ],
  })!;

  it("extrai contacto e legenda as respostas com as perguntas do formulário", () => {
    const result = normalizeLead(lead, context);
    expect(result.normalized).toMatchObject({ full_name: "Ana Silva", email: "ana@exemplo.pt", phone_number: "+351912345678" });
    expect(result.hasContactData).toBe(true);
    expect(result.dedupeKey).toBe("ana@exemplo.pt|351912345678");
    expect(result.notes).toContain("Respostas do formulário Meta: myMIA | Free PT");
    expect(result.notes).toContain("Que tipo de negócio tem?\nSalão de cabeleireiro");
    expect(result.notes).toContain("Campanha: 5");
    expect(result.notes).not.toContain("Conjunto:");
  });

  it("junta primeiro nome e apelido e recusa leads sem contacto válido", () => {
    const partial = parseGraphLead({
      id: "112", form_id: FORM,
      field_data: [{ name: "first_name", values: ["Rui"] }, { name: "last_name", values: ["Costa"] }, { name: "email", values: ["sem-arroba"] }, { name: "phone_number", values: ["123"] }],
    })!;
    const result = normalizeLead(partial, { ...context, formName: null, questions: [] });
    expect(result.fullName).toBe("Rui Costa");
    expect(result.hasContactData).toBe(false);
    expect(result.notes).toContain(`Formulário ${FORM}`);
  });
});

describe("mergeTags", () => {
  it("junta etiquetas sem repetidos nem vazias, até 10", () => {
    expect(mergeTags(["myMIA", " Free "], ["mymia", "", "PT"], null)).toEqual(["myMIA", "Free", "PT"]);
    expect(mergeTags(Array.from({ length: 15 }, (_, index) => `t${index}`))).toHaveLength(10);
  });
});

describe("isValidMetaSignature", () => {
  it("só aceita a assinatura HMAC-SHA256 do corpo original", async () => {
    const body = new TextEncoder().encode('{"object":"page","entry":[]}');
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("segredo"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const hex = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, body)), (byte) => byte.toString(16).padStart(2, "0")).join("");
    expect(await isValidMetaSignature(body, `sha256=${hex}`, "segredo")).toBe(true);
    expect(await isValidMetaSignature(body, `sha256=${hex}`, "outro")).toBe(false);
    expect(await isValidMetaSignature(body, hex, "segredo")).toBe(false);
    expect(await isValidMetaSignature(body, null, "segredo")).toBe(false);
  });
});

describe("selectMessagingEvents", () => {
  const msg = (over: Record<string, unknown> = {}, message: Record<string, unknown> = { mid: "m_1", text: "Olá" }) =>
    ({ sender: { id: "777" }, recipient: { id: PAGE }, timestamp: 1795900000000, message, ...over });

  it("extrai mensagens do Messenger e do Instagram", async () => {
    const { selectMessagingEvents } = await import("../../../supabase/functions/_shared/metaLeadAds/core");
    const page = selectMessagingEvents({ object: "page", entry: [{ id: PAGE, messaging: [msg()] }] });
    expect(page).toEqual([expect.objectContaining({ channel: "messenger", accountId: PAGE, senderId: "777", recipientId: PAGE, messageId: "m_1", text: "Olá" })]);
    const ig = selectMessagingEvents({ object: "instagram", entry: [{ id: PAGE, messaging: [msg({}, { mid: "m_2", attachments: [{ type: "image", payload: { url: "https://x/y.jpg" } }] })] }] });
    expect(ig[0]).toMatchObject({ channel: "instagram", text: "", attachments: [{ type: "image", url: "https://x/y.jpg" }] });
  });

  it("ignora ecos, eventos sem mensagem e mensagens de outras contas", async () => {
    const { selectMessagingEvents } = await import("../../../supabase/functions/_shared/metaLeadAds/core");
    const events = selectMessagingEvents({ object: "page", entry: [{ id: PAGE, messaging: [
      msg({}, { mid: "m_3", text: "eco", is_echo: true }),
      msg({ sender: { id: PAGE }, recipient: { id: "777" } }),
      { sender: { id: "777" }, recipient: { id: PAGE }, timestamp: 1, read: { watermark: 1 } },
      msg({ recipient: { id: "999" } }),
      msg({}, { mid: "m_4" }),
    ] }] });
    expect(events).toEqual([]);
    expect(selectMessagingEvents({ object: "user", entry: [{ id: PAGE, messaging: [msg()] }] })).toEqual([]);
  });

  it("um envelope só com mensagens continua válido para os leads (sem referências)", () => {
    const result = selectLeadReferences({ object: "page", entry: [{ id: PAGE, messaging: [msg()] }] });
    expect(result).toMatchObject({ valid: true, references: [] });
  });
});
