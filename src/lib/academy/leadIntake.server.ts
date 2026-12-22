// FastCRM — Receção de leads da myMIA Academy no workspace myMYA Hub.
// Regras (resumo em src/lib/academy/AGENTS.md):
// - O workspace é fixo no servidor; o pedido nunca o escolhe (esquema estrito).
// - Assinatura HMAC-SHA256 de `<timestamp>.<corpo>` com ACADEMY_INTAKE_SECRET, janela de 5 minutos.
// - Idempotente por external_id + event (tabela academy_intake_events).
// - Lead existente: só junta etiquetas e nota e preenche campos vazios.
// - Nunca envia WhatsApp, email nem inscreve em sequências.
// - Registos sem dados pessoais (só evento, resultado e ids internos).
// Corre só no servidor (rota /api/public/academy-lead-intake).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { z } from "zod";
import { resolveMymiaTarget } from "../../../supabase/functions/_shared/mymiaDedupe";

export const ACADEMY_WORKSPACE_ID = "430c7917-8398-4c71-9c2d-d39389ad04e5";
export const ACADEMY_SOURCE = "myMIA Academy";
export const ACADEMY_BASE_TAG = "Academy";
export const ACADEMY_ABANDONED_TAG = "academy-checkout-abandonado";
export const ACADEMY_STUDENT_TAG = "academy-aluno";
export const ACADEMY_EVENTS = ["info", "masterclass", "checkout_started", "purchase", "waitlist"] as const;
export type AcademyEvent = (typeof ACADEMY_EVENTS)[number];

export const ACADEMY_EVENT_TAGS: Record<AcademyEvent, string> = {
  info: "academy-info",
  masterclass: "academy-masterclass",
  checkout_started: ACADEMY_ABANDONED_TAG,
  purchase: ACADEMY_STUDENT_TAG,
  waitlist: "academy-lista-espera",
};

const EVENT_LABELS: Record<AcademyEvent, string> = {
  info: "Pedido de informações",
  masterclass: "Inscrição na masterclass",
  checkout_started: "Checkout iniciado",
  purchase: "Compra",
  waitlist: "Lista de espera",
};

export const SIGNATURE_WINDOW_MS = 5 * 60 * 1000;
export const MAX_BODY_BYTES = 32 * 1024;
const CLAIM_STALE_MS = 2 * 60 * 1000;
const EVENTS_TABLE = "academy_intake_events";

// ─── Validação do pedido ────────────────────────────────────────────────────

const optText = (max: number) => z.string().trim().max(max).optional().nullable();
const optDate = z.string().datetime({ offset: true }).optional().nullable();

export const IntakeSchema = z
  .object({
    external_id: z.string().trim().min(1).max(128),
    event: z.enum(ACADEMY_EVENTS),
    name: optText(255),
    email: z.string().trim().email().max(255).optional().nullable(),
    phone: z.string().trim().min(6).max(32).optional().nullable(),
    course: optText(200),
    campaign: optText(200),
    utm_source: optText(200),
    utm_medium: optText(200),
    utm_content: optText(200),
    referrer: optText(500),
    profession: optText(120),
    company: optText(255),
    locality: optText(120),
    marketing_consent: z.boolean().optional().nullable(),
    marketing_consent_at: optDate,
    occurred_at: optDate,
    notes: optText(2000),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (!normalizeEmail(v.email) && !normalizePhone(v.phone)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["email"], message: "email_or_phone_required" });
    }
  });

export type IntakePayload = z.infer<typeof IntakeSchema>;

/** Normaliza para E.164 assumindo Portugal quando não há indicativo. */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("00")) digits = `+${digits.slice(2)}`;
  if (!digits.startsWith("+")) {
    const only = digits.replace(/\D/g, "");
    if (only.length === 9) digits = `+351${only}`;
    else if (only.length > 9) digits = `+${only}`;
    else return null;
  }
  const only = digits.replace(/\D/g, "");
  if (only.length < 9 || only.length > 15) return null;
  return `+${only}`;
}

export function normalizeEmail(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim().toLowerCase();
  return v.length > 0 ? v : null;
}

const clean = (v: string | null | undefined): string | null => {
  const t = (v ?? "").trim();
  return t.length > 0 ? t : null;
};
const blank = (v: unknown): boolean => typeof v !== "string" || v.trim().length === 0;

// ─── Assinatura ─────────────────────────────────────────────────────────────

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[0-9a-f]{64}$/i.test(hex)) return null;
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return r === 0;
}

export async function signAcademyBody(secret: string, timestamp: string, rawBody: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${timestamp}.${rawBody}`)));
  return [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export type SignatureCheck = { ok: true } | { ok: false; reason: "missing_headers" | "bad_timestamp" | "timestamp_out_of_window" | "bad_signature" };

/** Timestamp em segundos Unix (10 dígitos) ou milissegundos (13 dígitos). */
export async function verifyAcademySignature(
  secret: string,
  timestampHeader: string | null,
  signatureHeader: string | null,
  rawBody: string,
  nowMs: number,
): Promise<SignatureCheck> {
  const ts = (timestampHeader ?? "").trim();
  let sig = (signatureHeader ?? "").trim();
  if (!ts || !sig) return { ok: false, reason: "missing_headers" };
  if (!/^\d{10}$|^\d{13}$/.test(ts)) return { ok: false, reason: "bad_timestamp" };
  const tsMs = ts.length === 13 ? Number(ts) : Number(ts) * 1000;
  if (Math.abs(nowMs - tsMs) > SIGNATURE_WINDOW_MS) return { ok: false, reason: "timestamp_out_of_window" };
  if (sig.toLowerCase().startsWith("sha256=")) sig = sig.slice(7);
  const provided = hexToBytes(sig);
  const expected = hexToBytes(await signAcademyBody(secret, ts, rawBody));
  // Compara sempre, mesmo com assinatura mal formada, para o tempo não revelar nada.
  const same = timingSafeEqual(provided ?? new Uint8Array(32), expected ?? new Uint8Array(32));
  return provided && expected && same ? { ok: true } : { ok: false, reason: "bad_signature" };
}

// ─── Etiquetas e notas ──────────────────────────────────────────────────────

const has = (tags: string[], tag: string) => tags.some((t) => t.toLowerCase() === tag.toLowerCase());

/**
 * Junta as etiquetas da Academy sem tocar nas existentes. Só uma compra retira
 * «academy-checkout-abandonado»; um checkout que chegue depois da compra não a repõe.
 */
export function mergeAcademyTags(existing: string[] | null | undefined, event: AcademyEvent): { tags: string[]; changed: boolean } {
  const before = Array.isArray(existing) ? existing.filter((t) => typeof t === "string") : [];
  let tags = [...before];
  if (event === "purchase") tags = tags.filter((t) => t.toLowerCase() !== ACADEMY_ABANDONED_TAG);
  if (!has(tags, ACADEMY_BASE_TAG)) tags.push(ACADEMY_BASE_TAG);
  const eventTag = ACADEMY_EVENT_TAGS[event];
  const skipAbandoned = event === "checkout_started" && has(tags, ACADEMY_STUDENT_TAG);
  if (!skipAbandoned && !has(tags, eventTag)) tags.push(eventTag);
  const changed = tags.length !== before.length || tags.some((t, i) => t !== before[i]);
  return { tags, changed };
}

export function noteMarker(p: Pick<IntakePayload, "external_id" | "event">): string {
  return `ref academy:${p.external_id}:${p.event}`;
}

function ptDate(iso: string | null | undefined, now: Date): string {
  const d = iso ? new Date(iso) : now;
  return new Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", dateStyle: "short", timeStyle: "short" }).format(d);
}

export function buildAcademyNote(p: IntakePayload, now: Date): string {
  const lines = [`[myMIA Academy · ${EVENT_LABELS[p.event]} · ${ptDate(p.occurred_at, now)}] (${noteMarker(p)})`];
  const add = (label: string, value: string | null | undefined) => {
    const v = clean(value);
    if (v) lines.push(`${label}: ${v}`);
  };
  add("Curso", p.course);
  add("Campanha", p.campaign);
  const utm = [p.utm_source, p.utm_medium, p.utm_content].map((v) => clean(v) ?? "—");
  if (utm.some((v) => v !== "—")) lines.push(`UTM (origem / meio / conteúdo): ${utm.join(" / ")}`);
  add("Página de origem", p.referrer);
  add("Profissão", p.profession);
  add("Empresa", p.company);
  add("Localidade", p.locality);
  lines.push(
    p.marketing_consent === true
      ? `Consentimento de marketing: sim (${ptDate(p.marketing_consent_at ?? p.occurred_at, now)})`
      : "Consentimento de marketing: não dado. Sem base para contacto comercial.",
  );
  add("Notas", p.notes);
  return lines.join("\n");
}

/** Acrescenta a nota uma só vez (o marcador identifica o pedido). */
export function appendAcademyNote(existing: string | null | undefined, note: string, marker: string): string | null {
  const current = existing ?? "";
  if (current.includes(marker)) return null;
  return current.trim().length > 0 ? `${current.trimEnd()}\n\n${note}` : note;
}

// ─── Processamento ──────────────────────────────────────────────────────────

/** Lead ativa com este email ou telefone em qualquer formato (segue leads fundidas). */
async function findActiveLeadId(admin: any, input: { email?: string; phone?: string }): Promise<{ id: string | null; error: boolean }> {
  try {
    const { data, error } = await admin.rpc("lead_find_existing", {
      p_workspace: ACADEMY_WORKSPACE_ID,
      p_email: input.email ?? null,
      p_phone: input.phone ?? null,
    });
    if (error) return { id: null, error: true };
    const row = Array.isArray(data) ? data[0] : data;
    return { id: typeof row?.id === "string" ? row.id : null, error: false };
  } catch {
    return { id: null, error: true };
  }
}

/** Lead existente quando a base de dados recusa a criação por telefone repetido (regra do myMYA Hub). */
async function leadFromPhoneConflict(admin: any, error: { code?: string | null; details?: string | null } | null | undefined): Promise<string | null> {
  if (error?.code !== "23505") return null;
  const id = /existing_lead_id=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(error.details ?? "")?.[1];
  if (!id) return null;
  const { data, error: lookupError } = await admin.from("leads").select("id")
    .eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("id", id.toLowerCase()).is("archived_at", null).maybeSingle();
  return lookupError || !data?.id ? null : data.id;
}

export type IntakeResult = {
  result: "created" | "updated" | "already_contact" | "skipped";
  lead_id?: string | null;
  contact_id?: string | null;
  reason?: string;
};
export type IntakeResponse = { status: number; body: Record<string, unknown> };

type Claim = { kind: "claimed"; id: string } | { kind: "done"; result: IntakeResult } | { kind: "busy" } | { kind: "error" };

async function claimEvent(admin: any, p: IntakePayload, now: Date): Promise<Claim> {
  const ins = await admin.from(EVENTS_TABLE)
    .insert({ workspace_id: ACADEMY_WORKSPACE_ID, external_id: p.external_id, event: p.event, status: "processing", occurred_at: p.occurred_at ?? null })
    .select("id").maybeSingle();
  if (!ins.error && ins.data?.id) return { kind: "claimed", id: ins.data.id };
  if (ins.error?.code !== "23505") return { kind: "error" };

  const { data: row, error } = await admin.from(EVENTS_TABLE).select("id, status, result, updated_at")
    .eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("external_id", p.external_id).eq("event", p.event).maybeSingle();
  if (error || !row) return { kind: "error" };
  if (row.status === "done") return { kind: "done", result: (row.result ?? { result: "skipped" }) as IntakeResult };
  if (row.status === "processing" && now.getTime() - new Date(row.updated_at).getTime() < CLAIM_STALE_MS) return { kind: "busy" };

  // Tentativa anterior falhou ou ficou a meio: retoma, só se ninguém a retomou entretanto.
  const upd = await admin.from(EVENTS_TABLE).update({ status: "processing", updated_at: now.toISOString() })
    .eq("id", row.id).eq("status", row.status).eq("updated_at", row.updated_at).select("id").maybeSingle();
  if (upd.error || !upd.data?.id) return { kind: "busy" };
  return { kind: "claimed", id: row.id };
}

async function settleEvent(admin: any, id: string, now: Date, result: IntakeResult | null): Promise<boolean> {
  const { error } = await admin.from(EVENTS_TABLE).update({
    status: result ? "done" : "failed",
    result,
    lead_id: result?.lead_id ?? null,
    contact_id: result?.contact_id ?? null,
    updated_at: now.toISOString(),
  }).eq("id", id);
  return !error;
}

/** Só com consentimento expresso se regista base para contacto comercial; nunca substitui um registo existente. */
async function recordConsent(admin: any, entityType: "lead" | "contact", entityId: string, p: IntakePayload, email: string | null, phone: string | null, now: Date): Promise<boolean> {
  if (p.marketing_consent !== true) return true;
  const channels: string[] = [];
  if (email) channels.push("email");
  if (phone) channels.push("whatsapp");
  const { error } = await admin.from("outreach_validations").insert({
    workspace_id: ACADEMY_WORKSPACE_ID,
    entity_type: entityType,
    entity_id: entityId,
    is_validated: false,
    legal_basis: "consent",
    consent_source: `Consentimento de marketing dado na myMIA Academy (${EVENT_LABELS[p.event]})`,
    consent_recorded_at: p.marketing_consent_at ?? p.occurred_at ?? now.toISOString(),
    allowed_channels: channels,
    recipient_category: "individual",
    relationship_kind: p.event === "purchase" ? "existing_customer" : "new",
    notes: "Preenchido automaticamente a partir da myMIA Academy. Confirme antes de contactar.",
  });
  return !error || error.code === "23505";
}

const FILLABLE_LEAD_COLUMNS = ["email", "phone", "company_name", "city", "origin_course", "origin_campaign"] as const;
type FillableLeadColumn = (typeof FILLABLE_LEAD_COLUMNS)[number];
export type ExistingLeadRow = { id: string; tags: string[] | null; notes: string | null } & Record<FillableLeadColumn, string | null>;
export type ExistingLeadPatch = { tags?: string[]; notes?: string } & Partial<Record<FillableLeadColumn, string>>;

/** Campos que uma lead existente pode receber: nunca source, status, responsável nem nome. */
export function buildExistingLeadPatch(
  lead: ExistingLeadRow,
  p: IntakePayload,
  note: string,
  fillable: { email: string | null; phone: string | null },
): ExistingLeadPatch {
  const patch: ExistingLeadPatch = {};
  const merged = mergeAcademyTags(lead.tags, p.event);
  if (merged.changed) patch.tags = merged.tags;
  const notes = appendAcademyNote(lead.notes, note, noteMarker(p));
  if (notes !== null) patch.notes = notes;
  const fill = (column: FillableLeadColumn, value: string | null | undefined) => {
    const v = clean(value);
    if (v && blank(lead[column])) patch[column] = v;
  };
  fill("email", fillable.email);
  fill("phone", fillable.phone);
  fill("company_name", p.company);
  fill("city", p.locality);
  fill("origin_course", p.course);
  fill("origin_campaign", p.campaign);
  return patch;
}

async function applyToExistingLead(admin: any, leadId: string, p: IntakePayload, email: string | null, phone: string | null, note: string, now: Date): Promise<IntakeResult | null> {
  const { data, error } = await admin.from("leads")
    .select("id, tags, notes, email, phone, company_name, city, origin_course, origin_campaign")
    .eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("id", leadId).maybeSingle();
  if (error || !data) return null;
  const lead = data as ExistingLeadRow;

  // Email ou telefone só preenchem o vazio se não pertencerem já a outra lead.
  const freeFor = async (input: { email?: string; phone?: string }): Promise<boolean> => {
    const found = await findActiveLeadId(admin, input);
    return !found.error && (!found.id || found.id === lead.id);
  };
  const fillable = {
    email: email && blank(lead.email) && (await freeFor({ email })) ? email : null,
    phone: phone && blank(lead.phone) && (await freeFor({ phone })) ? phone : null,
  };

  const patch = buildExistingLeadPatch(lead, p, note, fillable);
  if (Object.keys(patch).length > 0) {
    const upd = await admin.from("leads").update(patch).eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("id", lead.id);
    if (upd.error) return null;
  }
  if (!(await recordConsent(admin, "lead", lead.id, p, email, phone, now))) return null;
  return { result: "updated", lead_id: lead.id };
}

async function applyToContact(admin: any, contactId: string, p: IntakePayload, email: string | null, phone: string | null, note: string, now: Date): Promise<IntakeResult | null> {
  const { data: contact, error } = await admin.from("contacts").select("id, tags, notes")
    .eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("id", contactId).maybeSingle();
  if (error || !contact) return null;
  const patch: { tags?: string[]; notes?: string } = {};
  const merged = mergeAcademyTags(contact.tags, p.event);
  if (merged.changed) patch.tags = merged.tags;
  const notes = appendAcademyNote(contact.notes, note, noteMarker(p));
  if (notes !== null) patch.notes = notes;
  if (Object.keys(patch).length > 0) {
    const upd = await admin.from("contacts").update(patch).eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("id", contact.id);
    if (upd.error) return null;
  }
  if (!(await recordConsent(admin, "contact", contact.id, p, email, phone, now))) return null;
  return { result: "already_contact", contact_id: contact.id };
}

async function createLead(admin: any, p: IntakePayload, email: string | null, phone: string | null, note: string, now: Date): Promise<IntakeResult | null> {
  const row: Record<string, unknown> = {
    workspace_id: ACADEMY_WORKSPACE_ID,
    name: clean(p.name) ?? email ?? phone,
    email,
    phone,
    status: "new",
    source: ACADEMY_SOURCE,
    tags: mergeAcademyTags([], p.event).tags,
    origin_course: clean(p.course),
    origin_campaign: clean(p.campaign),
    company_name: clean(p.company),
    city: clean(p.locality),
    notes: note,
  };
  const ins = await admin.from("leads").insert(row).select("id").maybeSingle();
  if (ins.error || !ins.data?.id) {
    // Telefone já pertence a uma lead ativa (regra do myMYA Hub): trata como lead existente.
    const existingId = await leadFromPhoneConflict(admin, ins.error);
    return existingId ? applyToExistingLead(admin, existingId, p, email, phone, note, now) : null;
  }
  if (!(await recordConsent(admin, "lead", ins.data.id, p, email, phone, now))) return null;
  return { result: "created", lead_id: ins.data.id };
}

export async function processIntake(admin: any, p: IntakePayload, now: Date): Promise<IntakeResponse> {
  const email = normalizeEmail(p.email);
  const phone = normalizePhone(p.phone);

  const claim = await claimEvent(admin, p, now);
  if (claim.kind === "error") return { status: 503, body: { ok: false, error: "temporarily_unavailable" } };
  if (claim.kind === "busy") return { status: 409, body: { ok: false, error: "in_progress" } };
  if (claim.kind === "done") return { status: 200, body: { ok: true, duplicate: true, ...claim.result } };

  let result: IntakeResult | null = null;
  try {
    // Pedido anterior com o mesmo external_id já ligado a uma lead: segue essa lead.
    const { data: earlier, error: earlierErr } = await admin.from(EVENTS_TABLE).select("lead_id")
      .eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("external_id", p.external_id).eq("status", "done")
      .order("updated_at", { ascending: false }).limit(5);
    if (earlierErr) throw new Error("lookup_failed");
    const linkedLeadId = (earlier ?? []).find((r: any) => r.lead_id)?.lead_id ?? null;

    const target = await resolveMymiaTarget(admin, ACADEMY_WORKSPACE_ID, linkedLeadId, email, phone);
    const note = buildAcademyNote(p, now);
    if (target.action === "create") {
      result = await createLead(admin, p, email, phone, note, now);
    } else if (target.action === "update") {
      result = await applyToExistingLead(admin, target.leadId, p, email, phone, note, now);
    } else if (target.reason === "ja_e_contacto" && target.contactId) {
      result = await applyToContact(admin, target.contactId, p, email, phone, note, now);
    } else if (target.reason === "lead_convertida_ou_arquivada") {
      // Lead arquivada: não se reabre nem se altera; fica só o registo do pedido.
      result = { result: "skipped", reason: "lead_archived", lead_id: target.leadId ?? null };
    }
  } catch {
    result = null;
  }

  const settled = await settleEvent(admin, claim.id, now, result);
  if (!result || !settled) return { status: 503, body: { ok: false, error: "temporarily_unavailable" } };
  return { status: 200, body: { ok: true, duplicate: false, ...result } };
}

// ─── Pedido HTTP ────────────────────────────────────────────────────────────

export type IntakeDeps = {
  secret: string | null | undefined;
  getAdmin: () => any | Promise<any>;
  now?: () => Date;
  log?: (entry: Record<string, unknown>) => void;
};

function json(res: IntakeResponse): Response {
  return new Response(JSON.stringify(res.body), { status: res.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

export async function handleIntakeRequest(req: Request, deps: IntakeDeps): Promise<Response> {
  const now = (deps.now ?? (() => new Date()))();
  const log = deps.log ?? (() => {});
  if (req.method !== "POST") return json({ status: 405, body: { ok: false, error: "method_not_allowed" } });
  // Sem segredo configurado não se lê nem grava nada.
  if (!deps.secret) {
    log({ outcome: "not_configured" });
    return json({ status: 503, body: { ok: false, error: "not_configured" } });
  }

  const rawBody = await req.text();
  if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) return json({ status: 413, body: { ok: false, error: "payload_too_large" } });

  const check = await verifyAcademySignature(deps.secret, req.headers.get("x-academy-timestamp"), req.headers.get("x-academy-signature"), rawBody, now.getTime());
  if (!check.ok) {
    log({ outcome: "unauthorized", reason: check.reason });
    return json({ status: 401, body: { ok: false, error: "unauthorized", reason: check.reason } });
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return json({ status: 400, body: { ok: false, error: "invalid_json" } });
  }
  const parsed = IntakeSchema.safeParse(parsedJson);
  if (!parsed.success) {
    // Só nomes de campos e códigos; nunca os valores recebidos.
    const fields = [...new Set(parsed.error.issues.map((i) => (i.code === "unrecognized_keys" ? "unknown_fields" : String(i.path[0] ?? "body"))))];
    log({ outcome: "invalid_payload", fields });
    return json({ status: 400, body: { ok: false, error: "invalid_payload", fields } });
  }

  const res = await processIntake(await deps.getAdmin(), parsed.data, now);
  log({
    outcome: res.status === 200 ? "ok" : "error",
    status: res.status,
    event: parsed.data.event,
    result: res.body["result"] ?? res.body["error"] ?? null,
    duplicate: res.body["duplicate"] ?? null,
    lead_id: res.body["lead_id"] ?? null,
    contact_id: res.body["contact_id"] ?? null,
  });
  return json(res);
}
