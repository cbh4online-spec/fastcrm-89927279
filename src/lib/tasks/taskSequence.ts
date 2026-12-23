/**
 * Regras puras das sequências de tarefas na interface: etiqueta, mensagem após conclusão,
 * instante de Lisboa para o primeiro passo e invalidação comum das listas de tarefas.
 * O cliente nunca cria a tarefa seguinte: isso é feito pelo trigger `tasks_chain_next_step`.
 */
import type { QueryClient } from "@tanstack/react-query";
import { addDaysYmd, formatYmdShort, taskDueTimeLabel, taskDueYmd } from "./taskDue";
import { isValidYmd } from "./taskDue";

export interface SequenceTaskLike {
  id: string;
  sequence_id?: string | null | undefined;
  sequence_step_id?: string | null | undefined;
  sequence_stopped_at?: string | null | undefined;
  related_type?: string | undefined;
  related_id?: string | undefined;
}
export interface SequenceInfo { id: string; name: string; is_active?: boolean | null | undefined; archived_at?: string | null | undefined }
export interface SequenceStepInfo { id: string; sequence_id: string; position: number; delay_days: number; due_time: string | null; title_template?: string | undefined }
export interface SequencesSnapshot { sequences: SequenceInfo[]; steps: SequenceStepInfo[] }
export interface SuccessorTask { id: string; title: string; due_at: string | null }

/** Invalida tudo o que mostra tarefas: listas, contadores e a página de Alertas. */
export function invalidateTaskQueries(queryClient: QueryClient, workspaceId: string | null | undefined) {
  queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
  queryClient.invalidateQueries({ queryKey: ["productivity-hub"] });
  queryClient.invalidateQueries({ queryKey: ["task-sequence-execution", workspaceId] });
  queryClient.invalidateQueries({ queryKey: ["sequence-task-message", workspaceId] });
  queryClient.invalidateQueries({ queryKey: ["entity-counts"] });
}

export function sequenceStepsOf(data: SequencesSnapshot, sequenceId: string): SequenceStepInfo[] {
  return data.steps.filter((s) => s.sequence_id === sequenceId).sort((a, b) => a.position - b.position);
}

export interface TaskSequenceBadgeInfo { text: string; stopped: boolean; sequenceName: string; stepNumber: number | null; total: number }

/**
 * «Pharliss — primeiro contacto · Passo 2 de 4» (+ « · Parada»).
 * Passo removido: só o nome. Sem sequence_id ou sequências por carregar: null.
 */
export function taskSequenceBadge(task: SequenceTaskLike, data: SequencesSnapshot | undefined | null): TaskSequenceBadgeInfo | null {
  if (!task.sequence_id || !data) return null;
  const sequence = data.sequences.find((s) => s.id === task.sequence_id);
  if (!sequence) return null;
  const steps = sequenceStepsOf(data, sequence.id);
  const index = task.sequence_step_id ? steps.findIndex((s) => s.id === task.sequence_step_id) : -1;
  const stopped = Boolean(task.sequence_stopped_at);
  let text = `Sequência «${sequence.name}»`;
  if (index >= 0) text += ` · Passo ${index + 1} de ${steps.length}`;
  if (stopped) text += " · Parada";
  return { text, stopped, sequenceName: sequence.name, stepNumber: index >= 0 ? index + 1 : null, total: steps.length };
}

/** "08/12/2026 às 18:00" ou "08/12/2026" (Lisboa). */
export function formatTaskDueForMessage(dueAt: string | null): string {
  const ymd = taskDueYmd(dueAt);
  if (!ymd) return "sem data";
  const time = taskDueTimeLabel(dueAt);
  return time ? `${formatYmdShort(ymd)} às ${time}` : formatYmdShort(ymd);
}

export type CompletionNoticeKind = "successor" | "stopped" | "step_removed" | "last_step" | "other" | "read_failed";
export interface CompletionNotice { kind: CompletionNoticeKind; text: string }

/** Mensagem única após concluir uma tarefa de sequência. */
export function sequenceCompletionNotice(input: {
  task: SequenceTaskLike;
  data: SequencesSnapshot | undefined | null;
  successor: SuccessorTask | null;
  readFailed?: boolean | undefined;
}): CompletionNotice {
  const { task, data, successor } = input;
  if (input.readFailed) return { kind: "read_failed", text: "Tarefa concluída. Não foi possível confirmar a próxima tarefa." };
  if (successor) return { kind: "successor", text: `Próxima tarefa criada: ${successor.title} para ${formatTaskDueForMessage(successor.due_at)}` };
  const name = data?.sequences.find((s) => s.id === task.sequence_id)?.name ?? "sem nome";
  if (task.sequence_stopped_at) return { kind: "stopped", text: `Tarefa concluída. A sequência «${name}» está parada, por isso não foi criada nova tarefa.` };
  if (!task.sequence_step_id) return { kind: "step_removed", text: `Tarefa concluída. O passo desta tarefa foi removido da sequência «${name}», por isso não foi criada nova tarefa.` };
  const steps = data && task.sequence_id ? sequenceStepsOf(data, task.sequence_id) : [];
  const index = steps.findIndex((s) => s.id === task.sequence_step_id);
  if (steps.length > 0 && index === steps.length - 1) return { kind: "last_step", text: `Tarefa concluída. Era o último passo da sequência «${name}».` };
  return { kind: "other", text: `Tarefa concluída. Não foi criada tarefa seguinte; confirme a sequência «${name}» em Tarefas > Sequências.` };
}

/** Sequência em curso numa tarefa pendente (pode ser parada). */
export function isRunningSequenceTask(task: SequenceTaskLike & { status?: string | null | undefined }): boolean {
  return Boolean(task.sequence_id) && !task.sequence_stopped_at && (task.status ?? "pending") === "pending";
}

/** Uma entrada por sequência em curso, a partir das tarefas pendentes do registo (a mais antiga por sequência). */
export function runningSequencesFromTasks<T extends SequenceTaskLike & { status?: string | null | undefined; due_at?: string | null | undefined }>(tasks: T[]): T[] {
  const bySequence = new Map<string, T>();
  for (const task of tasks) {
    if (!isRunningSequenceTask(task)) continue;
    const current = bySequence.get(task.sequence_id as string);
    if (!current || (task.due_at ?? "\uffff") < (current.due_at ?? "\uffff")) bySequence.set(task.sequence_id as string, task);
  }
  return [...bySequence.values()];
}

/** Total de dias da sequência (soma dos intervalos). */
export function sequenceTotalDays(steps: SequenceStepInfo[]): number {
  return steps.reduce((sum, step, index) => sum + (index === 0 ? 0 : step.delay_days), 0);
}

/** Datas indicativas: cada passo conta a partir do anterior. */
export function projectedStepDates(steps: SequenceStepInfo[], firstYmd: string): string[] {
  let ymd = firstYmd;
  return steps.map((step, index) => {
    if (index > 0) ymd = addDaysYmd(ymd, step.delay_days);
    return ymd;
  });
}

export function isTimeInWindow(time: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(time)) return false;
  return time >= "08:00" && time <= "22:00";
}

/** Instante UTC (ISO) da data e hora de parede em Europe/Lisbon, independente do fuso do browser. */
export function lisbonWallTimeToIso(ymd: string, time: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y!, m! - 1, d, hh, mm);
  const offsetAt = (ms: number) => {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms));
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute")) - ms;
  };
  let instant = guess - offsetAt(guess);
  instant = guess - offsetAt(instant);
  return new Date(instant).toISOString();
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Erro de permissão devolvido pela base de dados. */
export function isPermissionError(error: unknown): boolean {
  const e = error as { code?: string | undefined; message?: string | undefined } | null;
  return e?.code === "42501" || /permission|permiss|not allowed|forbidden/i.test(e?.message ?? "");
}

export const enrollmentStatusLabels: Record<string, string> = { active: "Ativa", paused: "Pausada", completed: "Concluída", stopped: "Parada", failed: "Falhou" };
export const sequenceStopReasonLabels: Record<string, string> = { reply: "Respondeu", demo_scheduled: "Demonstração agendada", won: "Ganho", lost: "Perdido", manual: "Manual", bounced: "Email devolvido", spam_complaint: "Queixa de spam", send_error: "Erro de envio" };
export const sequenceLogStatusLabels: Record<string, string> = { scheduled: "Agendado", task_created: "Tarefa criada", sent: "Enviado", delivered: "Entregue", opened: "Aberto", clicked: "Clicado", replied: "Respondido", error: "Nova tentativa", failed: "Falhou", bounced: "Devolvido", skipped: "Ignorado", blocked_test: "Bloqueado (teste)" };
export const sequenceChannelLabels: Record<string, string> = { whatsapp: "WhatsApp", email: "Email", call: "Chamada", task: "Tarefa", other: "Tarefa" };

export function enrollmentLabel(status: string, reason: string | null) {
  const label = enrollmentStatusLabels[status] ?? status;
  return (status === "stopped" || status === "failed") && reason ? `${label} · ${sequenceStopReasonLabels[reason] ?? reason}` : label;
}

export function sequenceLeadPath(task: SequenceTaskLike): string | null {
  return task.related_type === "lead" && task.related_id ? `/dashboard/leads/${encodeURIComponent(task.related_id)}?bloco=sequencia` : null;
}

/** Next strictly future half-hour slot, in Lisbon and inside the configured half-open window. */
export function nextSequenceStart(now = new Date(), start = "08:00", end = "22:00") {
  let ymd = taskDueYmd(now.toISOString()) ?? "";
  const wall = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const opening = toMinutes(start), closing = toMinutes(end);
  let minutes = toMinutes(wall);
  // Outside the window: tomorrow at opening, as specified by the enrollment dialog.
  if (minutes < opening || minutes >= closing) { ymd = addDaysYmd(ymd, 1); minutes = opening; }
  else {
    minutes = Math.ceil((minutes + 1) / 30) * 30;
    if (minutes >= closing) { ymd = addDaysYmd(ymd, 1); minutes = opening; }
  }
  return { ymd, time: `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}` };
}

export function isFutureSequenceStart(ymd: string, time: string, now = new Date()) {
  return isValidYmd(ymd) && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) && new Date(lisbonWallTimeToIso(ymd, time)).getTime() > now.getTime();
}

/** Render real data only; never invent a proposed appointment from a task deadline. */
export function renderTaskSequenceMessage(template: string, lead: { name?: string | null | undefined; email?: string | null | undefined; company_name?: string | null | undefined }, proposedTime?: string | null) {
  const name = lead.name?.trim() ?? "";
  const values: Record<string, string> = { nome: name || "[nome em falta]", primeiro_nome: name.split(/\s+/)[0] || "[primeiro nome em falta]", horario_proposto: proposedTime?.trim() || "[horário proposto em falta]", email: lead.email?.trim() || "[email em falta]", empresa: lead.company_name?.trim() || "[empresa em falta]" };
  return template.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (token, variable: string) => values[variable] ?? token);
}

export function sequenceMessageHasMissingData(text: string) { return /\[[^\]]+ em falta\]|\{\{[^{}]+\}\}/.test(text); }

export function parseSequenceDateInput(text: string): string {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return "";
  const ymd = `${match[3]}-${match[2]}-${match[1]}`;
  return isValidYmd(ymd) ? ymd : "";
}

export function canConfirmSequenceMessage(input: { taskStatus: string; enrollmentStatus: string; sendMode: string; logStatus: string; stopped?: boolean | undefined }) {
  return input.taskStatus === "pending" && input.enrollmentStatus === "active" && !input.stopped && input.sendMode === "manual" && ["scheduled", "task_created", "sent"].includes(input.logStatus);
}

export const OPEN_TASK_EVENT = "fastcrm:open-task";

type SuccessorReader = (completedTaskId: string) => Promise<SuccessorTask | null>;

/**
 * Após uma tarefa de sequência passar a `done`: lê a sucessora criada pelo trigger (uma linha),
 * mostra um único aviso e invalida as listas. Nunca cria a tarefa seguinte.
 */
export async function announceSequenceCompletion(params: {
  task: SequenceTaskLike;
  readSuccessor: SuccessorReader;
  loadSequences: () => Promise<SequencesSnapshot | null>;
  notify: (notice: CompletionNotice, successor: SuccessorTask | null) => void;
  invalidate: () => void;
}): Promise<{ notice: CompletionNotice; successor: SuccessorTask | null }> {
  let successor: SuccessorTask | null = null;
  let readFailed = false;
  try { successor = await params.readSuccessor(params.task.id); } catch { readFailed = true; }
  let data: SequencesSnapshot | null = null;
  try { data = await params.loadSequences(); } catch { data = null; }
  const notice = sequenceCompletionNotice({ task: params.task, data, successor, readFailed });
  params.notify(notice, successor);
  params.invalidate();
  return { notice, successor };
}

/** Mensagem para uma alteração de tarefa recusada: a base só permite uma tarefa pendente por sequência e registo. */
export function taskUpdateErrorMessage(error: unknown): string {
  const e = error as { code?: string | undefined; message?: string | undefined } | null;
  return e?.code === "23505" && /pending task of this sequence/.test(e.message ?? "")
    ? "Não é possível reabrir: esta sequência já tem um passo pendente para este registo."
    : "Erro ao atualizar tarefa";
}
