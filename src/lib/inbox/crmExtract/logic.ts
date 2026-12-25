// Regras da extração CRM a partir de mensagens: contexto mínimo, confiança, duplicados, origem e
// o plano de escrita quando uma pessoa aceita. Sem Deno nem rede: tudo testável no vitest.
//
// Princípios:
//  - nada é escrito no CRM aqui; `planApply` só descreve a escrita, que o handler faz com o JWT da
//    pessoa (RLS e permissões dela);
//  - uma atualização só preenche campos vazios (nunca sobrescreve);
//  - o telefone de um contacto novo vem dos metadados da mensagem, nunca do modelo;
//  - a origem (conversa, grupo, mensagem, data, excerto ocultado) fica em cada sugestão.

import { redactText } from "../../../../supabase/functions/_shared/llm-gateway";
import { phoneOptOutVariants } from "../../../../supabase/functions/_shared/phoneVariants";
import {
  ENTITY_KINDS,
  MAX_CONTEXT_MESSAGES,
  MAX_MESSAGE_CHARS,
  type Basis,
  type EntityKind,
  type ExtractInput,
  type ModelCandidate,
  type ModelOutput,
} from "./prompt";

// ── Definições por workspace ─────────────────────────────────────────────────

export interface ExtractionSettings {
  enabled: boolean;
  channels: string[];
  include_groups: boolean;
  /** Vazio = todos os grupos (quando include_groups). */
  allowed_group_ids: string[];
  entity_types: EntityKind[];
  min_confidence: number;
}

export const DEFAULT_SETTINGS: ExtractionSettings = {
  enabled: false,
  channels: ["whatsapp"],
  include_groups: true,
  allowed_group_ids: [],
  entity_types: [...ENTITY_KINDS],
  min_confidence: 0.3,
};

export function normalizeSettings(
  row: Partial<ExtractionSettings> | null | undefined,
): ExtractionSettings {
  if (!row) return { ...DEFAULT_SETTINGS };
  const kinds = (row.entity_types ?? DEFAULT_SETTINGS.entity_types).filter(
    (k): k is EntityKind => (ENTITY_KINDS as readonly string[]).includes(k),
  );
  const mc = Number(row.min_confidence);
  return {
    enabled: row.enabled === true,
    channels: Array.isArray(row.channels)
      ? row.channels
      : DEFAULT_SETTINGS.channels,
    include_groups: row.include_groups !== false,
    allowed_group_ids: Array.isArray(row.allowed_group_ids)
      ? row.allowed_group_ids
      : [],
    entity_types: kinds,
    min_confidence: Number.isFinite(mc)
      ? Math.min(1, Math.max(0, mc))
      : DEFAULT_SETTINGS.min_confidence,
  };
}

export interface ConversationInfo {
  id: string;
  workspace_id: string;
  channel: string;
  external_thread_id: string | null;
  channel_metadata: Record<string, unknown> | null;
  contact_id?: string | null;
  company_id?: string | null;
}

export const groupKey = (id: string | null | undefined) =>
  String(id ?? "")
    .replace(/@g\.us$/i, "")
    .replace(/-group$/i, "");

export function isGroupConversation(c: ConversationInfo): boolean {
  const m = c.channel_metadata ?? {};
  return m["is_group"] === true || m["is_group"] === "true";
}

/** Decide se a conversa pode ser analisada. Devolve null (pode) ou o motivo, em português. */
export function checkAllowed(
  s: ExtractionSettings,
  c: ConversationInfo,
): { code: string; message: string } | null {
  if (!s.enabled)
    return {
      code: "disabled",
      message:
        "A extração para o CRM está desligada neste workspace. Um gestor pode ligá-la nas definições.",
    };
  if (!s.channels.includes(c.channel))
    return {
      code: "channel_not_allowed",
      message: "Este canal não está autorizado para extração neste workspace.",
    };
  if (s.entity_types.length === 0)
    return {
      code: "no_types",
      message: "Nenhum tipo de informação está escolhido nas definições.",
    };
  if (isGroupConversation(c)) {
    if (!s.include_groups)
      return {
        code: "groups_not_allowed",
        message: "A análise de grupos está desligada neste workspace.",
      };
    if (s.allowed_group_ids.length > 0) {
      const key = groupKey(
        (c.channel_metadata?.["group_id"] as string | undefined) ??
          c.external_thread_id,
      );
      if (!s.allowed_group_ids.map(groupKey).includes(key))
        return {
          code: "group_not_allowed",
          message: "Este grupo não está na lista de grupos autorizados.",
        };
    }
  }
  return null;
}

// ── Contexto enviado ao modelo ───────────────────────────────────────────────

export interface MessageRow {
  id: string;
  sent_at: string;
  direction: string; // inbound | outbound
  content: string | null;
  metadata: Record<string, unknown> | null;
}

export interface SenderInfo {
  /** Rótulo dado ao modelo: primeiro nome ou «Participante N», nunca telefone. */
  label: string;
  /** Nome completo conhecido (só servidor). */
  name: string | null;
  /** Telefone do remetente (só servidor, nunca vai ao modelo). */
  phone: string | null;
}

const lisbonDate = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Europe/Lisbon",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
};

/**
 * Escolhe a janela: a mensagem em foco e até 12 anteriores com texto, das 72 horas antes dela.
 * `rows` vem por ordem cronológica e já filtrado pela conversa do workspace.
 */
export function selectWindow(
  rows: MessageRow[],
  focusId: string,
  hours = 72,
): MessageRow[] {
  const i = rows.findIndex((r) => r.id === focusId);
  const focus = rows[i];
  if (!focus) return [];
  const focusAt = new Date(focus.sent_at).getTime();
  const earlier = rows
    .slice(0, i)
    .filter(
      (r) =>
        (r.content ?? "").trim() &&
        focusAt - new Date(r.sent_at).getTime() <= hours * 3600_000,
    )
    .slice(-(MAX_CONTEXT_MESSAGES - 1));
  return [...earlier, focus];
}

export function describeSenders(
  window: MessageRow[],
  isGroup: boolean,
  dmName: string | null,
  dmPhone: string | null,
): SenderInfo[] {
  const byParticipant = new Map<string, number>();
  return window.map((m) => {
    if (m.direction !== "inbound")
      return { label: "Equipa", name: null, phone: null };
    if (!isGroup) {
      const first = (dmName ?? "").trim().split(/\s+/)[0];
      return { label: first || "Cliente", name: dmName, phone: dmPhone };
    }
    const meta = m.metadata ?? {};
    const name =
      typeof meta["participant_name"] === "string" &&
      meta["participant_name"].trim()
        ? meta["participant_name"].trim()
        : null;
    const phone =
      typeof meta["participant_phone"] === "string" &&
      meta["participant_phone"].trim()
        ? meta["participant_phone"].trim()
        : null;
    const key = String(meta["participant_id_raw"] ?? phone ?? name ?? m.id);
    if (!byParticipant.has(key)) byParticipant.set(key, byParticipant.size + 1);
    // Um nome de perfil que é só um número de telefone não serve de rótulo.
    const first = name && !/\d{5,}/.test(name) ? name.split(/\s+/)[0] : null;
    return {
      label: first
        ? `${first} (participante ${byParticipant.get(key)})`
        : `Participante ${byParticipant.get(key)}`,
      name: first ? name : null,
      phone,
    };
  });
}

export function buildExtractInput(opts: {
  businessName: string;
  conversation: ConversationInfo;
  window: MessageRow[];
  senders: SenderInfo[];
  kinds: EntityKind[];
  focusId: string;
}): ExtractInput {
  const isGroup = isGroupConversation(opts.conversation);
  const gname = opts.conversation.channel_metadata?.["group_name"];
  return {
    businessName: opts.businessName.slice(0, 120) || "a nossa empresa",
    isGroup,
    groupName:
      isGroup && typeof gname === "string" ? gname.slice(0, 120) : undefined,
    kinds: opts.kinds,
    messages: opts.window.map((m, index) => ({
      index,
      sender: opts.senders[index]?.label ?? "Participante",
      date: lisbonDate(m.sent_at),
      text: (m.content ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, MAX_MESSAGE_CHARS),
      focus: m.id === opts.focusId,
    })),
  };
}

// ── Duplicados ───────────────────────────────────────────────────────────────

const LEGAL_SUFFIX =
  /\b(lda|limitada|unipessoal|sa|s a|ltd|sociedade|lda\.)\b/g;

/** Nome comparável: minúsculas, sem acentos, sem pontuação nem sufixos jurídicos. */
export function normalizeName(s: string | null | undefined): string {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(LEGAL_SUFFIX, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface ExistingRecord {
  kind: "company" | "contact";
  id: string;
  name: string;
  /** Valores atuais dos campos que a extração pode propor (para só propor os vazios). */
  values: Record<string, unknown>;
  phones?: string[];
}

export interface Match {
  id: string;
  name: string;
  matchedBy: "name" | "phone";
}

/**
 * Procura um registo existente. Telefone (variantes) ganha ao nome. Nome: igual depois de normalizado,
 * ou um contém o outro como palavras inteiras com pelo menos 6 letras («Beautyli Headspa» e
 * «Beautyli Headspa Lisboa»). Sem correspondência segura devolve null; nunca escolhe ao acaso.
 */
export function findMatch(
  kind: "company" | "contact",
  name: string,
  phoneVariants: string[],
  existing: ExistingRecord[],
): Match | null {
  const pool = existing.filter((e) => e.kind === kind);
  if (phoneVariants.length) {
    const set = new Set(phoneVariants);
    const byPhone = pool.filter((e) =>
      (e.phones ?? []).some((p) =>
        phoneOptOutVariants(p).some((v) => set.has(v)),
      ),
    );
    const [only] = byPhone;
    if (only && byPhone.length === 1)
      return { id: only.id, name: only.name, matchedBy: "phone" };
  }
  const n = normalizeName(name);
  if (!n) return null;
  const exact = pool.find((e) => normalizeName(e.name) === n);
  if (exact) return { id: exact.id, name: exact.name, matchedBy: "name" };
  const contains = pool.filter((e) => {
    const m = normalizeName(e.name);
    const [shorter, longer] = m.length <= n.length ? [m, n] : [n, m];
    return (
      shorter.replace(/ /g, "").length >= 6 &&
      ` ${longer} `.includes(` ${shorter} `)
    );
  });
  const [only] = contains;
  return only && contains.length === 1
    ? { id: only.id, name: only.name, matchedBy: "name" }
    : null;
}

/** Termo de pesquisa para pré-carregar candidatos na base (ilike): a palavra mais longa do nome. */
export function searchTerm(name: string): string | null {
  const words = normalizeName(name)
    .split(" ")
    .filter((w) => w.length >= 3);
  return words.sort((a, b) => b.length - a.length)[0] ?? null;
}

// ── Sugestões ────────────────────────────────────────────────────────────────

export const MENTION_ONLY_MAX_CONFIDENCE = 0.4;
export const LOW_CONFIDENCE = 0.6;
const EXCERPT_CHARS = 240;

export type ProposedFields = Record<
  string,
  { value: string | number; basis: Basis | "metadata" }
>;

export interface SuggestionRow {
  id: string;
  workspace_id: string;
  conversation_id: string;
  source_message_ids: string[];
  source: {
    channel: string;
    is_group: boolean;
    group_id: string | null;
    group_name: string | null;
    message_id: string;
    sent_at: string;
    sender_label: string;
    excerpt: string;
  };
  kind: EntityKind;
  action: "create" | "update" | "link";
  target_id: string | null;
  target_name: string | null;
  matched_by: "name" | "phone" | null;
  proposed: ProposedFields;
  link_refs: { company?: string; contact?: string; opportunity?: string };
  confidence: number;
  low_confidence: boolean;
  mention_only: boolean;
  reason: string;
  status: "pending";
  model: string;
  prompt_version: string;
  created_by: string;
  dedupe_key: string;
}

export interface Discarded {
  ref: string;
  kind: string;
  reason:
    | "type_not_enabled"
    | "below_min_confidence"
    | "already_pending"
    | "invalid_link";
}

export interface BuildContext {
  workspaceId: string;
  conversation: ConversationInfo;
  window: MessageRow[];
  senders: SenderInfo[];
  settings: ExtractionSettings;
  existing: ExistingRecord[];
  /** dedupe_key das sugestões ainda pendentes nesta conversa. */
  pendingKeys: Set<string>;
  model: string;
  promptVersion: string;
  userId: string;
  newId: () => string;
}

function candidateName(c: ModelCandidate): string {
  const f = c.fields["name"] ?? c.fields["title"];
  return f ? String(f.value) : "";
}

export function dedupeKey(kind: EntityKind, name: string): string {
  return `${kind}:${normalizeName(name)}`.slice(0, 200);
}

/**
 * Transforma a resposta validada do modelo em linhas de sugestão. Aplica as regras do workspace,
 * limita a confiança de menções isoladas, procura duplicados e guarda a origem. Não escreve nada.
 */
export function buildSuggestions(
  output: ModelOutput,
  ctx: BuildContext,
): { rows: SuggestionRow[]; discarded: Discarded[] } {
  const isGroup = isGroupConversation(ctx.conversation);
  const meta = ctx.conversation.channel_metadata ?? {};
  const rows: SuggestionRow[] = [];
  const discarded: Discarded[] = [];
  const refToId = new Map<string, string>();
  const kept: Array<{ c: ModelCandidate; row: SuggestionRow }> = [];

  for (const c of output.candidates) {
    if (!ctx.settings.entity_types.includes(c.kind)) {
      discarded.push({ ref: c.ref, kind: c.kind, reason: "type_not_enabled" });
      continue;
    }
    const confidence = c.mention_only
      ? Math.min(c.confidence, MENTION_ONLY_MAX_CONFIDENCE)
      : c.confidence;
    if (confidence < ctx.settings.min_confidence) {
      discarded.push({
        ref: c.ref,
        kind: c.kind,
        reason: "below_min_confidence",
      });
      continue;
    }
    const name = candidateName(c);
    const key = dedupeKey(c.kind, name);
    if (ctx.pendingKeys.has(key) || rows.some((r) => r.dedupe_key === key)) {
      discarded.push({ ref: c.ref, kind: c.kind, reason: "already_pending" });
      continue;
    }

    const evidenceRows = c.evidence.flatMap((i) => ctx.window[i] ?? []);
    const anchorIdx = c.evidence[c.evidence.length - 1] ?? -1;
    const anchor = ctx.window[anchorIdx];
    const sender = ctx.senders[anchorIdx];

    const proposed: ProposedFields = {};
    for (const [f, v] of Object.entries(c.fields))
      proposed[f] = { value: v.value, basis: v.basis };

    // Contacto que é o remetente: nome completo e telefone vêm dos metadados, não do modelo.
    let phoneVariants: string[] = [];
    if (c.kind === "contact" && c.is_sender && sender?.phone) {
      phoneVariants = phoneOptOutVariants(sender.phone);
      proposed["phone"] = {
        value: sender.phone.replace(/[^\d+]/g, ""),
        basis: "metadata",
      };
    }

    let action: SuggestionRow["action"] = "create";
    let match: Match | null = null;
    if (c.kind === "company" || c.kind === "contact") {
      match = findMatch(c.kind, name, phoneVariants, ctx.existing);
      if (match) {
        const current =
          ctx.existing.find((e) => e.id === match!.id)?.values ?? {};
        for (const f of Object.keys(proposed)) {
          const cur = current[f === "need" ? "notes" : f];
          // Nunca sobrescreve: um campo já preenchido sai da proposta (o nome identifica, não muda).
          if (
            f === "name" ||
            (cur !== null && cur !== undefined && String(cur).trim() !== "")
          )
            delete proposed[f];
        }
        action = Object.keys(proposed).length ? "update" : "link";
      }
    }

    const id = ctx.newId();
    refToId.set(c.ref, id);
    const excerpt = redactText(
      (anchor?.content ?? "").replace(/\s+/g, " ").trim(),
    ).text.slice(0, EXCERPT_CHARS);
    const row: SuggestionRow = {
      id,
      workspace_id: ctx.workspaceId,
      conversation_id: ctx.conversation.id,
      source_message_ids: evidenceRows.map((m) => m.id),
      source: {
        channel: ctx.conversation.channel,
        is_group: isGroup,
        group_id: isGroup
          ? String(
              meta["group_id"] ?? ctx.conversation.external_thread_id ?? "",
            ) || null
          : null,
        group_name:
          isGroup && typeof meta["group_name"] === "string"
            ? meta["group_name"]
            : null,
        message_id: anchor?.id ?? "",
        sent_at: anchor?.sent_at ?? "",
        sender_label: sender?.label ?? "",
        excerpt,
      },
      kind: c.kind,
      action,
      target_id: match?.id ?? null,
      target_name: match?.name ?? (action === "create" ? name : null),
      matched_by: match?.matchedBy ?? null,
      proposed:
        action === "link"
          ? { name: { value: match!.name, basis: "stated" } }
          : proposed,
      link_refs: {},
      confidence: Math.round(confidence * 100) / 100,
      low_confidence: confidence < LOW_CONFIDENCE,
      mention_only: c.mention_only,
      reason: c.reason,
      status: "pending",
      model: ctx.model,
      prompt_version: ctx.promptVersion,
      created_by: ctx.userId,
      dedupe_key: key,
    };
    rows.push(row);
    kept.push({ c, row });
  }

  // Ligações entre sugestões desta análise (refs do modelo → ids das linhas).
  for (const { c, row } of kept) {
    const l = c.links;
    const idOf = (ref: string | undefined) =>
      ref && ref !== c.ref ? refToId.get(ref) : undefined;
    const company = idOf(l.company_ref);
    const contact = idOf(l.contact_ref);
    const opportunity = idOf(l.opportunity_ref);
    if (company) row.link_refs.company = company;
    if (contact) row.link_refs.contact = contact;
    if (opportunity) row.link_refs.opportunity = opportunity;
  }
  return { rows, discarded };
}

// ── Aceitar: plano de escrita ────────────────────────────────────────────────

export interface StoredSuggestion {
  id: string;
  workspace_id: string;
  conversation_id: string;
  kind: EntityKind;
  action: "create" | "update" | "link";
  target_id: string | null;
  proposed: ProposedFields;
  link_refs: { company?: string; contact?: string; opportunity?: string };
  source: SuggestionRow["source"];
  status: string;
}

export interface ApplyContext {
  userId: string;
  now: Date;
  /** Edições da pessoa: campo → novo valor (string vazia = tirar o campo). */
  edits?: Record<string, string | number | null> | undefined;
  /** Valores atuais do registo alvo (relidos com o JWT da pessoa, no momento de aceitar). */
  currentTarget?: Record<string, unknown> | null;
  /** Registos já resolvidos das sugestões ligadas (aceites antes ou correspondências existentes). */
  linked: {
    company?: string | null;
    contact?: string | null;
    opportunity?: string | null;
  };
  /** Primeira etapa do pipeline por omissão (oportunidades). */
  defaultStageId?: string | null;
}

export type ApplyPlan =
  | {
      ok: true;
      table: "companies" | "contacts" | "opportunities" | "tasks";
      op: "insert";
      values: Record<string, unknown>;
      edited: boolean;
    }
  | {
      ok: true;
      table: "companies" | "contacts";
      op: "update";
      id: string;
      values: Record<string, unknown>;
      skipped: string[];
      edited: boolean;
    }
  | {
      ok: true;
      table: "companies" | "contacts";
      op: "none";
      id: string;
      edited: boolean;
    }
  | { ok: false; code: string; message: string };

const EDITABLE: Record<EntityKind, string[]> = {
  company: ["name", "industry", "city", "website", "need"],
  contact: ["name", "job_title", "city", "phone"],
  opportunity: ["title", "need", "value"],
  task: ["title", "description", "due_in_days"],
};

function finalValues(
  s: StoredSuggestion,
  edits: ApplyContext["edits"],
): { values: Record<string, string | number>; edited: boolean } {
  const values: Record<string, string | number> = {};
  for (const [f, v] of Object.entries(s.proposed ?? {})) values[f] = v.value;
  let edited = false;
  for (const [f, v] of Object.entries(edits ?? {})) {
    if (!EDITABLE[s.kind].includes(f)) continue;
    edited = true;
    if (v === null || (typeof v === "string" && v.trim() === ""))
      delete values[f];
    else values[f] = typeof v === "string" ? v.trim().slice(0, 500) : v;
  }
  return { values, edited };
}

export function provenanceNote(s: StoredSuggestion): string {
  const where = s.source.is_group
    ? `grupo «${s.source.group_name ?? "WhatsApp"}»`
    : "conversa de WhatsApp";
  const when = s.source.sent_at ? lisbonDate(s.source.sent_at) : "";
  return `Origem: ${where}, mensagem de ${s.source.sender_label || "participante"}${when ? ` em ${when}` : ""} (sugestão FastCRM ${s.id.slice(0, 8)}).`;
}

function num(v: unknown): number | null {
  const n =
    typeof v === "number" ? v : Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Descreve a escrita no CRM para uma sugestão aceite. Não toca na base. */
export function planApply(s: StoredSuggestion, ctx: ApplyContext): ApplyPlan {
  if (s.status !== "pending")
    return {
      ok: false,
      code: "already_decided",
      message: "Esta sugestão já foi decidida.",
    };
  const { values, edited } = finalValues(s, ctx.edits);
  const note = provenanceNote(s);
  const ws = s.workspace_id;

  if (s.kind === "company" || s.kind === "contact") {
    const table = s.kind === "company" ? "companies" : "contacts";
    if (s.action === "link")
      return { ok: true, table, op: "none", id: s.target_id!, edited };
    if (s.action === "update") {
      if (!s.target_id)
        return {
          ok: false,
          code: "missing_target",
          message: "Registo existente em falta.",
        };
      const cur = ctx.currentTarget ?? {};
      const out: Record<string, unknown> = {};
      const skipped: string[] = [];
      for (const [f, v] of Object.entries(values)) {
        if (f === "name") continue;
        const col = f === "need" ? "notes" : f;
        const existing = cur[col];
        if (
          existing !== null &&
          existing !== undefined &&
          String(existing).trim() !== ""
        ) {
          skipped.push(f);
          continue;
        }
        out[col] = col === "notes" ? `${v}\n${note}` : v;
      }
      return {
        ok: true,
        table,
        op: "update",
        id: s.target_id,
        values: out,
        skipped,
        edited,
      };
    }
    const name = String(values["name"] ?? "").trim();
    if (!name)
      return {
        ok: false,
        code: "name_required",
        message: "Indique o nome antes de aceitar.",
      };
    if (s.kind === "company") {
      return {
        ok: true,
        table: "companies",
        op: "insert",
        edited,
        values: {
          workspace_id: ws,
          created_by: ctx.userId,
          name,
          industry: values["industry"] ?? null,
          city: values["city"] ?? null,
          website: values["website"] ?? null,
          source: "whatsapp",
          notes: values["need"] ? `${values["need"]}\n${note}` : note,
        },
      };
    }
    const [first, ...rest] = name.split(/\s+/);
    return {
      ok: true,
      table: "contacts",
      op: "insert",
      edited,
      values: {
        workspace_id: ws,
        created_by: ctx.userId,
        name,
        first_name: first,
        last_name: rest.join(" ") || null,
        job_title: values["job_title"] ?? null,
        city: values["city"] ?? null,
        phone: values["phone"] ?? null,
        company_id: ctx.linked.company ?? null,
        source: "whatsapp",
        notes: note,
      },
    };
  }

  if (s.kind === "opportunity") {
    const title = String(values["title"] ?? "").trim();
    if (!title)
      return {
        ok: false,
        code: "title_required",
        message: "Indique o título antes de aceitar.",
      };
    if (!ctx.defaultStageId)
      return {
        ok: false,
        code: "no_pipeline",
        message:
          "O workspace não tem um pipeline com etapas. Crie um antes de aceitar oportunidades.",
      };
    return {
      ok: true,
      table: "opportunities",
      op: "insert",
      edited,
      values: {
        workspace_id: ws,
        owner_id: ctx.userId,
        title,
        stage_id: ctx.defaultStageId,
        status: "open",
        value: num(values["value"]) ?? 0,
        company_id: ctx.linked.company ?? null,
        contact_id: ctx.linked.contact ?? null,
        source: "whatsapp",
        source_conversation_id: s.conversation_id,
        notes: values["need"] ? `${values["need"]}\n${note}` : note,
      },
    };
  }

  // Tarefa: precisa de um registo a que pertencer (oportunidade > contacto > empresa).
  const title = String(values["title"] ?? "").trim();
  if (!title)
    return {
      ok: false,
      code: "title_required",
      message: "Indique o título antes de aceitar.",
    };
  const related = ctx.linked.opportunity
    ? { related_type: "opportunity", related_id: ctx.linked.opportunity }
    : ctx.linked.contact
      ? { related_type: "contact", related_id: ctx.linked.contact }
      : ctx.linked.company
        ? { related_type: "company", related_id: ctx.linked.company }
        : null;
  if (!related)
    return {
      ok: false,
      code: "related_required",
      message:
        "Aceite primeiro a empresa, o contacto ou a oportunidade a que esta tarefa pertence.",
    };
  const days = Math.min(
    60,
    Math.max(1, Math.round(num(values["due_in_days"]) ?? 2)),
  );
  return {
    ok: true,
    table: "tasks",
    op: "insert",
    edited,
    values: {
      workspace_id: ws,
      created_by: ctx.userId,
      assigned_to: ctx.userId,
      title,
      description: values["description"]
        ? `${values["description"]}\n${note}`
        : note,
      priority: "medium",
      status: "pending",
      ...related,
      due_at: new Date(ctx.now.getTime() + days * 86_400_000).toISOString(),
    },
  };
}
