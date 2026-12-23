// Telefone partilhado na criação manual de leads (salão, empresa com um só número).
// A base de dados recusa a criação com 23505 «Já existe uma lead ativa com este
// telefone: <nome>» e DETAIL `existing_lead_id=<uuid>`; só a criação manual pode
// insistir, com motivo, através de `lead_create_shared_phone`.

export const SHARED_PHONE_REASON_MIN = 5;
export const SHARED_PHONE_REASON_MAX = 500;

export interface LeadPhoneConflict {
  existingLeadId: string | null;
  existingName: string | null;
}

const MESSAGE_MARK = "lead ativa com este telefone";

export function parseLeadPhoneConflict(
  error: { code?: string | null; message?: string | null; details?: string | null } | null | undefined,
): LeadPhoneConflict | null {
  if (!error || error.code !== "23505") return null;
  const message = error.message ?? "";
  if (!message.includes(MESSAGE_MARK)) return null;
  const id = /existing_lead_id=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(error.details ?? "");
  const name = message.slice(message.indexOf(MESSAGE_MARK) + MESSAGE_MARK.length).replace(/^\s*:\s*/, "").trim();
  return { existingLeadId: id?.[1]?.toLowerCase() ?? null, existingName: name || null };
}

/** Mensagem de erro do motivo, ou `null` quando é aceite. */
export function sharedPhoneReasonError(reason: string): string | null {
  const clean = reason.replace(/\s+/g, " ").trim();
  if (clean.length < SHARED_PHONE_REASON_MIN) return `Escreva o motivo (mínimo ${SHARED_PHONE_REASON_MIN} caracteres).`;
  if (clean.length > SHARED_PHONE_REASON_MAX) return `O motivo tem no máximo ${SHARED_PHONE_REASON_MAX} caracteres.`;
  return null;
}

/** Erro da criação de lead recusada por telefone repetido. */
export class LeadPhoneConflictError extends Error {
  readonly conflict: LeadPhoneConflict;
  constructor(conflict: LeadPhoneConflict, message: string) {
    super(`DUPLICATE_PHONE:${message}`);
    this.name = "LeadPhoneConflictError";
    this.conflict = conflict;
  }
}
