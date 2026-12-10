// Rascunho do Auto-Pilot (WhatsApp, Telegram e seguimento automático) pela porta única de LLMs.
//
// O Auto-Pilot deixou de enviar respostas geradas por IA. Esta função gera o texto pela porta
// (PII ocultada, quota atómica, prompt versionado, validação, recusa sem repetição, custo
// registado) e grava-o em ai_reply_drafts com estado «pending». Uma pessoa vê o rascunho na
// conversa, põe-no no compositor, edita e envia ela própria; ou descarta-o.
//
// Nada aqui envia mensagens. Sem dependências de Deno: testável no vitest.

import {
  AIQuotaDeniedError,
  LLMProviderError,
  LLMRefusalError,
  LLMValidationError,
  runLLMTask,
  type LLMDeps,
  type LLMTaskSpec,
} from "../_shared/llm-gateway.ts";
import {
  INBOX_REPLY_PROMPTS,
  buildInboxUserMessage,
  validateInboxReply,
  type InboxReplyInput,
  type SuggestReplyResult,
} from "./prompt.ts";
import { buildInboxInput, type InboxContext } from "./suggestion.ts";

export type DraftKind = "reply" | "followup";
export type DraftChannel = "whatsapp" | "telegram";
export type DraftSource = "autopilot" | "followup" | "flow" | "fixed";

export const AUTOPILOT_DRAFT_VERSION = "2026-12-10.1";

const DRAFT_TASK: Record<DraftKind, string> = {
  reply:
    "Tarefa: prepara um RASCUNHO de resposta à última mensagem do cliente. Uma pessoa da equipa vai rever e enviar. Propõe 1 a 3 respostas diferentes; a primeira é a recomendada. Usa a ferramenta suggest_replies.",
  followup:
    "Tarefa: o cliente não respondeu à última mensagem da equipa. Prepara um RASCUNHO de mensagem de seguimento, curta, sem pressão nem urgência falsa, que retome a conversa com um próximo passo simples. Uma pessoa da equipa vai rever e enviar. Propõe 1 a 3 versões; a primeira é a recomendada. Usa a ferramenta suggest_replies.",
};

function draftSpec(kind: DraftKind): LLMTaskSpec<InboxReplyInput> {
  const base = INBOX_REPLY_PROMPTS.suggest_reply;
  return {
    ...base,
    // Id próprio: separa o Auto-Pilot da sugestão pedida por uma pessoa em ai_usage_logs, na
    // quota (edge_function) e no modelo por variável (LLM_MODEL_AUTOPILOT_DRAFT).
    id: "autopilot-draft",
    version: `${kind}@${AUTOPILOT_DRAFT_VERSION}`,
    buildUserMessage: (i) => buildInboxUserMessage(i, DRAFT_TASK[kind]),
  };
}

export const AUTOPILOT_DRAFT_PROMPTS: Record<DraftKind, LLMTaskSpec<InboxReplyInput>> = {
  reply: draftSpec("reply"),
  followup: draftSpec("followup"),
};

export interface DraftRequest {
  kind?: DraftKind;
  channel: DraftChannel;
  source: Exclude<DraftSource, "flow">;
  conversationId?: string | null;
  groupId?: string | null;
  leadId?: string | null;
  followupQueueId?: string | null;
  messages: Array<{ direction?: string; content?: string }>;
  leadData?: { id?: string; name?: string; status?: string; source?: string; tags?: string[] } | null;
}

export interface DraftRow {
  workspace_id: string;
  channel: DraftChannel;
  source: DraftSource;
  conversation_id: string | null;
  group_id: string | null;
  lead_id: string | null;
  followup_queue_id: string | null;
  body: string;
  alternatives: string[];
  model: string | null;
  prompt_version: string | null;
}

/** Cliente mínimo para gravar o rascunho (service role). */
export interface DraftDb {
  from(table: string): {
    insert(row: Record<string, unknown>): {
      select(cols: string): { single(): PromiseLike<{ data: { id: string } | null; error: { message: string } | null }> };
    };
  };
}

export type DraftOutcome =
  | { status: "drafted"; draftId: string; body: string; model: string | null; promptVersion: string | null }
  | { status: "skipped" | "refused" | "invalid_output" | "quota" | "failed"; error: string; reason?: string };

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

/** Valida o pedido servidor-a-servidor. Devolve a mensagem de erro ou null. */
export function checkDraftRequest(r: Partial<DraftRequest> | null | undefined): string | null {
  if (!r) return "pedido vazio";
  if (r.channel !== "whatsapp" && r.channel !== "telegram") return "canal inválido";
  if (r.source !== "autopilot" && r.source !== "followup") return "origem inválida";
  if (r.kind && r.kind !== "reply" && r.kind !== "followup") return "tipo inválido";
  if (!isUuid(r.conversationId) && !isUuid(r.groupId)) return "conversa ou grupo em falta";
  if (!(r.messages ?? []).some((m) => typeof m?.content === "string" && m.content.trim())) return "sem mensagens";
  return null;
}

export async function saveDraft(db: DraftDb, row: DraftRow): Promise<string> {
  // O gatilho da 0245 marca como «superseded» o rascunho pendente anterior da mesma conversa.
  const { data, error } = await db.from("ai_reply_drafts").insert(row as unknown as Record<string, unknown>).select("id").single();
  if (error || !data) throw new Error(`ai_reply_drafts: ${error?.message ?? "sem id"}`);
  return data.id;
}

function baseRow(workspaceId: string, r: DraftRequest, source: DraftSource): Omit<DraftRow, "body" | "alternatives" | "model" | "prompt_version"> {
  return {
    workspace_id: workspaceId,
    channel: r.channel,
    source,
    conversation_id: isUuid(r.conversationId) ? r.conversationId : null,
    group_id: isUuid(r.groupId) ? r.groupId : null,
    lead_id: isUuid(r.leadId) ? r.leadId : null,
    followup_queue_id: isUuid(r.followupQueueId) ? r.followupQueueId : null,
  };
}

/** Respostas de um fluxo conversacional (texto fixo, sem IA) também ficam em rascunho. */
export async function saveFlowDraft(db: DraftDb, workspaceId: string, r: DraftRequest, responses: string[], flowName?: string): Promise<DraftOutcome> {
  const texts = responses.map((t) => (typeof t === "string" ? t.trim() : "")).filter(Boolean);
  if (!texts.length) return { status: "skipped", error: "flow_empty" };
  const id = await saveDraft(db, {
    ...baseRow(workspaceId, r, "flow"),
    body: texts.join("\n\n").slice(0, 4000),
    alternatives: [],
    model: null,
    prompt_version: flowName ? `flow:${flowName.slice(0, 80)}` : "flow",
  });
  return { status: "drafted", draftId: id, body: texts.join("\n\n"), model: null, promptVersion: null };
}

export async function createReplyDraft(
  r: DraftRequest,
  ctx: InboxContext,
  run: { workspaceId: string },
  deps: LLMDeps & { db: LLMDeps["db"] & DraftDb },
): Promise<DraftOutcome> {
  const invalid = checkDraftRequest(r);
  if (invalid) return { status: "skipped", error: "invalid_input", reason: invalid };
  const kind: DraftKind = r.kind ?? (r.source === "followup" ? "followup" : "reply");
  const input = buildInboxInput(
    { action: "suggest_reply", messages: r.messages, leadData: r.leadData ?? undefined, channel: r.channel },
    ctx,
  );
  const entity = r.conversationId ? { entityType: "conversation", entityId: r.conversationId } : { entityType: "group", entityId: r.groupId ?? undefined };

  let out: { output: SuggestReplyResult; model: string; promptVersion: string };
  try {
    out = await runLLMTask(
      AUTOPILOT_DRAFT_PROMPTS[kind],
      input,
      (raw) => validateInboxReply("suggest_reply", raw) as SuggestReplyResult | null,
      { workspaceId: run.workspaceId, userId: null, ...entity },
      deps,
    );
  } catch (e) {
    if (e instanceof AIQuotaDeniedError) return { status: "quota", error: "quota", reason: e.denied.reason };
    if (e instanceof LLMRefusalError) return { status: "refused", error: "ai_refused" };
    if (e instanceof LLMValidationError) return { status: "invalid_output", error: "invalid_ai_output" };
    const status = e instanceof LLMProviderError ? e.status : null;
    return { status: "failed", error: status ? `http_${status}` : "ai_failed" };
  }

  const [first, ...rest] = out.output.suggestions;
  const id = await saveDraft(deps.db, {
    ...baseRow(run.workspaceId, r, r.source),
    body: first.text,
    alternatives: rest.map((s) => s.text),
    model: out.model,
    prompt_version: out.promptVersion,
  });
  return { status: "drafted", draftId: id, body: first.text, model: out.model, promptVersion: out.promptVersion };
}
