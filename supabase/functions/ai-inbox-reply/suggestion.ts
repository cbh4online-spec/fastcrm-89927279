// Sugestão de resposta pedida por uma pessoa na Caixa de entrada, pela porta única de LLMs.
//
// O resultado volta só ao browser, que o põe no compositor: a pessoa edita e envia. Esta
// função não envia mensagens, não grava a resposta em nenhuma conversa e não chama o motor de
// fluxos. Sem dependências de Deno: testável no vitest com fetch e cliente falsos.

import {
  AIQuotaDeniedError,
  LLMProviderError,
  LLMRefusalError,
  LLMValidationError,
  runLLMTask,
  type LLMDeps,
} from "../_shared/llm-gateway.ts";
import {
  INBOX_REPLY_PROMPTS,
  MAX_MESSAGE_CHARS,
  MAX_MESSAGES,
  validateInboxReply,
  type InboxReplyAction,
  type InboxReplyInput,
  type ModifyAction,
} from "./prompt.ts";

export interface HumanReplyRequest {
  action?: string;
  messages?: Array<{ role?: string; content?: string; direction?: string }>;
  leadData?: { id?: string; name?: string; status?: string; source?: string; tags?: string[] };
  opportunityData?: { title?: string; value?: number; stage?: string; status?: string };
  channel?: string;
  template?: { name?: string; content?: string; tone?: string; goal?: string };
  currentReply?: string;
  modifyAction?: string;
}

export interface InboxContext {
  businessName: string;
  knowledge: Array<{ id: string; title: string; question?: string | null; content: string }>;
  persona: { name: string; tone_of_voice?: string | null; technical_depth?: string | null; language_style?: string | null; system_prompt?: string | null; limitations?: string[] | null } | null;
  memories: string[];
  bookingLinks?: Array<{ title: string; url: string; durationMinutes?: number | null }>;
}

/** Endereço público de uma página de agendamento: o mesmo de «Copiar link» (src/lib/scheduling/bookingUrl.ts). */
export function bookingLinkUrl(baseUrl: string, workspaceSlug: string, pageSlug: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/${workspaceSlug}/book/${pageSlug}`;
}

export interface HttpReply { status: number; body: Record<string, unknown> }

const ACTIONS: InboxReplyAction[] = ["suggest_reply", "modify_reply", "use_template"];
const MODIFY: ModifyAction[] = ["shorten", "direct", "rewrite", "formal", "friendly", "commercial"];

const cut = (s: unknown, n: number) => (typeof s === "string" ? s.trim().slice(0, n) : "");

/** Valida o pedido do browser. Devolve uma mensagem de erro em português ou null. */
export function checkHumanRequest(b: HumanReplyRequest): string | null {
  if (!b.action || !ACTIONS.includes(b.action as InboxReplyAction)) return "Ação inválida";
  if (b.action === "suggest_reply" && !(b.messages ?? []).some((m) => cut(m?.content, 1))) return "Sem mensagens para responder";
  if (b.action === "modify_reply") {
    if (!cut(b.currentReply, 1)) return "Escreva primeiro uma resposta para alterar";
    if (b.modifyAction && !MODIFY.includes(b.modifyAction as ModifyAction)) return "Alteração inválida";
  }
  if (b.action === "use_template" && !cut(b.template?.content, 1)) return "Modelo sem conteúdo";
  return null;
}

/**
 * Monta a entrada do modelo com o mínimo necessário: últimas mensagens (cortadas), primeiro
 * nome do contacto (nunca email nem telefone), dados comerciais e o contexto do workspace.
 * A porta tira ainda emails, telefones, NIF e IBAN de todos os textos.
 */
export function buildInboxInput(b: HumanReplyRequest, ctx: InboxContext): InboxReplyInput {
  const action = b.action as InboxReplyAction;
  const conversation = (b.messages ?? [])
    .map((m) => ({ from: (m?.direction === "inbound" ? "cliente" : "equipa") as "cliente" | "equipa", text: cut(m?.content, MAX_MESSAGE_CHARS) }))
    .filter((m) => m.text)
    .slice(-MAX_MESSAGES);
  const l = b.leadData;
  const firstName = cut(l?.name, 60).split(/\s+/)[0] || undefined;
  const contact = l ? { firstName, status: cut(l.status, 40) || undefined, source: cut(l.source, 60) || undefined, tags: (l.tags ?? []).map((t) => cut(t, 40)).filter(Boolean).slice(0, 10) } : null;
  const o = b.opportunityData;
  const opportunity = o ? { title: cut(o.title, 120) || undefined, value: typeof o.value === "number" && Number.isFinite(o.value) ? o.value : undefined, stage: cut(o.stage, 60) || undefined, status: cut(o.status, 40) || undefined } : null;
  const p = ctx.persona;
  return {
    action,
    channel: cut(b.channel, 20) || "webchat",
    businessName: cut(ctx.businessName, 120) || "a nossa empresa",
    conversation,
    contact,
    opportunity,
    knowledge: ctx.knowledge.slice(0, 5).map((k) => ({ title: cut(k.title, 200), question: cut(k.question, 500) || undefined, answer: cut(k.content, 2000) })),
    persona: p ? {
      name: cut(p.name, 80),
      tone: cut(p.tone_of_voice, 60) || undefined,
      technicalDepth: cut(p.technical_depth, 40) || undefined,
      languageStyle: cut(p.language_style, 60) || undefined,
      instructions: cut(p.system_prompt, 2000) || undefined,
      limitations: (p.limitations ?? []).map((x) => cut(x, 200)).filter(Boolean).slice(0, 10),
    } : null,
    memories: ctx.memories.map((m) => cut(m, 500)).filter(Boolean).slice(0, 5),
    bookingLinks: (ctx.bookingLinks ?? [])
      .map((l) => ({ title: cut(l.title, 120), url: cut(l.url, 300), durationMinutes: typeof l.durationMinutes === "number" && l.durationMinutes > 0 ? l.durationMinutes : undefined }))
      .filter((l) => l.title && /^https:\/\//.test(l.url))
      .slice(0, 3),
    ...(action === "modify_reply" ? { currentReply: cut(b.currentReply, 4000), modifyAction: (b.modifyAction as ModifyAction) ?? "rewrite" } : {}),
    ...(action === "use_template" && b.template ? { template: { name: cut(b.template.name, 120) || undefined, content: cut(b.template.content, 4000), tone: cut(b.template.tone, 40) || undefined, goal: cut(b.template.goal, 80) || undefined } } : {}),
  };
}

/**
 * Traduz o resultado da porta para a resposta HTTP. Mantém o formato que o browser já lê
 * (`result`, `knowledgeUsed`, `error`), acrescenta `message` em português e `reviewRequired`.
 */
export function mapGatewayError(e: unknown): HttpReply {
  if (e instanceof AIQuotaDeniedError) {
    const reason = e.denied.reason;
    if (reason === "token_budget") return { status: 200, body: { error: "budget", message: "Orçamento mensal de IA do workspace atingido. Pode continuar a responder manualmente." } };
    if (reason === "error") return { status: 200, body: { error: "ai_failed", message: "Não foi possível verificar a quota de IA. Tente novamente." } };
    // no_plan, plan_free, tier_not_in_plan, quota_exhausted: o browser já trata este código.
    return { status: 200, body: { error: "quota_exceeded", reason, upgrade_required: true, message: "Limite de pedidos de IA do plano atingido." } };
  }
  if (e instanceof LLMRefusalError) {
    return { status: 200, body: { error: "ai_refused", message: "A IA recusou sugerir uma resposta para esta conversa. Responda manualmente; o pedido não conta para a quota do plano." } };
  }
  if (e instanceof LLMValidationError) {
    return { status: 200, body: { error: "invalid_ai_output", message: "A IA devolveu uma sugestão que não pôde ser usada. Tente novamente ou responda manualmente." } };
  }
  const status = e instanceof LLMProviderError ? e.status : null;
  if (status === 429) return { status: 429, body: { error: "rate_limited", message: "Serviço de IA ocupado. Tente dentro de alguns minutos." } };
  if (status === 402) return { status: 402, body: { error: "credits", message: "Créditos de IA insuficientes." } };
  return { status: 200, body: { error: "ai_failed", message: "Não foi possível sugerir uma resposta agora." } };
}

export async function runHumanInboxReply(
  b: HumanReplyRequest,
  ctx: InboxContext,
  run: { workspaceId: string; userId: string; conversationId?: string },
  deps: LLMDeps,
): Promise<HttpReply> {
  const invalid = checkHumanRequest(b);
  if (invalid) return { status: 400, body: { error: "invalid_input", message: invalid } };
  const action = b.action as InboxReplyAction;
  const spec = INBOX_REPLY_PROMPTS[action];
  try {
    const r = await runLLMTask(
      spec,
      buildInboxInput(b, ctx),
      (raw) => validateInboxReply(action, raw),
      { workspaceId: run.workspaceId, userId: run.userId, entityType: run.conversationId ? "conversation" : undefined, entityId: run.conversationId },
      deps,
    );
    return {
      status: 200,
      body: {
        action,
        result: r.output,
        // A sugestão nunca é enviada por esta função: a pessoa revê e envia no compositor.
        reviewRequired: true,
        knowledgeUsed: ctx.knowledge.length > 0,
        knowledgeEntriesCount: ctx.knowledge.length,
        personaUsed: ctx.persona?.name ?? null,
        model: r.model,
        promptVersion: r.promptVersion,
      },
    };
  } catch (e) {
    const mapped = mapGatewayError(e);
    console.warn("[AI-INBOX-REPLY] gateway", { action, error: mapped.body.error, status: e instanceof LLMProviderError ? e.status : null });
    return mapped;
  }
}
