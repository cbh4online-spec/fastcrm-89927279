import { formatTaskDueForMessage, renderTaskSequenceMessage, sequenceMessageHasMissingData } from "@/lib/tasks/taskSequence";

/** Mensagem automática de sequência reservada pelo servidor (`sequence_auto_claim_next`). */
export interface SequenceAutoClaim {
  log_id: string;
  task_id: string | null;
  entity_type: "lead" | "contact";
  entity_id: string;
  name: string | null;
  email: string | null;
  company_name: string | null;
  phone: string;
  body: string;
}

const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value : null);

/** Só devolve a reserva quando o servidor respondeu «claimed» com tudo o que o envio precisa. */
export function parseSequenceAutoClaim(data: unknown): SequenceAutoClaim | null {
  if (!data || typeof data !== "object") return null;
  const row = data as Record<string, unknown>;
  if (row["state"] !== "claimed") return null;
  const logId = text(row["log_id"]);
  const entityId = text(row["entity_id"]);
  const phone = text(row["phone"]);
  const body = text(row["body"]);
  if (!logId || !entityId || !phone || !body) return null;
  if (row["entity_type"] !== "lead" && row["entity_type"] !== "contact") return null;
  return {
    log_id: logId, task_id: text(row["task_id"]), entity_type: row["entity_type"], entity_id: entityId,
    name: text(row["name"]), email: text(row["email"]), company_name: text(row["company_name"]), phone, body,
  };
}

const NAME_VARIABLE = /\{\{\s*(primeiro_nome|nome)\s*\}\}/;
const FIRST_NAME_VARIABLE = /\{\{\s*primeiro_nome\s*\}\}/;
const PLACEHOLDER_NAME = /^(sem nome|desconhecid[oa]|unknown|lead|whatsapp)\b/i;
const PLAIN_FIRST_NAME = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'’-]+$/;

/**
 * Um nome que não pode ser usado para tratar a pessoa numa mensagem que sai sozinha: vazio,
 * provisório («Sem nome 2») ou, quando a mensagem usa o primeiro nome, um primeiro nome que não é
 * uma palavra simples («T.A», letras decorativas, uma só letra).
 */
export function sequenceNameUnusable(name: string | null | undefined, body: string): boolean {
  if (!NAME_VARIABLE.test(body)) return false;
  const clean = name?.trim() ?? "";
  if (!clean || PLACEHOLDER_NAME.test(clean)) return true;
  return FIRST_NAME_VARIABLE.test(body) && !PLAIN_FIRST_NAME.test(clean.split(/\s+/)[0]!);
}

export type SequenceAutoMessage = { ok: true; text: string } | { ok: false; reason: string };

/**
 * Texto final de uma mensagem automática. Nunca sai com dados em falta nem com um nome duvidoso:
 * nesses casos a mensagem fica em erro e a tarefa continua aberta para a pessoa tratar à mão.
 */
export function buildSequenceAutoMessage(claim: Pick<SequenceAutoClaim, "body" | "name" | "email" | "company_name">): SequenceAutoMessage {
  if (sequenceNameUnusable(claim.name, claim.body)) {
    return { ok: false, reason: "Não enviada: o nome da ficha não serve para tratar a pessoa na mensagem. Corrija o nome ou envie à mão." };
  }
  const rendered = renderTaskSequenceMessage(claim.body, { name: claim.name, email: claim.email, company_name: claim.company_name }).trim();
  if (!rendered) return { ok: false, reason: "Não enviada: o passo não tem texto de mensagem." };
  if (sequenceMessageHasMissingData(rendered)) return { ok: false, reason: "Não enviada: faltam dados para completar a mensagem." };
  return { ok: true, text: rendered };
}

/** A função ainda não existe na base de dados (migração por aplicar). */
export function isMissingSequenceAutoRpc(error: { code?: string | undefined; message?: string | undefined } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "42883" || /sequence_auto_(claim_next|finish|reconcile)/.test(error.message ?? "");
}

export type SequenceRpcOutcome = { data: unknown; error: { code?: string | undefined; message?: string | undefined } | null };

/** Falha sem código de erro: o pedido não chegou ao servidor ou a resposta perdeu-se (rede, gateway). */
export function isTransientSequenceRpcFailure(error: { code?: string | undefined; message?: string | undefined } | null | undefined): boolean {
  return Boolean(error) && !error?.code;
}

/**
 * Regista o resultado de um envio repetindo até 3 vezes quando a falha é de rede. Só serve para
 * chamadas idempotentes (`sequence_auto_finish`); um erro do servidor (com código) nunca é repetido.
 */
export async function callSequenceRpcWithRetry(
  call: () => PromiseLike<SequenceRpcOutcome>,
  retries = 3,
  wait: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
): Promise<SequenceRpcOutcome> {
  let last: SequenceRpcOutcome = { data: null, error: { message: "network" } };
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await wait(1000 * 2 ** (attempt - 1));
    try { last = await call(); } catch { last = { data: null, error: { message: "network" } }; }
    if (!isTransientSequenceRpcFailure(last.error)) return last;
  }
  return last;
}

/** O que mostrar numa tarefa cujo passo sai sozinho. `problem` = precisa de atenção da pessoa. */
export function sequenceAutoStatus(input: { status: string; scheduledAt: string | null; claimedAt: string | null; errorMessage: string | null; enrollmentStatus: string; stopped?: boolean | undefined }): { text: string; problem: boolean } | null {
  if (input.status === "sent") return null;
  if (input.status === "scheduled" && input.claimedAt) {
    return { text: "Envio por confirmar: a mensagem começou a ser enviada, mas o resultado não ficou registado. Veja a conversa antes de enviar de novo e conclua a tarefa à mão.", problem: true };
  }
  if (input.status === "scheduled") {
    if (input.stopped || input.enrollmentStatus !== "active") return null;
    const when = input.scheduledAt ? formatTaskDueForMessage(input.scheduledAt) : null;
    return { text: `Envio automático${when ? ` previsto para ${when}` : ""}. A mensagem sai sozinha com o FastCRM aberto, dentro do limite diário; ao sair, a tarefa fica concluída.`, problem: false };
  }
  const reason = input.errorMessage?.trim();
  if (!reason || /^Enrollment /.test(reason)) return input.status === "skipped" ? { text: "Envio automático cancelado: a sequência foi parada ou posta em pausa.", problem: false } : { text: "A mensagem automática não foi enviada. Pode enviar à mão e concluir a tarefa.", problem: true };
  return { text: `${reason}${/[.!?]$/.test(reason) ? "" : "."} Pode tratar à mão e concluir a tarefa.`, problem: true };
}
