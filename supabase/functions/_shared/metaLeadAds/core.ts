// Meta Lead Ads genérico — lógica pura (sem dependências), partilhada entre o webhook,
// a gestão e os testes. O formulário ENSI tem fluxo próprio e é sempre excluído aqui.

export const META_GRAPH_VERSION = "v26.0";
export const ENSI_FORM_ID = "29967420322844561";
export const ENSI_PAGE_ID = "113692350807474";
export const EXCLUDED_FORM_IDS: ReadonlySet<string> = new Set([ENSI_FORM_ID]);

const ID_RE = /^\d{1,64}$/;
const ID_KEYS = new Set(["id", "form_id", "page_id", "leadgen_id", "campaign_id", "adset_id", "adgroup_id", "ad_id"]);

export const isMetaId = (value: unknown): value is string => typeof value === "string" && ID_RE.test(value);

type JsonReviverContext = { source?: string };
type LosslessJsonParse = (
  text: string,
  reviver: (this: unknown, key: string, value: unknown, context?: JsonReviverContext) => unknown,
) => unknown;

/** Preserva IDs numéricos acima de Number.MAX_SAFE_INTEGER usando o texto original. */
export function parseMetaJson(text: string): unknown {
  return (JSON.parse as LosslessJsonParse)(text, (key, value, context) => {
    if (ID_KEYS.has(key) && typeof value === "number") {
      if (!context?.source || !ID_RE.test(context.source)) throw new Error("NUMERIC_ID_WITHOUT_SOURCE");
      return context.source;
    }
    return value;
  });
}

export type LeadReference = { leadId: string; formId: string; pageId: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Extrai as referências leadgen de um envelope de webhook; eventos alheios não invalidam a batelada. */
export function selectLeadReferences(payload: unknown): {
  valid: boolean;
  references: LeadReference[];
  ignoredEvents: number;
  invalidEvents: number;
} {
  const none = { valid: false, references: [] as LeadReference[], ignoredEvents: 0, invalidEvents: 0 };
  if (!isRecord(payload) || typeof payload.object !== "string" || !Array.isArray(payload.entry)) return none;
  if (payload.entry.length > 25) return none;

  const references: LeadReference[] = [];
  const seen = new Set<string>();
  let ignoredEvents = 0;
  let invalidEvents = 0;
  if (payload.object !== "page") return { valid: true, references, ignoredEvents: payload.entry.length, invalidEvents };

  for (const entry of payload.entry) {
    if (!isRecord(entry) || !isMetaId(entry.id)) return none;
    // As entradas de mensagens (Messenger/Instagram) não trazem `changes`.
    const changes = entry.changes === undefined ? [] : entry.changes;
    if (!Array.isArray(changes) || changes.length > 50) return none;
    for (const change of changes) {
      if (!isRecord(change) || change.field !== "leadgen") {
        ignoredEvents += 1;
        continue;
      }
      const value = change.value;
      if (!isRecord(value) || !isMetaId(value.leadgen_id) || !isMetaId(value.form_id) || !isMetaId(value.page_id)) {
        invalidEvents += 1;
        continue;
      }
      if (value.page_id !== entry.id || EXCLUDED_FORM_IDS.has(value.form_id) || seen.has(value.leadgen_id)) {
        ignoredEvents += 1;
        continue;
      }
      seen.add(value.leadgen_id);
      references.push({ leadId: value.leadgen_id, formId: value.form_id, pageId: value.page_id });
    }
  }
  return { valid: true, references, ignoredEvents, invalidEvents };
}

export type MessagingEvent = {
  channel: "messenger" | "instagram";
  /** ID da Página (Messenger) ou da conta profissional de Instagram que recebeu a mensagem. */
  accountId: string;
  senderId: string;
  recipientId: string;
  messageId: string | null;
  text: string;
  attachments: { type: string; url: string | null }[];
  timestamp: string;
};

/** Extrai as mensagens recebidas (Messenger e Instagram) de um envelope de webhook; ignora ecos e eventos sem mensagem. */
export function selectMessagingEvents(payload: unknown): MessagingEvent[] {
  if (!isRecord(payload) || !Array.isArray(payload.entry) || payload.entry.length > 25) return [];
  if (payload.object !== "page" && payload.object !== "instagram") return [];
  const channel = payload.object === "instagram" ? "instagram" : "messenger";
  const events: MessagingEvent[] = [];
  for (const entry of payload.entry) {
    if (!isRecord(entry) || !isMetaId(entry.id) || !Array.isArray(entry.messaging)) continue;
    for (const item of entry.messaging.slice(0, 50)) {
      if (!isRecord(item) || !isRecord(item.sender) || !isRecord(item.recipient) || !isRecord(item.message)) continue;
      const senderId = item.sender.id;
      const recipientId = item.recipient.id;
      if (!isMetaId(senderId) || !isMetaId(recipientId)) continue;
      // Ecos (o que a própria Página enviou) e mensagens que não são para esta conta ficam de fora.
      if (item.message.is_echo === true || senderId === entry.id || recipientId !== entry.id) continue;
      const attachments: MessagingEvent["attachments"] = [];
      if (Array.isArray(item.message.attachments)) {
        for (const attachment of item.message.attachments.slice(0, 10)) {
          if (!isRecord(attachment)) continue;
          const url = isRecord(attachment.payload) && typeof attachment.payload.url === "string" ? attachment.payload.url.slice(0, 2000) : null;
          attachments.push({ type: typeof attachment.type === "string" ? attachment.type.slice(0, 40) : "file", url });
        }
      }
      const text = typeof item.message.text === "string" ? item.message.text.replace(/\u0000/g, "").slice(0, 8000) : "";
      if (!text && !attachments.length) continue;
      const millis = typeof item.timestamp === "number" && Number.isFinite(item.timestamp) ? item.timestamp : Date.now();
      events.push({
        channel,
        accountId: entry.id,
        senderId,
        recipientId,
        messageId: typeof item.message.mid === "string" && item.message.mid.length <= 500 ? item.message.mid : null,
        text,
        attachments,
        timestamp: new Date(millis).toISOString(),
      });
    }
  }
  return events;
}

export type GraphLead = {
  id: string;
  form_id: string;
  created_time: string | null;
  field_data: { name: string; values: string[] }[];
  campaign_id: string | null;
  adset_id: string | null;
  ad_id: string | null;
};

const optionalId = (value: unknown): string | null | undefined =>
  value === undefined || value === null ? null : isMetaId(value) ? value : undefined;

/** Valida a resposta da Graph API para um lead; devolve null se não tiver a forma esperada. */
export function parseGraphLead(value: unknown): GraphLead | null {
  if (!isRecord(value) || !isMetaId(value.id) || !isMetaId(value.form_id)) return null;
  if (!Array.isArray(value.field_data) || value.field_data.length > 100) return null;
  const fieldData: GraphLead["field_data"] = [];
  for (const field of value.field_data) {
    if (!isRecord(field) || typeof field.name !== "string" || !field.name || field.name.length > 200) return null;
    if (!Array.isArray(field.values) || field.values.length > 20) return null;
    const values: string[] = [];
    for (const item of field.values) {
      if (typeof item !== "string" || item.length > 4000) return null;
      values.push(item);
    }
    fieldData.push({ name: field.name, values });
  }
  const campaign = optionalId(value.campaign_id);
  const adset = optionalId(value.adset_id);
  const ad = optionalId(value.ad_id);
  if (campaign === undefined || adset === undefined || ad === undefined) return null;
  const created = value.created_time;
  if (created !== undefined && created !== null && (typeof created !== "string" || created.length > 60)) return null;
  return {
    id: value.id,
    form_id: value.form_id,
    created_time: (created as string | null | undefined) ?? null,
    field_data: fieldData,
    campaign_id: campaign,
    adset_id: adset,
    ad_id: ad,
  };
}

export type FormQuestion = { key: string; label: string; options: { key: string; value: string }[] };

const cut = (value: unknown, max: number): string =>
  typeof value === "string" ? value.replace(/\u0000/g, "").trim().slice(0, max) : "";

/** Normaliza as perguntas de um formulário (Graph `questions`) para guardar e para legendar respostas. */
export function parseFormQuestions(value: unknown): FormQuestion[] {
  if (!Array.isArray(value)) return [];
  const questions: FormQuestion[] = [];
  for (const item of value.slice(0, 60)) {
    if (!isRecord(item)) continue;
    const key = cut(item.key, 200) || cut(item.type, 200).toLowerCase();
    if (!key) continue;
    const options: FormQuestion["options"] = [];
    if (Array.isArray(item.options)) {
      for (const option of item.options.slice(0, 60)) {
        if (!isRecord(option)) continue;
        const optionKey = cut(option.key, 200);
        const optionValue = cut(option.value, 300);
        if (optionKey && optionValue) options.push({ key: optionKey, value: optionValue });
      }
    }
    questions.push({ key, label: cut(item.label, 300) || key, options });
  }
  return questions;
}

const STANDARD_LABELS: Record<string, string> = {
  full_name: "Nome",
  first_name: "Primeiro nome",
  last_name: "Apelido",
  email: "Email",
  phone_number: "Telefone",
  phone: "Telefone",
  company_name: "Empresa",
  city: "Cidade",
  job_title: "Cargo",
};

const clean = (value: string | undefined, max: number): string | null => {
  const normalized = value?.trim().replace(/\u0000/g, "") || "";
  return normalized ? normalized.slice(0, max) : null;
};

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export type LeadContext = {
  appId: string | null;
  pageId: string;
  pageName: string | null;
  formName: string | null;
  questions: FormQuestion[];
};

/** Converte um lead da Graph API em dados de contacto, respostas legendadas e notas para o CRM. */
export function normalizeLead(lead: GraphLead, context: LeadContext) {
  const fields = new Map<string, string[]>();
  for (const field of lead.field_data) {
    const key = field.name.trim().toLowerCase();
    if (!fields.has(key)) fields.set(key, field.values.map((value) => value.trim()).filter(Boolean));
  }
  const first = (key: string) => fields.get(key)?.[0];

  const fullName = clean(first("full_name"), 200)
    ?? clean([first("first_name"), first("last_name")].filter(Boolean).join(" "), 200);
  const emailCandidate = clean(first("email") ?? first("work_email"), 320)?.toLowerCase() ?? null;
  const email = emailCandidate && EMAIL_RE.test(emailCandidate) ? emailCandidate : null;
  const phoneCandidate = clean(first("phone_number") ?? first("phone") ?? first("work_phone_number"), 60);
  const phoneNormalized = phoneCandidate
    ? clean(phoneCandidate.replace(/(?!^)\+/g, "").replace(/[^\d+]/g, ""), 40)
    : null;
  const phoneDigits = phoneNormalized?.replace(/\D/g, "") ?? "";
  const phoneNumber = phoneDigits.length >= 7 && phoneDigits.length <= 15 ? phoneNormalized : null;

  const questionByKey = new Map(context.questions.map((question) => [question.key.toLowerCase(), question]));
  const answers: { key: string; label: string; value: string }[] = [];
  for (const [key, values] of fields) {
    if (!values.length) continue;
    const question = questionByKey.get(key);
    const optionLabels = new Map((question?.options ?? []).map((option) => [option.key.toLowerCase(), option.value]));
    const value = values.map((item) => optionLabels.get(item.toLowerCase()) ?? item).join(", ").slice(0, 1000);
    answers.push({ key, label: question?.label ?? STANDARD_LABELS[key] ?? key, value });
  }

  const formLabel = context.formName ?? `Formulário ${lead.form_id}`;
  const lines = [
    `Respostas do formulário Meta: ${formLabel}`,
    ...answers.map((answer) => `\n${answer.label}\n${answer.value}`),
    "",
    context.pageName ? `Página: ${context.pageName}` : null,
    `ID Meta: ${lead.id}`,
    lead.campaign_id ? `Campanha: ${lead.campaign_id}` : null,
    lead.adset_id ? `Conjunto: ${lead.adset_id}` : null,
    lead.ad_id ? `Anúncio: ${lead.ad_id}` : null,
  ].filter((line): line is string => line !== null);

  const normalized = {
    full_name: fullName,
    name: fullName,
    email,
    phone_number: phoneNumber,
    phone: phoneNumber,
    answers: answers.slice(0, 60),
    attribution: {
      app_id: context.appId,
      page_id: context.pageId,
      form_id: lead.form_id,
      form_name: context.formName,
      lead_id: lead.id,
      campaign_id: lead.campaign_id,
      adset_id: lead.adset_id,
      ad_id: lead.ad_id,
      created_time: lead.created_time,
      source: "graph_api",
    },
  };

  return {
    normalized,
    fullName,
    hasContactData: Boolean(email || phoneNumber),
    dedupeKey: [email, phoneDigits || null].filter(Boolean).join("|") || null,
    notes: lines.join("\n").slice(0, 8000),
  };
}

/** Etiquetas finais do lead: as da Página, depois as do formulário; sem repetidos nem vazias. */
export function mergeTags(...groups: (readonly string[] | null | undefined)[]): string[] {
  const tags: string[] = [];
  const seen = new Set<string>();
  for (const group of groups) {
    for (const raw of group ?? []) {
      const tag = cut(raw, 60);
      if (!tag || seen.has(tag.toLowerCase())) continue;
      seen.add(tag.toLowerCase());
      tags.push(tag);
      if (tags.length >= 10) return tags;
    }
  }
  return tags;
}

async function hmacSha256Hex(secret: string, value: string | Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  const signature = await crypto.subtle.sign("HMAC", key, buffer);
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function safeEqual(left: string, right: string): boolean {
  let difference = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    difference |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }
  return difference === 0;
}

export async function isValidMetaSignature(rawBody: Uint8Array, header: string | null, appSecret: string) {
  if (!header?.startsWith("sha256=")) return false;
  return safeEqual(header, `sha256=${await hmacSha256Hex(appSecret, rawBody)}`);
}

export function metaAppSecretProof(appSecret: string, accessToken: string) {
  return hmacSha256Hex(appSecret, accessToken);
}
