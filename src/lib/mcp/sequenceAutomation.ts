/**
 * Regras puras das ferramentas MCP que configuram o envio automático de WhatsApp das sequências
 * de tarefas (texto dos passos, modo de envio e limites diários) e registam oposições.
 *
 * Sem rede nem base de dados: tudo aqui é coberto por testes unitários. As permissões continuam a
 * ser impostas pelo RLS (gestores editam passos; administradores editam a janela de envio).
 */
import { z } from "zod";

/** Variáveis que o emissor automático sabe preencher (ver renderTaskSequenceMessage). */
export const AUTO_MESSAGE_VARIABLES = ["nome", "primeiro_nome", "email", "empresa"] as const;

/** Tamanho máximo do texto de um passo automático de WhatsApp. */
export const AUTO_MESSAGE_MAX_LENGTH = 1000;

export const AUTO_DAILY_LIMIT_RANGE = { min: 1, max: 200 } as const;
export const AUTO_MIN_GAP_RANGE = { min: 60, max: 3600 } as const;

export interface StepForUpdate {
  channel: string;
  send_mode: "manual" | "automatic";
  message_body: string | null;
  whatsapp_template_name: string | null;
}

export interface StepPatch {
  send_mode?: "manual" | "automatic" | undefined;
  message_body?: string | undefined;
}

export type StepValidation =
  | { ok: true; values: { send_mode: "manual" | "automatic"; message_body: string | null } }
  | { ok: false; reason: string };

/** Variáveis {{...}} usadas num texto, sem repetições. */
export function messageVariables(body: string): string[] {
  const found = new Set<string>();
  for (const match of body.matchAll(/\{\{\s*([^{}]+?)\s*\}\}/g)) found.add(match[1]!);
  return [...found];
}

/**
 * Junta o passo atual com a alteração pedida e confirma que o resultado pode sair sozinho.
 * Um passo automático de WhatsApp precisa de texto, sem modelo Meta, só com variáveis que o
 * emissor preenche (nunca {{horario_proposto}}, que não existe no envio automático).
 */
export function validateStepPatch(step: StepForUpdate, patch: StepPatch): StepValidation {
  if (patch.send_mode === undefined && patch.message_body === undefined) {
    return { ok: false, reason: "Indique send_mode, message_body ou os dois." };
  }
  const sendMode = patch.send_mode ?? step.send_mode;
  const rawBody = patch.message_body ?? step.message_body ?? "";
  const body = rawBody.trim();

  if (body.length > AUTO_MESSAGE_MAX_LENGTH) {
    return { ok: false, reason: `O texto pode ter até ${AUTO_MESSAGE_MAX_LENGTH} caracteres.` };
  }

  if (sendMode === "automatic") {
    if (step.channel !== "whatsapp") {
      return { ok: false, reason: "Por aqui só se ativa o envio automático em passos de WhatsApp." };
    }
    if (step.whatsapp_template_name?.trim()) {
      return { ok: false, reason: "Este passo usa um modelo Meta; o envio automático por texto não se aplica." };
    }
    if (!body) {
      return { ok: false, reason: "Um passo automático precisa do texto da mensagem." };
    }
    const unknown = messageVariables(body).filter((v) => !(AUTO_MESSAGE_VARIABLES as readonly string[]).includes(v));
    if (unknown.length) {
      return {
        ok: false,
        reason: `Variáveis que o envio automático não preenche: ${unknown.map((v) => `{{${v}}}`).join(", ")}. Use só ${AUTO_MESSAGE_VARIABLES.map((v) => `{{${v}}}`).join(", ")}.`,
      };
    }
  }

  return { ok: true, values: { send_mode: sendMode, message_body: body || null } };
}

export const autoLimitsSchema = {
  auto_daily_limit: z
    .number()
    .int()
    .min(AUTO_DAILY_LIMIT_RANGE.min)
    .max(AUTO_DAILY_LIMIT_RANGE.max)
    .optional()
    .describe("Máximo de mensagens automáticas por dia (1-200)."),
  auto_min_gap_seconds: z
    .number()
    .int()
    .min(AUTO_MIN_GAP_RANGE.min)
    .max(AUTO_MIN_GAP_RANGE.max)
    .optional()
    .describe("Intervalo mínimo entre mensagens automáticas, em segundos (60-3600)."),
};

/** Só os campos indicados; erro quando nada foi pedido. */
export function buildLimitsPatch(input: { auto_daily_limit?: number | undefined; auto_min_gap_seconds?: number | undefined }):
  | { ok: true; values: Record<string, number> }
  | { ok: false; reason: string } {
  const values: Record<string, number> = {};
  if (input.auto_daily_limit !== undefined) values["auto_daily_limit"] = input.auto_daily_limit;
  if (input.auto_min_gap_seconds !== undefined) values["auto_min_gap_seconds"] = input.auto_min_gap_seconds;
  if (!Object.keys(values).length) return { ok: false, reason: "Indique auto_daily_limit, auto_min_gap_seconds ou os dois." };
  return { ok: true, values };
}

/** O registo já existia (chave única), por código Postgres 23505 ou pela mensagem. */
export function isUniqueViolation(error: { code?: string | undefined; message?: string | undefined } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "23505" || /duplicate key|unique constraint/i.test(error.message ?? "");
}

/** Formato guardado em whatsapp_optouts: só algarismos (o mesmo do detetor automático). */
export function optoutPhoneDigits(e164: string): string {
  return e164.replace(/\D/g, "");
}
