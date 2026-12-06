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

/**
 * O que acontece à lead quando se regista um resultado.
 * «Não atendeu» e «Voltar a ligar» nunca marcam sozinhos uma hora: `askWhen` diz que tarefa
 * propor e o vendedor escolhe o dia e a hora (ou nenhuma) — ver `whenOptions`.
 */
export function outcomeEffects(outcome: ContactOutcome, currentStatus: string | null | undefined): {
  newStatus: string | null;
  followUp: FollowUpKind | null;
  askWhen: FollowUpKind | null;
} {
  const isNew = (currentStatus ?? "new") === "new";
  switch (outcome) {
    case "answered":
      return { newStatus: isNew ? "in_progress" : null, followUp: null, askWhen: null }; // o vendedor escolhe o passo seguinte
    case "no_answer":
      return { newStatus: isNew ? "in_progress" : null, followUp: null, askWhen: "retry" };
    case "call_back":
      return { newStatus: isNew ? "in_progress" : null, followUp: null, askWhen: "call" };
    case "not_interested":
      return { newStatus: "completed", followUp: null, askWhen: null };
  }
}

/** Arredonda para cima ao múltiplo de `step` minutos, com segundos a zero. */
export function roundUpToMinutes(d: Date, step: number): Date {
  const r = new Date(d);
  const hasRest = r.getSeconds() > 0 || r.getMilliseconds() > 0 || r.getMinutes() % step !== 0;
  r.setSeconds(0, 0);
  if (hasRest) r.setMinutes(Math.floor(r.getMinutes() / step) * step + step);
  return r;
}

/** Sugestões de dia/hora para a nova tentativa; o vendedor pode também escolher outra data. */
export function whenOptions(now: Date): { id: string; label: string; at: Date }[] {
  const options: { id: string; label: string; at: Date }[] = [
    // Minuto certo (segundos a zero): com segundos a tarefa contaria como «dia inteiro» (taskDue.ts).
    { id: "2h", label: "Daqui a 2 horas", at: roundUpToMinutes(new Date(now.getTime() + 2 * 3_600_000), 5) },
  ];
  if (now.getHours() < 17) options.push({ id: "today18", label: "Hoje às 18:00", at: atHour(now, 0, 18) });
  options.push({ id: "tomorrow10", label: "Amanhã às 10:00", at: atHour(now, 1, 10) });
  options.push({ id: "in2days10", label: "Daqui a 2 dias às 10:00", at: atHour(now, 2, 10) });
  return options;
}

/** Título da tarefa seguinte, com a data escolhida pelo vendedor. */
export function followUpAt(kind: FollowUpKind, leadName: string, dueAt: Date): { title: string; dueAt: Date } {
  return { title: followUpFor(kind, leadName, dueAt).title, dueAt };
}

/** Valor «AAAA-MM-DDTHH:MM» (hora local) para um campo datetime-local. */
export function toDateTimeLocalValue(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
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
