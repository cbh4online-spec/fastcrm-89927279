import { z } from "zod";
import { addDaysYmd } from "@/lib/tasks/taskDue";
import type { TaskPriority } from "@/types/taskTemplate";

export type SequenceChannel = "whatsapp" | "email" | "call" | "task" | "other";
export interface SequenceStepDraft {
  key: string;
  id?: string | undefined;
  channel: SequenceChannel;
  title_template: string;
  description_template: string;
  delay_days: number;
  due_time: string;
  priority: TaskPriority;
  message_subject?: string | undefined;
  message_body?: string | undefined;
  /** Até 4 textos alternativos da mensagem de WhatsApp (ver sequenceVariants.ts). */
  message_variants?: string[] | undefined;
  send_mode?: "manual" | "automatic" | undefined;
  whatsapp_template_name?: string | undefined;
  whatsapp_template_language?: string | undefined;
}
export interface SequenceDraft {
  id?: string | undefined;
  name: string;
  description: string;
  steps: SequenceStepDraft[];
}

export const SEQUENCE_TIME_OPTIONS = Array.from({ length: 57 }, (_, i) => {
  const minutes = 480 + i * 15;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

export const sequenceDraftSchema = z.object({
  name: z.string().trim().min(1, "Indique o nome da sequência.").max(80, "O nome pode ter até 80 caracteres."),
  description: z.string().max(5000, "A descrição pode ter até 5000 caracteres."),
  steps: z.array(z.object({
    channel: z.enum(["whatsapp", "email", "call", "task", "other"]),
    title_template: z.string().trim().min(1, "Indique o título da tarefa.").max(500, "O título pode ter até 500 caracteres."),
    description_template: z.string().max(5000, "A descrição pode ter até 5000 caracteres."),
    delay_days: z.number().int("Os dias têm de ser um número igual ou superior a 0.").min(0, "Os dias têm de ser um número igual ou superior a 0.").max(2147483647),
    due_time: z.string().refine((time) => SEQUENCE_TIME_OPTIONS.includes(time), "A hora tem de estar entre as 08:00 e as 22:00."),
    priority: z.enum(["high", "medium", "low"]),
    message_subject: z.string().max(500).optional().default(""),
    message_body: z.string().max(10000).optional().default(""),
    message_variants: z.array(z.string().max(10000)).max(4, "Cada passo aceita até 5 textos.").optional().default([]),
    send_mode: z.enum(["manual", "automatic"]).optional().default("manual"),
    whatsapp_template_name: z.string().max(512).optional().default(""),
    whatsapp_template_language: z.string().max(20).optional().default(""),
  }).superRefine((step, context) => {
    if (step.send_mode !== "automatic") return;
    if (step.channel !== "email" && step.channel !== "whatsapp") {
      context.addIssue({ code: "custom", path: ["send_mode"], message: "Este canal só permite envio manual." });
    }
    // WhatsApp automático: basta o texto (ligações sem modelos, como o Z-API); com um modelo Meta
    // indicado, o idioma do modelo é obrigatório.
    const hasTemplate = Boolean(step.whatsapp_template_name.trim());
    const required = step.channel === "email" ? ["message_subject", "message_body"] as const : step.channel === "whatsapp" ? (hasTemplate ? ["whatsapp_template_language"] as const : ["message_body"] as const) : [];
    for (const field of required) if (!step[field].trim()) context.addIssue({ code: "custom", path: [field], message: "Preencha este campo para o envio automático." });
  })),
});

export type SequenceDisplayState = "ativas" | "inativas" | "rascunhos";
export type SequenceFilter = SequenceDisplayState | "todas";
export interface SequenceMessageStep {
  channel: string; send_mode?: string | null | undefined; message_subject?: string | null | undefined;
  message_body?: string | null | undefined; whatsapp_template_name?: string | null | undefined; whatsapp_template_language?: string | null | undefined;
}
export function isSequenceStepInvalid(step: SequenceMessageStep): boolean {
  if (step.send_mode !== "automatic") return false;
  if (step.channel === "email") return !step.message_subject?.trim() || !step.message_body?.trim();
  if (step.channel === "whatsapp") return step.whatsapp_template_name?.trim() ? !step.whatsapp_template_language?.trim() : !step.message_body?.trim();
  return true;
}
export function sequenceDisplayState(sequence: { is_active?: boolean | null | undefined; archived_at?: string | null | undefined }, steps: SequenceMessageStep[]): SequenceDisplayState {
  if (sequence.is_active && !sequence.archived_at) return "ativas";
  return !steps.length || steps.some(isSequenceStepInvalid) ? "rascunhos" : "inativas";
}
export function sequenceStepHasNoMessage(step: SequenceMessageStep): boolean {
  if (step.channel !== "email" && step.channel !== "whatsapp") return false;
  return step.channel === "whatsapp" && step.send_mode === "automatic" ? !step.whatsapp_template_name?.trim() && !step.message_body?.trim() : !step.message_body?.trim();
}
export const SEQUENCE_VARIABLES = ["primeiro_nome", "nome", "horario_proposto"] as const;
export function unknownSequenceVariables(text: string): string[] {
  return [...new Set([...text.matchAll(/\{\{\s*([^{}]+?)\s*\}\}/g)].map((match) => match[1]!.trim()).filter((name) => !SEQUENCE_VARIABLES.some((known) => known === name)))];
}
export function insertSequenceVariable(text: string, variable: typeof SEQUENCE_VARIABLES[number], start = text.length, end = start) {
  const token = `{{${variable}}}`;
  return { text: text.slice(0, start) + token + text.slice(end), cursor: start + token.length };
}
export function sequenceHourLabel(time: string): string { return time.slice(0, 5).replace(":", "h"); }
export function isSequenceAutomaticHourValid(time: string, start = "08:00", end = "22:00"): boolean {
  return /^\d{2}:\d{2}$/.test(time) && time >= start.slice(0, 5) && time < end.slice(0, 5);
}
export function nextSequenceExampleSchedule(now = new Date()): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  let day = addDaysYmd(today, 1);
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = addDaysYmd(day, 1);
  const weekday = new Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", weekday: "long" }).format(new Date(`${day}T12:00:00Z`));
  const [year, month, date] = day.split("-");
  return `${weekday}, ${date}/${month}/${year}, às 15h00`;
}
export function renderSequenceMessage(text: string, name: string | null | undefined, schedule: string): string {
  const values: Record<string, string> = { nome: name?.trim() || "[nome em falta]", primeiro_nome: name?.trim().split(/\s+/)[0] || "[primeiro nome em falta]", horario_proposto: schedule };
  return text.replace(/\{\{\s*(primeiro_nome|nome|horario_proposto)\s*\}\}/g, ((_token: any, variable: string) => values[variable]) as never);
}

export function sequenceDuration(steps: Pick<SequenceStepDraft, "delay_days">[]): number {
  return steps.slice(1).reduce((total, step) => total + (Number.isFinite(step.delay_days) ? Math.max(0, step.delay_days) : 0), 0);
}

export function sequencePreview(steps: SequenceStepDraft[], startYmd: string, name = "Ana Martins") {
  let day = startYmd;
  return steps.map((step, index) => {
    if (index > 0 && Number.isInteger(step.delay_days) && step.delay_days >= 0 && step.delay_days < 365000) {
      day = addDaysYmd(day, step.delay_days);
    }
    return { key: step.key, channel: step.channel, title: step.title_template.replace(/\{\{\s*nome\s*\}\}/g, () => name).trim(), ymd: day, time: step.due_time };
  });
}

export function sequenceErrorMessage(error: unknown, saving = false): string {
  const value = error as { code?: string | undefined; message?: string | undefined; status?: number | undefined };
  if (value?.code === "42501" || value?.code === "PGRST116" || value?.status === 403 || /permission|row.level security|not authorized|not permitted/i.test(value?.message ?? "")) {
    return "Não tem permissão para esta ação.";
  }
  return saving ? "Não foi possível guardar a sequência. Tente novamente." : "Não foi possível atualizar a sequência. Tente novamente.";
}