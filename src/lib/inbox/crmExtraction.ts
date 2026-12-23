// Textos e regras de apresentação das sugestões CRM tiradas de mensagens (crm-message-extract).
// Sem React: testável no vitest. O servidor decide; isto só descreve.

export type ExtractionKind = "company" | "contact" | "opportunity" | "task";
export type ExtractionAction = "create" | "update" | "link";

export interface ExtractionSuggestion {
  id: string;
  workspace_id: string;
  conversation_id: string;
  kind: ExtractionKind;
  action: ExtractionAction;
  target_id: string | null;
  target_name: string | null;
  matched_by: "name" | "phone" | null;
  proposed: Record<
    string,
    { value: string | number; basis: "stated" | "inferred" | "metadata" }
  >;
  link_refs: { company?: string; contact?: string; opportunity?: string };
  confidence: number;
  low_confidence: boolean;
  mention_only: boolean;
  reason: string;
  status: "pending" | "accepted" | "rejected";
  edited?: boolean;
  applied_record_id?: string | null;
  source: {
    channel: string;
    is_group: boolean;
    group_name: string | null;
    message_id: string;
    sent_at: string;
    sender_label: string;
    excerpt: string;
  };
  created_at?: string;
}

export const KIND_LABEL: Record<ExtractionKind, string> = {
  company: "Empresa",
  contact: "Contacto",
  opportunity: "Oportunidade",
  task: "Tarefa",
};

export function actionLabel(
  s: Pick<ExtractionSuggestion, "kind" | "action" | "target_name">,
): string {
  if (s.action === "create") return `Criar ${KIND_LABEL[s.kind].toLowerCase()}`;
  if (s.action === "update")
    return `Atualizar ${s.target_name ?? "registo existente"}`;
  return `Associar a ${s.target_name ?? "registo existente"}`;
}

export const FIELD_LABEL: Record<string, string> = {
  name: "Nome",
  title: "Título",
  industry: "Setor",
  city: "Localidade",
  website: "Site",
  need: "Necessidade",
  job_title: "Cargo",
  phone: "Telefone",
  value: "Valor (€)",
  description: "Descrição",
  due_in_days: "Prazo (dias)",
};

export function basisLabel(
  b: "stated" | "inferred" | "metadata",
): string | null {
  if (b === "inferred") return "inferido";
  if (b === "metadata") return "do remetente";
  return null;
}

export function confidenceLabel(c: number): {
  text: string;
  tone: "low" | "medium" | "high";
} {
  const pct = `${Math.round(c * 100)}%`;
  if (c < 0.6) return { text: `Confiança baixa · ${pct}`, tone: "low" };
  if (c < 0.8) return { text: `Confiança média · ${pct}`, tone: "medium" };
  return { text: `Confiança alta · ${pct}`, tone: "high" };
}

export function sourceLabel(s: ExtractionSuggestion["source"]): string {
  const where = s.is_group
    ? `Grupo «${s.group_name ?? "WhatsApp"}»`
    : "Conversa WhatsApp";
  const d = s.sent_at ? new Date(s.sent_at) : null;
  const when =
    d && !Number.isNaN(d.getTime())
      ? new Intl.DateTimeFormat("pt-PT", {
          timeZone: "Europe/Lisbon",
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }).format(d)
      : "";
  return [where, s.sender_label, when].filter(Boolean).join(" · ");
}

/** Mensagem que falta para a tarefa poder ser aceite (null = pode). */
export function blockedReason(
  s: ExtractionSuggestion,
  all: ExtractionSuggestion[],
): string | null {
  if (s.kind !== "task") return null;
  const refs = Object.values(s.link_refs ?? {}).filter(Boolean) as string[];
  const resolved = refs.some((id) => {
    const l = all.find((x) => x.id === id);
    return (
      l && (l.status === "accepted" || (l.target_id && l.status !== "rejected"))
    );
  });
  return resolved || refs.length === 0
    ? null
    : "Aceite primeiro o registo a que esta tarefa pertence.";
}
