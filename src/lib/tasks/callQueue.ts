/**
 * Página «Chamadas» (Tarefas → Chamadas): que tarefas entram na lista, a prioridade A/B/C de cada lead,
 * a ordem e o que cada resultado de chamada faz. Lógica pura (sem React nem Supabase) para ser testada.
 *
 * Os resultados reutilizam os caminhos da faixa «Próximo passo» (`LeadNextStepBar`): nota em `entity_notes`,
 * tarefa concluída com `done` e, quando a pessoa já não deve receber o resto da sequência, a sequência é
 * parada ANTES de concluir a tarefa, porque o trigger `tasks_chain_next_step` criaria o passo seguinte
 * (por exemplo a última mensagem automática de WhatsApp).
 */
import {
  isTaskOverdue,
  taskDueBucket,
  taskDueYmd,
  type TaskDueLike,
} from "@/lib/tasks/taskDue";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";

export type CallPriority = "A" | "B" | "C";

export type CallResult =
  | "interested"
  | "book_demo"
  | "not_interested"
  | "no_answer"
  | "call_again"
  | "wrong_number";

export const CALL_RESULT_LABEL: Record<CallResult, string> = {
  interested: "Atendeu — interessada",
  book_demo: "Atendeu — marcar demo",
  not_interested: "Atendeu — sem interesse",
  no_answer: "Não atendeu",
  call_again: "Ligar de novo",
  wrong_number: "Número errado",
};

export const CALL_RESULTS: CallResult[] = [
  "interested",
  "book_demo",
  "not_interested",
  "no_answer",
  "call_again",
  "wrong_number",
];

export const WRONG_NUMBER_TAG = "numero-errado";

/** Títulos de tarefas manuais que são chamadas (as de sequência usam o canal do passo). */
const CALL_TITLE =
  /^(ligar\b|chamada\b|voltar a ligar\b|voltar a tentar contacto\b)/i;

/** Etiquetas que tiram a lead da lista (mesmas regras de «não contactar» / «sem interesse»). */
const BLOCKING_TAG =
  /^(n[aã]o[\s_-]*contactar|n[aã]o[\s_-]*tem[\s_-]*interesse|sem[\s_-]*interesse|email[\s_-]*invalido|numero[\s_-]*errado)$/i;

export interface CallTaskLike extends TaskDueLike {
  id: string;
  title: string;
  related_type: string;
  related_id: string;
  priority?: string | null | undefined;
  sequence_id?: string | null | undefined;
  sequence_step_id?: string | null | undefined;
  sequence_stopped_at?: string | null | undefined;
}

export interface CallLeadLike {
  id: string;
  name: string;
  phone: string | null;
  tags: string[] | null;
  status: string | null;
  archived_at?: string | null | undefined;
  contact_paused?: boolean | null | undefined;
}

/** Tarefa de chamada: passo de sequência com canal «call», ou tarefa manual com título de chamada. */
export function isCallTask(
  task: Pick<CallTaskLike, "title" | "sequence_step_id">,
  stepChannel: (stepId: string) => string | undefined,
): boolean {
  if (task.sequence_step_id) {
    const channel = stepChannel(task.sequence_step_id);
    if (channel) return channel === "call";
  }
  return CALL_TITLE.test(task.title.trim());
}

/** A tarefa entra na lista de hoje: pendente, de uma lead, com prazo hoje ou em atraso (Lisboa). */
export function isDueTodayOrOverdue(
  task: CallTaskLike,
  now: Date = new Date(),
): boolean {
  if ((task.status ?? "pending") !== "pending" || !task.due_at) return false;
  if (isTaskOverdue(task, now)) return true;
  const ymd = taskDueYmd(task.due_at);
  return ymd !== null && ymd <= lisbonTodayYmd(now);
}

/** A lead pode ser contactada: não arquivada, não fechada, sem pausa de contacto nem etiqueta de bloqueio. */
export function isCallableLead(lead: CallLeadLike): boolean {
  if (lead.archived_at || lead.contact_paused) return false;
  if (lead.status === "completed" || lead.status === "lost") return false;
  return !(lead.tags ?? []).some((t) => BLOCKING_TAG.test(t.trim()));
}

const tagMatches = (tags: string[] | null, re: RegExp) =>
  (tags ?? []).some((t) => re.test(t.trim()));

/**
 * Prioridade da chamada.
 * A: cliente (etiqueta «cliente», «prioridade-A») ou tarefa de prioridade alta.
 * B: etiqueta «prioridade-B» ou sinal de interesse (abriu newsletter / email).
 * C: restantes.
 */
export function callPriority(
  lead: Pick<CallLeadLike, "tags">,
  task: Pick<CallTaskLike, "priority">,
): CallPriority {
  if (
    tagMatches(lead.tags, /^(cliente|client|prioridade[\s_-]*a)$/i) ||
    task.priority === "high"
  )
    return "A";
  if (
    tagMatches(lead.tags, /^prioridade[\s_-]*b$/i) ||
    tagMatches(lead.tags, /(newsletter|abriu|email[\s_-]*aberto|opened)/i)
  )
    return "B";
  return "C";
}

export const CALL_PRIORITY_LABEL: Record<CallPriority, string> = {
  A: "A — cliente",
  B: "B — interesse",
  C: "C — sem resposta",
};

/** Ordem: prioridade, depois as mais atrasadas primeiro, depois o nome. */
export function sortCallRows<
  T extends {
    priority: CallPriority;
    task: { due_at: string | null };
    lead: { name: string };
  },
>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) =>
      a.priority.localeCompare(b.priority) ||
      (a.task.due_at ?? "").localeCompare(b.task.due_at ?? "") ||
      a.lead.name.localeCompare(b.lead.name, "pt"),
  );
}

export type CallFilter = "all" | "today" | "overdue";

export function matchesCallFilter(
  task: CallTaskLike,
  filter: CallFilter,
  now: Date = new Date(),
): boolean {
  if (filter === "all") return true;
  const bucket = taskDueBucket(task, now);
  return filter === "overdue" ? bucket === "overdue" : bucket === "today";
}

/** O que cada resultado faz. A interface e o hook seguem esta tabela. */
export function callResultEffects(
  result: CallResult,
  inSequence: boolean,
): {
  /** Parar a sequência antes de concluir, para não nascer o passo seguinte. */
  stopSequence: boolean;
  /** Concluir a tarefa (status «done»). */
  completeTask: boolean;
  /** Mudar a data da mesma tarefa em vez de a concluir (pede dia e hora). */
  reschedule: boolean;
  /** Pausa de contacto (cancela fila WhatsApp e sequências), como «Sem interesse» na ficha. */
  contactPause: boolean;
  /** Criar uma tarefa de seguimento para o próximo dia útil às 10:00. */
  followUp: boolean;
  /** Abrir a marcação de demonstração. */
  openBooking: boolean;
  addTag: string | null;
  /** Novo estado da lead: «in_progress» só quando ainda está «new»; «completed» = fechada. */
  leadStatus: "in_progress" | "completed" | null;
} {
  const base = {
    stopSequence: false,
    completeTask: false,
    reschedule: false,
    contactPause: false,
    followUp: false,
    openBooking: false,
    addTag: null as string | null,
    leadStatus: "in_progress" as "in_progress" | "completed" | null,
  };
  switch (result) {
    case "interested":
      return {
        ...base,
        stopSequence: inSequence,
        completeTask: true,
        followUp: true,
      };
    case "book_demo":
      return {
        ...base,
        stopSequence: inSequence,
        completeTask: true,
        openBooking: true,
      };
    case "not_interested":
      return {
        ...base,
        stopSequence: inSequence,
        completeTask: true,
        contactPause: true,
        leadStatus: "completed",
      };
    case "no_answer":
      // Numa sequência, concluir deixa seguir o passo seguinte (última mensagem automática).
      // Fora de sequência, a mesma tarefa passa para a hora escolhida.
      return inSequence
        ? { ...base, completeTask: true }
        : { ...base, reschedule: true };
    case "call_again":
      return { ...base, reschedule: true };
    case "wrong_number":
      return {
        ...base,
        stopSequence: inSequence,
        completeTask: true,
        addTag: WRONG_NUMBER_TAG,
        leadStatus: null,
      };
  }
}

/** Texto do aviso antes de confirmar, quando o resultado tem consequências que não se desfazem num clique. */
export function callResultWarning(
  result: CallResult,
  inSequence: boolean,
): string | null {
  if (result === "not_interested")
    return "A sequência é parada, nenhuma mensagem automática sai e a lead fica fechada com pausa de contacto.";
  if (result === "wrong_number")
    return "A sequência é parada e a lead fica com a etiqueta «numero-errado».";
  if (result === "no_answer" && inSequence)
    return "A tarefa é concluída e a sequência continua: sai o passo seguinte (por exemplo a última mensagem automática).";
  return null;
}

/** Próximo dia útil (segunda a sexta) às `hour`:00, hora do browser (a equipa está em Portugal). */
export function nextBusinessDayAt(now: Date, hour: number): Date {
  const d = new Date(now);
  d.setHours(hour, 0, 0, 0);
  do d.setDate(d.getDate() + 1);
  while (d.getDay() === 0 || d.getDay() === 6);
  return d;
}

/** Dígitos para tel: e wa.me; números de 9 dígitos portugueses ganham o 351. */
export function phoneDigits(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 9) return null;
  if (digits.length === 9 && /^[29]/.test(digits)) return `351${digits}`;
  return digits.replace(/^00/, "");
}

export function telHref(phone: string | null | undefined): string | null {
  const d = phoneDigits(phone);
  return d ? `tel:+${d}` : null;
}

export function whatsappHref(phone: string | null | undefined): string | null {
  const d = phoneDigits(phone);
  return d ? `https://wa.me/${d}` : null;
}

/** «+351 913 428 951» para leitura; outros países ficam com o indicativo e os dígitos. */
export function formatPhone(phone: string | null | undefined): string {
  const d = phoneDigits(phone);
  if (!d) return phone?.trim() || "—";
  if (d.startsWith("351") && d.length === 12)
    return `+351 ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}`;
  return `+${d}`;
}
