// FastCRM — Receção de pessoas e compras do PARE Games no workspace Business Game CEO.
// Regras (resumo em src/lib/games/AGENTS.md):
// - O workspace é fixo no servidor; um workspace enviado no pedido é ignorado.
// - Assinatura HMAC-SHA256 de `<timestamp>.<corpo>` com GAMES_INTAKE_SECRET, janela de 5 minutos.
// - Idempotente por external_id (tabela games_intake_events).
// - A pessoa é identificada pelo email; ficha existente só recebe etiquetas, histórico e campos vazios.
// - Compra paga: a lead passa a contacto (cliente) e fica uma oportunidade ganha.
// - Nunca envia mensagens nem inscreve em sequências.
// - Registos sem dados pessoais (só evento, resultado e ids internos).
// Corre só no servidor (rota /api/public/games-intake).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { z } from "zod";
import {
  MAX_BODY_BYTES,
  normalizeEmail,
  normalizePhone,
  signAcademyBody,
  verifyAcademySignature,
} from "../academy/leadIntake.server";
import { leadHistoryMigrations } from "../leads/conversionHistory";

export const GAMES_WORKSPACE_ID = "0d2701a5-e5dd-4f0d-be64-77742c6df661";
export const GAMES_SOURCE = "PARE Games";
export const GAMES_BASE_TAG = "PARE Games";
export const GAMES_CUSTOMER_TAG = "pare-games-cliente";
export const GAMES_REFUND_TAG = "pare-games-reembolso";
export const GAMES_REFUND_REASON = "Reembolso PARE Games";
export const GAMES_NO_CONSENT_NOTE = "PARE Games: sem autorização para marketing (email e WhatsApp).";
const GAMES_CONSENT_SOURCE = "PARE Games: consentimento de marketing";

export const GAMES_EVENTS = [
  "lead_created",
  "account_created",
  "game_started",
  "free_limit_reached",
  "game_finished",
  "purchase_paid",
  "purchase_refunded",
  "coupon_redeemed",
] as const;
export type GamesEvent = (typeof GAMES_EVENTS)[number];

const EVENT_LABELS: Record<GamesEvent, string> = {
  lead_created: "Desafio grátis",
  account_created: "Conta criada",
  game_started: "Jogo iniciado",
  free_limit_reached: "Limite grátis atingido",
  game_finished: "Jogo terminado",
  purchase_paid: "Compra paga",
  purchase_refunded: "Compra reembolsada",
  coupon_redeemed: "Cupão usado",
};

const CLAIM_STALE_MS = 2 * 60 * 1000;
const EVENTS_TABLE = "games_intake_events";
const WS = GAMES_WORKSPACE_ID;

// ─── Validação do pedido ────────────────────────────────────────────────────

const optText = (max: number) => z.string().trim().max(max).optional().nullable();
const optDate = z.string().datetime({ offset: true }).optional().nullable();

// Campos desconhecidos (incluindo qualquer id de workspace) são descartados, nunca usados.
export const GamesIntakeSchema = z
  .object({
    external_id: z.string().trim().min(1).max(128),
    event: z.enum(GAMES_EVENTS),
    email: z.string().trim().email().max(255),
    name: optText(255),
    phone: optText(32),
    game: optText(120),
    level: z.union([z.string().trim().max(60), z.number().finite()]).optional().nullable(),
    product: optText(200),
    amount: z.number().finite().min(0).max(1_000_000).optional().nullable(),
    currency: z.string().trim().regex(/^[A-Za-z]{3}$/).optional().nullable(),
    marketing_consent: z.boolean().optional().nullable(),
    marketing_consent_at: optDate,
    campaign: optText(200),
    utm_source: optText(200),
    utm_medium: optText(200),
    utm_content: optText(200),
    occurred_at: optDate,
  })
  .superRefine((v, ctx) => {
    if (v.event === "purchase_paid" && typeof v.amount !== "number") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["amount"], message: "amount_required" });
    }
  });

export type GamesPayload = z.infer<typeof GamesIntakeSchema>;

const clean = (v: string | number | null | undefined): string | null => {
  const t = String(v ?? "").trim();
  return t.length > 0 ? t : null;
};
const blank = (v: unknown): boolean => typeof v !== "string" || v.trim().length === 0;
const lower = (v: unknown): string => String(v ?? "").trim().toLowerCase();
const escapeLike = (v: string): string => v.replace(/[\\%_]/g, (m) => `\\${m}`);

export const signGamesBody = signAcademyBody;

// ─── Etiquetas e histórico ──────────────────────────────────────────────────

export function gameTag(game: string | null | undefined): string | null {
  const slug = (game ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug ? `jogo-${slug}` : null;
}

/** Compra paga com valor: é o que faz um cliente e uma oportunidade. Cupões e compras a 0 € não. */
export function isPaidPurchase(p: Pick<GamesPayload, "event" | "amount">): boolean {
  return p.event === "purchase_paid" && typeof p.amount === "number" && p.amount > 0;
}

export function eventTags(p: GamesPayload): string[] {
  const tags = [GAMES_BASE_TAG];
  const game = gameTag(p.game);
  if (game) tags.push(game);
  if (isPaidPurchase(p)) tags.push(GAMES_CUSTOMER_TAG);
  if (p.event === "purchase_refunded") tags.push(GAMES_REFUND_TAG);
  return tags;
}

/** Junta etiquetas sem retirar nem alterar as que já existem. */
export function mergeTags(existing: string[] | null | undefined, add: string[]): { tags: string[]; changed: boolean } {
  const tags = Array.isArray(existing) ? existing.filter((t) => typeof t === "string") : [];
  const before = tags.length;
  for (const tag of add) if (!tags.some((t) => t.toLowerCase() === tag.toLowerCase())) tags.push(tag);
  return { tags, changed: tags.length !== before };
}

export function refMarker(externalId: string): string {
  return `ref pare-games:${externalId}`;
}

function ptDate(iso: string | null | undefined, now: Date): string {
  return new Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", dateStyle: "short", timeStyle: "short" }).format(iso ? new Date(iso) : now);
}

function money(p: GamesPayload): string | null {
  if (typeof p.amount !== "number") return null;
  return `${p.amount.toFixed(2).replace(".", ",")} ${(clean(p.currency) ?? "EUR").toUpperCase()}`;
}

export function buildActivity(p: GamesPayload, now: Date): { title: string; description: string; metadata: Record<string, unknown> } {
  const lines: string[] = [];
  const add = (label: string, value: string | number | null | undefined) => {
    const v = clean(value);
    if (v) lines.push(`${label}: ${v}`);
  };
  add("Jogo", p.game);
  add("Nível", p.level);
  add("Produto", p.product);
  add("Valor", money(p));
  add("Campanha", p.campaign);
  const utm = [p.utm_source, p.utm_medium, p.utm_content].map((v) => clean(v) ?? "—");
  if (utm.some((v) => v !== "—")) lines.push(`UTM (origem / meio / conteúdo): ${utm.join(" / ")}`);
  lines.push(`Data: ${ptDate(p.occurred_at, now)}`);
  return {
    title: `PARE Games · ${EVENT_LABELS[p.event]}`,
    description: lines.join("\n"),
    metadata: {
      source: "pare_games",
      pare_games_external_id: p.external_id,
      event: p.event,
      game: clean(p.game),
      level: clean(p.level),
      product: clean(p.product),
      amount: typeof p.amount === "number" ? p.amount : null,
      currency: typeof p.amount === "number" ? (clean(p.currency) ?? "EUR").toUpperCase() : null,
    },
  };
}

// ─── Tipos ──────────────────────────────────────────────────────────────────

export type GamesResult = {
  result: "created" | "updated" | "contact_updated" | "converted" | "skipped";
  lead_id?: string | null;
  contact_id?: string | null;
  opportunity_id?: string | null;
  reason?: string;
  opportunity?: string;
  refund?: string;
};
export type GamesResponse = { status: number; body: Record<string, unknown> };

type LeadRow = Record<string, any> & { id: string };
type ContactRow = { id: string; tags: string[] | null; phone: string | null; marketing_opt_in: boolean | null };
type Target = { type: "lead" | "contact"; id: string };

class StepError extends Error {}
const must = <T extends { error: any }>(res: T, step: string): T => {
  if (res.error) throw new StepError(step);
  return res;
};

// ─── Pessoa (por email, dentro do workspace) ────────────────────────────────

async function findPerson(admin: any, email: string): Promise<{ contact: ContactRow | null; lead: LeadRow | null; archivedLead: LeadRow | null }> {
  const pattern = escapeLike(email);
  const same = (r: any) => lower(r?.email) === email;

  const contacts = must(
    await admin.from("contacts").select("id, email, tags, phone, marketing_opt_in")
      .eq("workspace_id", WS).is("archived_at", null).ilike("email", pattern)
      .order("created_at", { ascending: true }).limit(20),
    "contact_lookup",
  );
  const contact = ((contacts.data ?? []) as any[]).find(same) ?? null;

  const leads = must(
    await admin.from("leads").select("*").eq("workspace_id", WS).ilike("email", pattern)
      .order("created_at", { ascending: true }).limit(50),
    "lead_lookup",
  );
  const rows = ((leads.data ?? []) as LeadRow[]).filter(same);
  let lead = rows.find((r) => !r["archived_at"]) ?? null;
  let archivedLead: LeadRow | null = null;
  if (!lead) {
    const old = rows[0] ?? null;
    // Lead arquivada por fusão de duplicados: segue para a principal.
    if (old?.["merged_into_lead_id"]) {
      const main = must(
        await admin.from("leads").select("*").eq("workspace_id", WS).eq("id", old["merged_into_lead_id"]).maybeSingle(),
        "lead_merge_lookup",
      );
      if (main.data && !main.data.archived_at) lead = main.data as LeadRow;
    }
    if (!lead) archivedLead = old;
  }
  return { contact, lead, archivedLead };
}

async function createLead(admin: any, p: GamesPayload, email: string, phone: string | null): Promise<LeadRow> {
  const row: Record<string, unknown> = {
    workspace_id: WS,
    name: clean(p.name) ?? email,
    email,
    phone,
    status: "new",
    source: GAMES_SOURCE,
    tags: eventTags(p),
    origin_campaign: clean(p.campaign),
  };
  let ins = await admin.from("leads").insert(row).select("*").maybeSingle();
  // Telefone já usado por outra lead (regra de duplicados): a pessoa é o email, entra sem telefone.
  if (ins.error?.code === "23505" && phone) ins = await admin.from("leads").insert({ ...row, phone: null }).select("*").maybeSingle();
  if (ins.error || !ins.data?.id) throw new StepError("lead_insert");
  return ins.data as LeadRow;
}

/** Lead existente: só etiquetas novas e campos vazios. Nunca origem, estado, responsável nem notas. */
export function buildLeadPatch(lead: LeadRow, p: GamesPayload, phone: string | null): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  const merged = mergeTags(lead["tags"], eventTags(p));
  if (merged.changed) patch["tags"] = merged.tags;
  const name = clean(p.name);
  // Um nome igual ao próprio email é o marcador de «sem nome» deixado por este recetor.
  if (name && (blank(lead["name"]) || lower(lead["name"]) === lower(lead["email"]))) patch["name"] = name;
  if (phone && blank(lead["phone"])) patch["phone"] = phone;
  const campaign = clean(p.campaign);
  if (campaign && blank(lead["origin_campaign"])) patch["origin_campaign"] = campaign;
  return patch;
}

async function updateLead(admin: any, lead: LeadRow, p: GamesPayload, phone: string | null): Promise<LeadRow> {
  const patch = buildLeadPatch(lead, p, phone);
  if (Object.keys(patch).length === 0) return lead;
  let upd = await admin.from("leads").update(patch).eq("workspace_id", WS).eq("id", lead.id);
  if (upd.error?.code === "23505" && "phone" in patch) {
    delete patch["phone"];
    if (Object.keys(patch).length === 0) return lead;
    upd = await admin.from("leads").update(patch).eq("workspace_id", WS).eq("id", lead.id);
  }
  must(upd, "lead_update");
  return { ...lead, ...patch };
}

async function updateContact(admin: any, contact: ContactRow, p: GamesPayload, phone: string | null): Promise<void> {
  const patch: Record<string, unknown> = {};
  const merged = mergeTags(contact.tags, eventTags(p));
  if (merged.changed) patch["tags"] = merged.tags;
  if (phone && blank(contact.phone)) patch["phone"] = phone;
  if (Object.keys(patch).length === 0) return;
  must(await admin.from("contacts").update(patch).eq("workspace_id", WS).eq("id", contact.id), "contact_update");
}

// ─── Compra: lead passa a contacto, como o botão «Converter» da app ─────────

const CONTACT_COPY_COLUMNS = [
  "linkedin_url", "facebook_url", "instagram_url", "twitter_url", "tax_id",
  "address", "city", "postal_code", "region", "country", "website",
] as const;

async function workspaceOwnerId(admin: any): Promise<string> {
  const ws = must(await admin.from("workspaces").select("owner_id").eq("id", WS).maybeSingle(), "workspace_lookup");
  if (!ws.data?.owner_id) throw new StepError("workspace_owner_missing");
  return ws.data.owner_id as string;
}

async function createContactFromLead(admin: any, lead: LeadRow, p: GamesPayload, now: Date): Promise<ContactRow> {
  const row: Record<string, unknown> = {
    workspace_id: WS,
    created_by: await workspaceOwnerId(admin),
    name: lead["name"],
    email: lead["email"],
    phone: lead["phone"] ?? null,
    tags: mergeTags(lead["tags"], eventTags(p)).tags,
    notes: lead["notes"] ?? null,
    source: lead["source"] ?? GAMES_SOURCE,
    client_since: (p.occurred_at ?? now.toISOString()).slice(0, 10),
    marketing_opt_in: p.marketing_consent === true,
  };
  for (const column of CONTACT_COPY_COLUMNS) if (!blank(lead[column])) row[column] = lead[column];
  const ins = await admin.from("contacts").insert(row).select("id, tags, phone, marketing_opt_in").maybeSingle();
  if (ins.error || !ins.data?.id) throw new StepError("contact_insert");
  return ins.data as ContactRow;
}

const MISSING_OBJECT_CODES = new Set(["42P01", "42703", "PGRST204", "PGRST205"]);

/** Passa o histórico da lead para o contacto e arquiva a lead (nunca a apaga). Pode repetir-se sem estragos. */
async function finishConversion(admin: any, lead: LeadRow, contactId: string, now: Date): Promise<void> {
  // Mesmas tabelas que a conversão feita na app (src/lib/leads/conversionHistory.ts).
  const moved = await Promise.all(
    leadHistoryMigrations(lead.id, contactId, "contact").map(async (op) => {
      let query = admin.from(op.table).update(op.update);
      for (const [column, value] of Object.entries(op.match)) query = query.eq(column, value);
      const { error } = await query;
      return !error || MISSING_OBJECT_CODES.has(String(error.code ?? ""));
    }),
  );
  if (moved.includes(false)) throw new StepError("history_move");

  // A autorização (ou falta dela) registada na lead acompanha a pessoa.
  const consent = must(
    await admin.from("outreach_validations").select("*").eq("workspace_id", WS).eq("entity_type", "lead").eq("entity_id", lead.id).maybeSingle(),
    "consent_lookup",
  );
  if (consent.data) {
    const { id: _id, created_at: _c, updated_at: _u, ...copy } = consent.data as Record<string, unknown>;
    const ins = await admin.from("outreach_validations").insert({ ...copy, entity_type: "contact", entity_id: contactId });
    if (ins.error && ins.error.code !== "23505") throw new StepError("consent_copy");
  }

  if (!lead["archived_at"]) {
    must(
      await admin.from("leads").update({ archived_at: now.toISOString(), status: "completed", archive_reason: "converted_to_contact" })
        .eq("workspace_id", WS).eq("id", lead.id),
      "lead_archive",
    );
  }
}

// ─── Histórico e autorização para marketing ─────────────────────────────────

async function recordActivity(admin: any, target: Target, p: GamesPayload, now: Date): Promise<void> {
  const activity = buildActivity(p, now);
  const existing = must(
    await admin.from("entity_activities").select("id").eq("workspace_id", WS)
      .contains("metadata", { pare_games_external_id: p.external_id }).limit(1),
    "activity_lookup",
  );
  if (((existing.data ?? []) as any[]).length > 0) return;
  must(
    await admin.from("entity_activities").insert({
      workspace_id: WS,
      entity_type: target.type,
      entity_id: target.id,
      activity_type: "custom",
      title: activity.title,
      description: activity.description,
      metadata: activity.metadata,
      created_at: p.occurred_at ?? now.toISOString(),
    }),
    "activity_insert",
  );
}

/**
 * Sem marketing_consent verdadeiro a pessoa fica marcada como sem autorização (sem fundamento, sem canais).
 * Um registo confirmado ou escrito por alguém da equipa nunca é alterado; `false` expresso retira só a
 * autorização que este recetor tinha registado; um evento sem o campo não retira nada.
 */
async function applyConsent(admin: any, target: Target, p: GamesPayload, phone: string | null, customer: boolean, now: Date): Promise<void> {
  const found = must(
    await admin.from("outreach_validations").select("id, legal_basis, consent_source, validated_by, notes")
      .eq("workspace_id", WS).eq("entity_type", target.type).eq("entity_id", target.id).maybeSingle(),
    "consent_lookup",
  );
  const row = found.data as { id: string; legal_basis: string | null; consent_source: string | null; validated_by: string | null; notes: string | null } | null;
  const ours = !!row && !row.validated_by;
  const ownMark = ours && !row.legal_basis && (row.notes ?? "").startsWith(GAMES_NO_CONSENT_NOTE);
  const ownConsent = ours && row.legal_basis === "consent" && (row.consent_source ?? "").startsWith(GAMES_CONSENT_SOURCE);

  const granted = {
    is_validated: false,
    legal_basis: "consent",
    consent_source: `${GAMES_CONSENT_SOURCE} (${EVENT_LABELS[p.event]})`,
    consent_recorded_at: p.marketing_consent_at ?? p.occurred_at ?? now.toISOString(),
    allowed_channels: phone ? ["email", "whatsapp"] : ["email"],
    notes: "Preenchido automaticamente a partir do PARE Games. Confirme antes de contactar.",
  };
  const denied = {
    is_validated: false,
    legal_basis: null,
    consent_source: null,
    consent_recorded_at: null,
    allowed_channels: [] as string[],
    notes: GAMES_NO_CONSENT_NOTE,
  };

  let values: typeof granted | typeof denied | null = null;
  if (p.marketing_consent === true) {
    if (!row || ownMark) values = granted;
  } else if (!row || (p.marketing_consent === false && ownConsent)) {
    values = denied;
  }
  if (!values) return;

  if (row) {
    must(await admin.from("outreach_validations").update(values).eq("workspace_id", WS).eq("id", row.id), "consent_update");
  } else {
    const ins = await admin.from("outreach_validations").insert({
      workspace_id: WS,
      entity_type: target.type,
      entity_id: target.id,
      recipient_category: "individual",
      relationship_kind: customer ? "existing_customer" : "new",
      ...values,
    });
    if (ins.error && ins.error.code !== "23505") throw new StepError("consent_insert");
  }
  if (target.type === "contact") {
    must(
      await admin.from("contacts").update({ marketing_opt_in: values === granted }).eq("workspace_id", WS).eq("id", target.id),
      "contact_opt_in",
    );
  }
}

// ─── Oportunidade ganha e reembolso ─────────────────────────────────────────

async function createWonOpportunity(admin: any, contactId: string, p: GamesPayload, now: Date): Promise<{ id: string | null; note?: string }> {
  const marker = refMarker(p.external_id);
  const earlier = must(
    await admin.from("opportunities").select("id, notes").eq("workspace_id", WS).eq("source", GAMES_SOURCE)
      .ilike("notes", `%${escapeLike(marker)}%`).limit(20),
    "opportunity_lookup",
  );
  const already = ((earlier.data ?? []) as any[]).find((o) => String(o.notes ?? "").includes(`(${marker})`));
  if (already) return { id: already.id };

  // Etapa de fecho que o workspace já tem: a de maior probabilidade, depois a última.
  const stages = must(
    await admin.from("pipeline_stages").select("id, pipeline_id, probability, position").eq("workspace_id", WS)
      .order("probability", { ascending: false, nullsFirst: false }).order("position", { ascending: false }).limit(1),
    "stage_lookup",
  );
  const stage = ((stages.data ?? []) as any[])[0];
  if (!stage?.id) return { id: null, note: "no_pipeline_stage" };

  const when = p.occurred_at ?? now.toISOString();
  const ins = await admin.from("opportunities").insert({
    workspace_id: WS,
    title: clean(p.product) ?? (clean(p.game) ? `PARE Games · ${clean(p.game)}` : "Compra PARE Games"),
    value: p.amount,
    currency: (clean(p.currency) ?? "EUR").toUpperCase(),
    stage_id: stage.id,
    pipeline_id: stage.pipeline_id ?? null,
    owner_id: await workspaceOwnerId(admin),
    status: "won",
    probability: 100,
    contact_id: contactId,
    source: GAMES_SOURCE,
    campaign: clean(p.campaign),
    expected_close_date: when.slice(0, 10),
    notes: `Compra paga no PARE Games em ${ptDate(p.occurred_at, now)}. (${marker})`,
  }).select("id").maybeSingle();
  if (ins.error || !ins.data?.id) throw new StepError("opportunity_insert");
  return { id: ins.data.id as string };
}

/** Marca o reembolso na compra correspondente, sem apagar: total passa a «perdida», parcial fica só anotado. */
async function markRefund(admin: any, contactId: string | null, p: GamesPayload, now: Date): Promise<{ id: string | null; note: string }> {
  if (!contactId) return { id: null, note: "no_matching_purchase" };
  const marker = refMarker(p.external_id);
  const found = must(
    await admin.from("opportunities").select("id, title, value, status, notes").eq("workspace_id", WS)
      .eq("source", GAMES_SOURCE).eq("contact_id", contactId).order("created_at", { ascending: false }).limit(50),
    "refund_lookup",
  );
  const all = (found.data ?? []) as Array<{ id: string; title: string | null; value: number | null; status: string; notes: string | null }>;
  const done = all.find((o) => (o.notes ?? "").includes(`(${marker})`));
  if (done) return { id: done.id, note: done.status === "lost" ? "opportunity_marked" : "partial_noted" };

  const won = all.filter((o) => o.status === "won");
  const product = lower(p.product);
  const byProduct = product ? won.filter((o) => lower(o.title) === product) : [];
  const opp = product ? (byProduct[0] ?? (won.length === 1 ? won[0] : undefined)) : won[0];
  if (!opp) return { id: null, note: "no_matching_purchase" };

  const full = typeof p.amount !== "number" || p.amount >= Number(opp.value ?? 0);
  const line = `${full ? "Reembolso total" : `Reembolso parcial de ${money(p)}`} em ${ptDate(p.occurred_at, now)}. (${marker})`;
  const patch: Record<string, unknown> = { notes: blank(opp.notes) ? line : `${(opp.notes ?? "").trimEnd()}\n${line}` };
  if (full) {
    patch["status"] = "lost";
    patch["lost_reason"] = GAMES_REFUND_REASON;
  }
  must(await admin.from("opportunities").update(patch).eq("workspace_id", WS).eq("id", opp.id), "refund_update");
  return { id: opp.id, note: full ? "opportunity_marked" : "partial_noted" };
}

// ─── Processamento ──────────────────────────────────────────────────────────

async function applyEvent(admin: any, p: GamesPayload, now: Date): Promise<GamesResult> {
  const email = normalizeEmail(p.email);
  if (!email) throw new StepError("email_missing");
  const phone = normalizePhone(p.phone);
  const paid = isPaidPurchase(p);

  const person = await findPerson(admin, email);
  let contact = person.contact;
  let lead = person.lead;
  let kind: GamesResult["result"] = contact ? "contact_updated" : "updated";

  if (!contact && !lead) {
    if (person.archivedLead && !paid) {
      // Lead arquivada à mão: não se reabre nem se altera; fica só o registo técnico do pedido.
      return { result: "skipped", reason: "lead_archived", lead_id: person.archivedLead.id };
    }
    kind = "created";
    // Quem compra sem ficha anterior entra logo como contacto (cliente), sem lead intermédia.
    if (!person.archivedLead && !paid) lead = await createLead(admin, p, email, phone);
  } else if (!contact && lead) {
    lead = await updateLead(admin, lead, p, phone);
  }

  if (paid) {
    const origin = lead ?? person.archivedLead;
    if (!contact) {
      const base = origin ?? { id: "", name: clean(p.name) ?? email, email, phone, source: GAMES_SOURCE };
      contact = await createContactFromLead(admin, base, p, now);
      if (origin) kind = "converted";
    }
    if (contact && origin) await finishConversion(admin, origin, contact.id, now);
  }
  if (person.contact) await updateContact(admin, person.contact, p, phone);

  const target: Target | null = contact ? { type: "contact", id: contact.id } : lead ? { type: "lead", id: lead.id } : null;
  if (!target) throw new StepError("no_target");

  await recordActivity(admin, target, p, now);
  await applyConsent(admin, target, p, phone, paid || !!person.contact, now);

  const result: GamesResult = {
    result: kind,
    lead_id: lead?.id ?? person.archivedLead?.id ?? null,
    contact_id: contact?.id ?? null,
    opportunity_id: null,
  };
  if (paid && contact) {
    const opp = await createWonOpportunity(admin, contact.id, p, now);
    result.opportunity_id = opp.id;
    if (opp.note) result.opportunity = opp.note;
  } else if (p.event === "purchase_refunded") {
    const refund = await markRefund(admin, contact?.id ?? null, p, now);
    result.opportunity_id = refund.id;
    result.refund = refund.note;
  }
  return result;
}

type Claim = { kind: "claimed"; id: string } | { kind: "done"; result: GamesResult } | { kind: "busy" } | { kind: "error" };

async function claimEvent(admin: any, p: GamesPayload, now: Date): Promise<Claim> {
  const ins = await admin.from(EVENTS_TABLE)
    .insert({ workspace_id: WS, external_id: p.external_id, event: p.event, status: "processing", occurred_at: p.occurred_at ?? null })
    .select("id").maybeSingle();
  if (!ins.error && ins.data?.id) return { kind: "claimed", id: ins.data.id };
  if (ins.error?.code !== "23505") return { kind: "error" };

  const { data: row, error } = await admin.from(EVENTS_TABLE).select("id, status, result, updated_at")
    .eq("workspace_id", WS).eq("external_id", p.external_id).maybeSingle();
  if (error || !row) return { kind: "error" };
  if (row.status === "done") return { kind: "done", result: (row.result ?? { result: "skipped" }) as GamesResult };
  if (row.status === "processing" && now.getTime() - new Date(row.updated_at).getTime() < CLAIM_STALE_MS) return { kind: "busy" };

  // Tentativa anterior falhou ou ficou a meio: retoma, só se ninguém a retomou entretanto.
  const upd = await admin.from(EVENTS_TABLE).update({ status: "processing", updated_at: now.toISOString() })
    .eq("id", row.id).eq("status", row.status).eq("updated_at", row.updated_at).select("id").maybeSingle();
  if (upd.error || !upd.data?.id) return { kind: "busy" };
  return { kind: "claimed", id: row.id };
}

async function settleEvent(admin: any, id: string, now: Date, result: GamesResult | null): Promise<boolean> {
  const { error } = await admin.from(EVENTS_TABLE).update({
    status: result ? "done" : "failed",
    result,
    lead_id: result?.lead_id ?? null,
    contact_id: result?.contact_id ?? null,
    opportunity_id: result?.opportunity_id ?? null,
    updated_at: now.toISOString(),
  }).eq("id", id);
  return !error;
}

export async function processGamesEvent(admin: any, p: GamesPayload, now: Date): Promise<GamesResponse & { step?: string }> {
  const claim = await claimEvent(admin, p, now);
  if (claim.kind === "error") return { status: 503, body: { ok: false, error: "temporarily_unavailable" } };
  if (claim.kind === "busy") return { status: 409, body: { ok: false, error: "in_progress" } };
  if (claim.kind === "done") return { status: 200, body: { ok: true, duplicate: true, ...claim.result } };

  let result: GamesResult | null = null;
  let step: string | undefined;
  try {
    result = await applyEvent(admin, p, now);
  } catch (e) {
    // Só o nome do passo que falhou; nunca a mensagem, que pode trazer dados da pessoa.
    step = e instanceof StepError ? e.message : "unexpected";
  }
  const settled = await settleEvent(admin, claim.id, now, result);
  if (!result || !settled) {
    return { status: 503, body: { ok: false, error: "temporarily_unavailable" }, ...(step ? { step } : { step: "settle" }) };
  }
  return { status: 200, body: { ok: true, duplicate: false, ...result } };
}

// ─── Pedido HTTP ────────────────────────────────────────────────────────────

export type GamesIntakeDeps = {
  secret: string | null | undefined;
  getAdmin: () => any | Promise<any>;
  now?: () => Date;
  log?: (entry: Record<string, unknown>) => void;
};

function json(res: GamesResponse): Response {
  return new Response(JSON.stringify(res.body), { status: res.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

export async function handleGamesIntakeRequest(req: Request, deps: GamesIntakeDeps): Promise<Response> {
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

  const check = await verifyAcademySignature(deps.secret, req.headers.get("x-games-timestamp"), req.headers.get("x-games-signature"), rawBody, now.getTime());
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
  const parsed = GamesIntakeSchema.safeParse(parsedJson);
  if (!parsed.success) {
    // Só nomes de campos; nunca os valores recebidos.
    const fields = [...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "body")))];
    const unknownEvent = fields.includes("event");
    log({ outcome: "invalid_payload", fields });
    return json({ status: 422, body: { ok: false, error: unknownEvent ? "unknown_event" : "invalid_payload", fields } });
  }

  const res = await processGamesEvent(await deps.getAdmin(), parsed.data, now);
  log({
    outcome: res.status === 200 ? "ok" : "error",
    status: res.status,
    event: parsed.data.event,
    result: res.body["result"] ?? res.body["error"] ?? null,
    step: res.step ?? null,
    duplicate: res.body["duplicate"] ?? null,
    lead_id: res.body["lead_id"] ?? null,
    contact_id: res.body["contact_id"] ?? null,
    opportunity_id: res.body["opportunity_id"] ?? null,
  });
  return json({ status: res.status, body: res.body });
}
