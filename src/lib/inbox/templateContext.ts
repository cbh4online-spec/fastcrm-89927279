import type { VariableContext } from "@/lib/templateVariables";

/**
 * Contexto dos modelos na Caixa de Entrada.
 *
 * A conversa já traz o contacto, o lead e a empresa ligados; antes só o lead chegava aos modelos,
 * por isso `{{company_name}}` (a empresa do cliente) ficava sempre vazia na Caixa de Entrada.
 * Aqui nunca entra o nome do workspace: esse pertence a `{{empresa_nome}}` e `{{workspace_name}}`.
 */

/** O que a Caixa de Entrada precisa da conversa para preencher um modelo. */
export interface InboxTemplateConversation {
  lead?: {
    id: string;
    name: string;
    email?: string | null | undefined;
    phone?: string | null | undefined;
    company_name?: string | null | undefined;
  } | null | undefined;
  contact?: {
    id: string;
    name: string;
    email?: string | null | undefined;
    phone?: string | null | undefined;
    /** Nome da empresa escrito na ficha do contacto. */
    company?: string | null | undefined;
    /** Empresa a que o contacto está ligado (contacts.company_id). */
    linked_company?: { id: string; name: string | null } | null | undefined;
  } | null | undefined;
  /** Empresa ligada diretamente à conversa. */
  company?: { id: string; name: string | null } | null | undefined;
}

export interface InboxTemplateUser {
  id: string;
  email?: string | null | undefined;
  user_metadata?: { full_name?: string | null | undefined } | null | undefined;
}

const clean = (value: string | null | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

/**
 * Empresa do cliente desta conversa, ou `undefined` quando não há nenhuma registada.
 * Ordem: empresa ligada ao contacto, empresa escrita na ficha do contacto, empresa ligada à conversa,
 * empresa escrita na ficha do lead.
 */
export function resolveClientCompany(
  conversation: InboxTemplateConversation | null | undefined,
): { id?: string | undefined; name: string } | undefined {
  if (!conversation) return undefined;
  const linked = clean(conversation.contact?.linked_company?.name);
  if (linked) return { id: conversation.contact?.linked_company?.id, name: linked };
  const written = clean(conversation.contact?.company);
  if (written) return { name: written };
  const ofConversation = clean(conversation.company?.name);
  if (ofConversation) return { id: conversation.company?.id, name: ofConversation };
  const ofLead = clean(conversation.lead?.company_name);
  if (ofLead) return { name: ofLead };
  return undefined;
}

export function buildInboxTemplateContext(
  conversation: InboxTemplateConversation | null | undefined,
  user: InboxTemplateUser | null | undefined,
  workspace: { name?: string | null | undefined } | null | undefined,
): VariableContext {
  const company = resolveClientCompany(conversation);
  return {
    lead: conversation?.lead
      ? {
          id: conversation.lead.id,
          name: conversation.lead.name,
          email: conversation.lead.email || undefined,
          phone: conversation.lead.phone || undefined,
        }
      : null,
    contact: conversation?.contact
      ? {
          id: conversation.contact.id,
          name: conversation.contact.name,
          email: conversation.contact.email || undefined,
          phone: conversation.contact.phone || undefined,
          company: company?.name,
        }
      : null,
    company: company ? { id: company.id, name: company.name } : null,
    user: user
      ? {
          id: user.id,
          full_name: user.user_metadata?.full_name || user.email?.split("@")[0] || "Utilizador",
          email: user.email || undefined,
        }
      : null,
    workspace: workspace ? { name: workspace.name || undefined } : null,
  };
}

type TemplateVars = Record<string, string | number | undefined>;

/**
 * Variáveis de um modelo de comunicação a partir do contexto da conversa.
 * O que já vier em `base` (contexto dinâmico do lead) tem prioridade.
 */
export function templateVariablesFromContext(context: VariableContext, base: TemplateVars = {}): TemplateVars {
  const vars: TemplateVars = { ...base };

  if (context.user) {
    const userName = context.user.full_name || "";
    if (!vars["sender_name"]) vars["sender_name"] = userName;
    if (!vars["responsavel_nome"]) vars["responsavel_nome"] = userName;
    if (!vars["assigned_user"]) vars["assigned_user"] = userName;
    if (!vars["sender_email"] && context.user.email) vars["sender_email"] = context.user.email;
  }

  // Empresa do workspace (quem envia): nunca preenche `company_name`.
  if (context.workspace) {
    const wsName = context.workspace.name || "";
    if (!vars["empresa_nome"]) vars["empresa_nome"] = wsName;
    if (!vars["workspace_name"]) vars["workspace_name"] = wsName;
  }

  if (context.contact) {
    const contactName = context.contact.name || "";
    if (!vars["nome_cliente"]) vars["nome_cliente"] = contactName;
    if (!vars["primeiro_nome"]) vars["primeiro_nome"] = contactName.split(" ")[0];
    if (!vars["first_name"]) vars["first_name"] = contactName.split(" ")[0];
    if (!vars["company_name"] && context.contact.company) vars["company_name"] = context.contact.company;
    const city = (context.contact as { city?: string | undefined }).city;
    if (!vars["city"] && city) vars["city"] = city;
  }

  if (context.lead) {
    const leadName = context.lead.name || "";
    const lead = context.lead as { score?: number | string | undefined; stage?: string | undefined; value?: number | string | undefined };
    if (!vars["nome_cliente"]) vars["nome_cliente"] = leadName;
    if (!vars["primeiro_nome"]) vars["primeiro_nome"] = leadName.split(" ")[0];
    if (!vars["first_name"]) vars["first_name"] = leadName.split(" ")[0];
    if (!vars["lead_score"] && lead.score) vars["lead_score"] = String(lead.score);
    if (!vars["pipeline_stage"] && lead.stage) vars["pipeline_stage"] = lead.stage;
    if (!vars["potential_value"] && lead.value) vars["potential_value"] = String(lead.value);
  }

  // Empresa do cliente.
  if (context.company) {
    if (!vars["company_name"] && context.company.name) vars["company_name"] = context.company.name;
    if (!vars["industry"] && context.company.industry) vars["industry"] = context.company.industry;
  }

  return vars;
}
