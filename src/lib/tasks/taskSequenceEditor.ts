import { z } from "zod";
import { addDaysYmd } from "@/lib/tasks/taskDue";
import type { TaskPriority } from "@/types/taskTemplate";

export type SequenceChannel = "whatsapp" | "email" | "call" | "other";
export interface SequenceStepDraft {
  key: string;
  id?: string;
  channel: SequenceChannel;
  title_template: string;
  description_template: string;
  delay_days: number;
  due_time: string;
  priority: TaskPriority;
}
export interface SequenceDraft {
  id?: string;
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
    channel: z.enum(["whatsapp", "email", "call", "other"]),
    title_template: z.string().trim().min(1, "Indique o título da tarefa.").max(500, "O título pode ter até 500 caracteres."),
    description_template: z.string().max(5000, "A descrição pode ter até 5000 caracteres."),
    delay_days: z.number().int("Os dias têm de ser um número igual ou superior a 0.").min(0, "Os dias têm de ser um número igual ou superior a 0.").max(2147483647),
    due_time: z.string().refine((time) => SEQUENCE_TIME_OPTIONS.includes(time), "A hora tem de estar entre as 08:00 e as 22:00."),
    priority: z.enum(["high", "medium", "low"]),
  })).min(1, "A sequência precisa de pelo menos um passo."),
});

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
  const value = error as { code?: string; message?: string; status?: number };
  if (value?.code === "42501" || value?.code === "PGRST116" || value?.status === 403 || /permission|row.level security|not authorized|not permitted/i.test(value?.message ?? "")) {
    return "Não tem permissão para esta ação.";
  }
  return saving ? "Não foi possível guardar a sequência. Tente novamente." : "Não foi possível atualizar a sequência. Tente novamente.";
}