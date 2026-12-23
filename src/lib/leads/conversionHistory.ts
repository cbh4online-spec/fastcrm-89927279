/**
 * Que registos passam da lead para o contacto/empresa criados na conversão.
 * Lógica pura (sem Supabase) para poder ser testada: devolve uma lista de atualizações
 * «tabela + filtro + valores novos» que o diálogo de conversão executa.
 *
 * Regra: tudo o que a cronologia da lead mostra tem de aparecer na ficha nova —
 * notas (incluindo os resultados de chamada «Não atendeu», «Voltar a ligar»…),
 * tarefas (pendentes e concluídas), atividades, chamadas CloudTalk e chamadas de voz.
 */

export type ConversionTarget = "contact" | "company";

export interface HistoryMigration {
  table: string;
  match: Record<string, string>;
  update: Record<string, string>;
}

/** Tabelas com lead_id que também têm contact_id e company_id. */
export const TABLES_WITH_BOTH_IDS = [
  "conversations",
  "crm_activities",
  "calendar_events",
  "meetings",
  "opportunities",
  "invoices",
  "form_submissions",
  "client_entitlements",
  "client_requirements",
  "fastcrm_proposals",
  "cloudtalk_calls",
];

/** Tabelas com lead_id que só têm contact_id (só migram para contacto). */
export const TABLES_CONTACT_ONLY = [
  "conversation_followups",
  "conversation_journey",
  "conversation_sessions",
  "conversation_signals",
  "lead_behavior_signals",
  "product_signals",
  "template_usage_events",
  "inbox_action_logs",
  "inbox_smart_alerts",
  "marketing_recipients",
  "marketing_subscriptions",
  "voice_call_logs",
];

export function leadHistoryMigrations(leadId: string, targetId: string, target: ConversionTarget): HistoryMigration[] {
  const idColumn = target === "contact" ? "contact_id" : "company_id";
  const ops: HistoryMigration[] = [];

  for (const table of TABLES_WITH_BOTH_IDS) {
    ops.push({ table, match: { lead_id: leadId }, update: { [idColumn]: targetId } });
  }
  if (target === "contact") {
    for (const table of TABLES_CONTACT_ONLY) {
      ops.push({ table, match: { lead_id: leadId }, update: { contact_id: targetId } });
    }
  }

  // A cronologia do contacto/empresa lê estas tabelas por tipo + id da entidade.
  ops.push({
    table: "entity_notes",
    match: { entity_type: "lead", entity_id: leadId },
    update: { entity_type: target, entity_id: targetId },
  });
  ops.push({
    table: "entity_activities",
    match: { entity_type: "lead", entity_id: leadId },
    update: { entity_type: target, entity_id: targetId },
  });
  ops.push({
    table: "crm_activities",
    match: { lead_id: leadId },
    update: { entity_type: target, entity_id: targetId },
  });
  ops.push({
    table: "tasks",
    match: { related_type: "lead", related_id: leadId },
    update: { related_type: target, related_id: targetId },
  });

  return ops;
}

/** A função do servidor ainda não existe nesta base de dados (migração por aplicar). */
export function isMissingRpc(error: { code?: string | null | undefined; message?: string | null | undefined } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "PGRST202" || error.code === "42883") return true;
  return /could not find the function|function .* does not exist/i.test(error.message ?? "");
}
