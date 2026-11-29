/**
 * Regras da faixa «Próximo passo» da ficha da lead: prazos, resultado do contacto e o que cada resultado faz.
 * Lógica pura (sem React nem Supabase) para poder ser testada.
 */

export type ContactOutcome = "answered" | "no_answer" | "call_back" | "not_interested";

export const OUTCOME_LABEL: Record<ContactOutcome, string> = {
  answered: "Atendeu e quer avançar",
  no_answer: "Não atendeu",
  call_back: "Voltar a ligar",
  not_interested: "Sem interesse",
};

export const NOT_INTERESTED_REASONS = ["Preço", "Não é o momento", "Já comprou", "Engano / não pediu contacto", "Outro"] as const;

export type FollowUpKind = "proposal" | "meeting" | "follow_up" | "retry" | "call";

/** Data às HH:00 daqui a `days` dias (hora local do browser — a equipa está em Portugal). */
export function atHour(now: Date, days: number, hour: number): Date {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
}

/** Tarefa seguinte criada por um resultado ou escolhida pelo vendedor. */
export function followUpFor(kind: FollowUpKind, leadName: string, now: Date): { title: string; dueAt: Date } {
  const name = leadName.trim() || "lead";
  switch (kind) {
    case "retry":
      return { title: `Voltar a tentar contacto: ${name}`, dueAt: new Date(now.getTime() + 2 * 3_600_000) };
    case "call":
      return { title: `Ligar a ${name}`, dueAt: atHour(now, 1, 10) };
    case "proposal":
      return { title: `Enviar proposta a ${name}`, dueAt: atHour(now, 1, 10) };
    case "meeting":
      return { title: `Marcar reunião com ${name}`, dueAt: atHour(now, 1, 10) };
    case "follow_up":
    default:
      return { title: `Seguimento: ${name}`, dueAt: atHour(now, 2, 10) };
  }
}

/** O que acontece à lead quando se regista um resultado. */
export function outcomeEffects(outcome: ContactOutcome, currentStatus: string | null | undefined): {
  newStatus: string | null;
  followUp: FollowUpKind | null;
} {
  const isNew = (currentStatus ?? "new") === "new";
  switch (outcome) {
    case "answered":
      return { newStatus: isNew ? "in_progress" : null, followUp: null }; // o vendedor escolhe o passo seguinte
    case "no_answer":
      return { newStatus: isNew ? "in_progress" : null, followUp: "retry" };
    case "call_back":
      return { newStatus: isNew ? "in_progress" : null, followUp: "call" };
    case "not_interested":
      return { newStatus: "completed", followUp: null };
  }
}

/** «até às 23:56 · faltam 40 min» / «atrasada há 2 h» */
export function dueLabel(dueIso: string | null | undefined, now: Date): { text: string; overdue: boolean } | null {
  if (!dueIso) return null;
  const due = new Date(dueIso);
  const diffMin = Math.round((due.getTime() - now.getTime()) / 60_000);
  const sameDay = due.toDateString() === now.toDateString();
  const tomorrow = atHour(now, 1, 0).toDateString() === due.toDateString();
  const hhmm = due.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
  const when = sameDay ? `hoje às ${hhmm}` : tomorrow ? `amanhã às ${hhmm}` : `${due.toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit" })} às ${hhmm}`;
  const span = (m: number) => (m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} dias`);
  if (diffMin < 0) return { text: `${when} · atrasada há ${span(-diffMin)}`, overdue: true };
  return { text: `até ${when} · faltam ${span(diffMin)}`, overdue: false };
}
