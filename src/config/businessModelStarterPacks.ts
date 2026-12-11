/**
 * Pacotes de arranque por modelo de negócio.
 *
 * Quando a pessoa escolhe um destes modelos no onboarding, o FastCRM monta
 * logo o funil, os campos, o formulário de entrada e as automações sugeridas
 * a partir destes modelos fixos, sem chamar a IA. Assim o arranque é igual
 * para todos os clientes do mesmo setor, não falha quando a IA falha e não
 * gasta créditos.
 *
 * Salões, clínicas e estética não estão aqui de propósito: são servidos pelo
 * myMIA, não pelo FastCRM.
 */
import type { OnboardingConfig } from "@/hooks/useIntelligentOnboarding";
import type { ActivityProfileType } from "@/types/activityProfile";
import type { OnboardingSegment } from "@/config/onboardingSegments";

export type StarterPackId =
  | "distribuicao"
  | "formacao"
  | "avencas"
  | "consultores"
  | "servicos_tecnicos"
  | "orcamentos_obras";

export interface StarterPack {
  id: StarterPackId;
  /** Texto do botão no onboarding. */
  label: string;
  icon: string;
  /** Perfil de atividade equivalente (campos e KPIs por perfil). */
  activityProfile: ActivityProfileType;
  /** Segmento usado para recomendar o pacote de módulos. */
  segment: OnboardingSegment;
  config: OnboardingConfig;
}

const C = {
  slate: "#64748b",
  blue: "#3b82f6",
  indigo: "#6366f1",
  amber: "#f59e0b",
  orange: "#f97316",
  green: "#22c55e",
  red: "#ef4444",
};

function stages(list: [string, string, string][]): OnboardingConfig["pipeline"]["stages"] {
  return list.map(([name, description, color], i) => ({ name, description, color, position: i + 1 }));
}

const contactForm = (name: string, extra: OnboardingConfig["forms"][number]["fields"] = []) => ({
  name,
  description: "Formulário de entrada para o site, a bio do Instagram e os anúncios.",
  fields: [
    { name: "Nome", type: "text" as const, required: true },
    { name: "Email", type: "email" as const, required: true },
    { name: "Telemóvel", type: "phone" as const, required: true },
    ...extra,
  ],
});

export const STARTER_PACKS: StarterPack[] = [
  {
    id: "distribuicao",
    label: "Distribuição de marcas a profissionais",
    icon: "📦",
    activityProfile: "produtos",
    segment: "b2b_complex",
    config: {
      pipeline: {
        name: "Novos clientes profissionais",
        stages: stages([
          ["Contacto", "Profissional interessado na marca", C.slate],
          ["Visita ou demonstração", "Comercial apresenta a gama", C.blue],
          ["Primeira encomenda", "Proposta ou encomenda de abertura enviada", C.amber],
          ["Cliente ativo", "Primeira encomenda faturada", C.green],
          ["Perdido", "Não avançou", C.red],
        ]),
      },
      customFields: {
        leads: [
          { name: "Tipo de profissional", field_type: "select", required: false, options: ["Revenda", "Profissional final", "Grossista", "Outro"], reason: "Separa revenda de uso profissional." },
          { name: "Zona", field_type: "text", required: false, reason: "Atribuir ao comercial da zona." },
        ],
        contacts: [],
        companies: [
          { name: "Frequência de encomenda", field_type: "select", required: false, options: ["Semanal", "Quinzenal", "Mensal", "Ocasional"], reason: "Detetar clientes que deixaram de encomendar." },
          { name: "Condição de pagamento", field_type: "select", required: false, options: ["Pronto pagamento", "30 dias", "60 dias", "90 dias"], reason: "Combinar condições antes de faturar." },
        ],
        opportunities: [
          { name: "Valor da primeira encomenda", field_type: "number", required: false, reason: "Medir a abertura de conta." },
        ],
      },
      forms: [contactForm("Quero revender ou usar a marca", [
        { name: "Empresa", type: "text", required: true },
        { name: "Tipo de profissional", type: "select", required: false, options: ["Revenda", "Profissional final", "Grossista", "Outro"] },
      ])],
      automations: [
        { name: "Responder ao novo profissional", description: "Cria tarefa para o comercial da zona contactar no próprio dia.", trigger: "lead_created", actions: ["Criar tarefa de contacto", "Atribuir ao comercial"] },
        { name: "Seguir encomenda de abertura", description: "Quando a proposta é enviada, lembra o comercial de confirmar em 3 dias.", trigger: "opportunity_stage_changed", actions: ["Criar tarefa de seguimento a 3 dias"] },
        { name: "Cliente sem resposta", description: "Lead sem resposta passa a uma tarefa de reativação por WhatsApp.", trigger: "lead_no_response", actions: ["Criar tarefa de WhatsApp"] },
      ],
      dashboardKPIs: [
        { name: "Novos clientes ativos", metric: "opportunities_won", priority: "high" },
        { name: "Valor médio da primeira encomenda", metric: "avg_deal_value", priority: "medium" },
      ],
      explanations: {
        pipeline: "Do primeiro contacto à primeira encomenda faturada.",
        customFields: "Tipo de profissional, zona, frequência e condições de pagamento.",
        forms: "Um formulário para profissionais que querem revender ou usar a marca.",
        automations: "Contacto no próprio dia e seguimento da encomenda de abertura.",
        general: "Montado para quem distribui marcas a profissionais: o comercial vê quem contactar e quem deixou de encomendar.",
      },
    },
  },
  {
    id: "formacao",
    label: "Formação e eventos",
    icon: "🎓",
    activityProfile: "formacao_educacao",
    segment: "smb_traditional",
    config: {
      pipeline: {
        name: "Inscrições",
        stages: stages([
          ["Interessado", "Pediu informação sobre a formação", C.slate],
          ["Informação enviada", "Recebeu programa, datas e preço", C.blue],
          ["Pré-inscrito", "Reservou lugar, falta pagamento", C.amber],
          ["Inscrito e pago", "Lugar confirmado", C.green],
          ["Não avançou", "Desistiu ou fica para a próxima turma", C.red],
        ]),
      },
      customFields: {
        leads: [
          { name: "Formação de interesse", field_type: "text", required: true, reason: "Saber para que turma encaminhar." },
          { name: "Como soube", field_type: "select", required: false, options: ["Instagram", "Facebook", "LinkedIn", "Recomendação", "Google", "Outro"], reason: "Medir que canal enche turmas." },
        ],
        contacts: [],
        companies: [],
        opportunities: [
          { name: "Turma", field_type: "text", required: false, reason: "Ligar a inscrição à turma." },
          { name: "Data de início", field_type: "date", required: false, reason: "Prazo para fechar a inscrição." },
        ],
      },
      forms: [contactForm("Pedido de informação sobre formação", [
        { name: "Formação de interesse", type: "text", required: true },
      ])],
      automations: [
        { name: "Enviar informação da formação", description: "Cria tarefa para enviar programa, datas e preço logo após o pedido.", trigger: "lead_created", actions: ["Criar tarefa de envio de informação"] },
        { name: "Lembrar pagamento da pré-inscrição", description: "Quando passa a pré-inscrito, lembra o pagamento em 2 dias.", trigger: "opportunity_stage_changed", actions: ["Criar tarefa de lembrete de pagamento"] },
        { name: "Interessado sem resposta", description: "Sem resposta, propõe a próxima turma por WhatsApp.", trigger: "lead_no_response", actions: ["Criar tarefa de WhatsApp"] },
      ],
      dashboardKPIs: [
        { name: "Inscrições pagas", metric: "opportunities_won", priority: "high" },
        { name: "Taxa de conversão de pedidos", metric: "conversion_rate", priority: "high" },
      ],
      explanations: {
        pipeline: "Do pedido de informação à inscrição paga.",
        customFields: "Formação de interesse, origem, turma e data de início.",
        forms: "Um formulário de pedido de informação.",
        automations: "Envio de informação, lembrete de pagamento e recuperação para a próxima turma.",
        general: "Montado para quem vende formações e eventos: cada pedido tem resposta e cada pré-inscrição é cobrada.",
      },
    },
  },
  {
    id: "avencas",
    label: "Subscrições e avenças",
    icon: "🔄",
    activityProfile: "avencas_contratos",
    segment: "smb_traditional",
    config: {
      pipeline: {
        name: "Novas avenças",
        stages: stages([
          ["Contacto", "Potencial cliente identificado", C.slate],
          ["Reunião", "Diagnóstico das necessidades", C.blue],
          ["Proposta enviada", "Proposta de avença enviada", C.amber],
          ["Avença ativa", "Contrato assinado e primeira fatura emitida", C.green],
          ["Perdido", "Não avançou", C.red],
        ]),
      },
      customFields: {
        leads: [
          { name: "Serviço pretendido", field_type: "text", required: false, reason: "Preparar a proposta certa." },
        ],
        contacts: [],
        companies: [
          { name: "Valor mensal da avença", field_type: "number", required: false, reason: "Somar a receita recorrente." },
          { name: "Dia de faturação", field_type: "number", required: false, reason: "Emitir a fatura sempre no mesmo dia." },
        ],
        opportunities: [
          { name: "Duração do contrato (meses)", field_type: "number", required: false, reason: "Saber quando renovar." },
        ],
      },
      forms: [contactForm("Pedido de proposta", [
        { name: "Empresa", type: "text", required: false },
        { name: "Serviço pretendido", type: "textarea", required: false },
      ])],
      automations: [
        { name: "Marcar reunião", description: "Novo contacto gera tarefa para marcar reunião de diagnóstico.", trigger: "lead_created", actions: ["Criar tarefa de marcação"] },
        { name: "Seguir proposta", description: "Proposta enviada gera seguimento a 3 e a 7 dias.", trigger: "opportunity_stage_changed", actions: ["Criar tarefa de seguimento a 3 dias", "Criar tarefa de seguimento a 7 dias"] },
        { name: "Preparar renovação", description: "Avisa 30 dias antes do fim do contrato.", trigger: "scheduled_time", actions: ["Criar tarefa de renovação"] },
      ],
      dashboardKPIs: [
        { name: "Receita mensal recorrente", metric: "mrr", priority: "high" },
        { name: "Avenças ganhas", metric: "opportunities_won", priority: "medium" },
      ],
      explanations: {
        pipeline: "Do contacto à avença ativa.",
        customFields: "Valor mensal, dia de faturação e duração do contrato.",
        forms: "Um formulário de pedido de proposta.",
        automations: "Reunião, seguimento da proposta e aviso de renovação.",
        general: "Montado para quem vive de avenças: cada proposta é seguida e cada renovação é preparada a tempo. Os contratos e a cobrança ficam em Renovações.",
      },
    },
  },
  {
    id: "consultores",
    label: "Equipa de consultores",
    icon: "🤝",
    activityProfile: "servicos_profissionais",
    segment: "smb_traditional",
    config: {
      pipeline: {
        name: "Vendas da equipa",
        stages: stages([
          ["Lead nova", "Chegou e ainda não foi contactada", C.slate],
          ["Contactada", "Primeiro contacto feito", C.blue],
          ["Reunião marcada", "Reunião ou chamada agendada", C.indigo],
          ["Proposta", "Proposta ou simulação entregue", C.amber],
          ["Fechado", "Venda feita", C.green],
          ["Perdido", "Não avançou", C.red],
        ]),
      },
      customFields: {
        leads: [
          { name: "Produto de interesse", field_type: "text", required: false, reason: "Encaminhar ao consultor certo." },
          { name: "Origem", field_type: "select", required: false, options: ["Anúncio", "Recomendação", "Instagram", "Site", "Evento", "Outro"], reason: "Medir que origem vende." },
        ],
        contacts: [],
        companies: [],
        opportunities: [
          { name: "Consultor", field_type: "text", required: false, reason: "Ranking e comissões por consultor." },
        ],
      },
      forms: [contactForm("Quero ser contactado", [
        { name: "Produto de interesse", type: "text", required: false },
      ])],
      automations: [
        { name: "Contacto em 5 minutos", description: "Lead nova gera tarefa urgente para o consultor de serviço.", trigger: "lead_created", actions: ["Atribuir por rotação", "Criar tarefa urgente"] },
        { name: "Lead sem resposta", description: "Sem resposta, cria nova tentativa no dia seguinte.", trigger: "lead_no_response", actions: ["Criar tarefa de nova tentativa"] },
        { name: "Seguir proposta", description: "Proposta entregue gera seguimento a 2 dias.", trigger: "opportunity_stage_changed", actions: ["Criar tarefa de seguimento a 2 dias"] },
      ],
      dashboardKPIs: [
        { name: "Tempo até ao primeiro contacto", metric: "response_time", priority: "high" },
        { name: "Vendas por consultor", metric: "opportunities_won", priority: "high" },
      ],
      explanations: {
        pipeline: "Da lead nova à venda fechada.",
        customFields: "Produto de interesse, origem e consultor.",
        forms: "Um formulário de pedido de contacto.",
        automations: "Contacto rápido, novas tentativas e seguimento da proposta.",
        general: "Montado para equipas de consultores: nenhuma lead fica sem resposta e cada consultor vê o seu funil.",
      },
    },
  },
  {
    id: "servicos_tecnicos",
    label: "Serviços técnicos com contrato",
    icon: "🛠️",
    activityProfile: "avencas_contratos",
    segment: "smb_traditional",
    config: {
      pipeline: {
        name: "Instalações e contratos",
        stages: stages([
          ["Pedido", "Pedido de orçamento ou de visita", C.slate],
          ["Visita técnica", "Levantamento no local", C.blue],
          ["Orçamento enviado", "Orçamento de instalação e manutenção", C.amber],
          ["Adjudicado", "Cliente aceitou", C.indigo],
          ["Instalado com contrato", "Instalação feita e contrato de manutenção ativo", C.green],
          ["Perdido", "Não avançou", C.red],
        ]),
      },
      customFields: {
        leads: [
          { name: "Tipo de serviço", field_type: "select", required: false, options: ["Segurança eletrónica", "AVAC", "Solar", "Elevadores", "Extintores", "Outro"], reason: "Encaminhar ao técnico certo." },
          { name: "Morada da instalação", field_type: "text", required: false, reason: "Planear a visita." },
        ],
        contacts: [],
        companies: [
          { name: "Data da próxima manutenção", field_type: "date", required: false, reason: "Não falhar visitas preventivas." },
        ],
        opportunities: [
          { name: "Valor anual da manutenção", field_type: "number", required: false, reason: "Somar receita de contratos." },
        ],
      },
      forms: [contactForm("Pedido de orçamento ou visita", [
        { name: "Tipo de serviço", type: "select", required: false, options: ["Segurança eletrónica", "AVAC", "Solar", "Elevadores", "Extintores", "Outro"] },
        { name: "Morada", type: "text", required: false },
      ])],
      automations: [
        { name: "Marcar visita técnica", description: "Pedido novo gera tarefa para marcar visita.", trigger: "lead_created", actions: ["Criar tarefa de marcação de visita"] },
        { name: "Seguir orçamento", description: "Orçamento enviado gera seguimento a 3 dias.", trigger: "opportunity_stage_changed", actions: ["Criar tarefa de seguimento a 3 dias"] },
        { name: "Avisar manutenção", description: "Avisa antes da data da próxima manutenção.", trigger: "scheduled_time", actions: ["Criar tarefa de agendamento de manutenção"] },
      ],
      dashboardKPIs: [
        { name: "Contratos de manutenção ativos", metric: "opportunities_won", priority: "high" },
        { name: "Orçamentos por seguir", metric: "open_opportunities", priority: "medium" },
      ],
      explanations: {
        pipeline: "Do pedido à instalação com contrato de manutenção.",
        customFields: "Tipo de serviço, morada, próxima manutenção e valor anual.",
        forms: "Um formulário de pedido de orçamento ou visita.",
        automations: "Visita, seguimento do orçamento e aviso de manutenção.",
        general: "Montado para quem instala e mantém equipamentos: cada orçamento é seguido e cada contrato tem a próxima visita marcada.",
      },
    },
  },
  {
    id: "orcamentos_obras",
    label: "Orçamentos e obras",
    icon: "🏗️",
    activityProfile: "servicos_profissionais",
    segment: "smb_traditional",
    config: {
      pipeline: {
        name: "Orçamentos",
        stages: stages([
          ["Pedido", "Pedido de orçamento recebido", C.slate],
          ["Visita ou medição", "Levantamento no local", C.blue],
          ["Orçamento enviado", "Orçamento entregue ao cliente", C.amber],
          ["Aceite", "Cliente aceitou e pagou o adiantamento", C.green],
          ["Perdido", "Não avançou", C.red],
        ]),
      },
      customFields: {
        leads: [
          { name: "Tipo de trabalho", field_type: "text", required: false, reason: "Preparar a visita." },
          { name: "Localidade", field_type: "text", required: false, reason: "Planear deslocações." },
        ],
        contacts: [],
        companies: [],
        opportunities: [
          { name: "Data prevista de início", field_type: "date", required: false, reason: "Planear a equipa." },
          { name: "Adiantamento recebido", field_type: "boolean", required: false, reason: "Só arrancar com adiantamento." },
        ],
      },
      forms: [contactForm("Pedido de orçamento", [
        { name: "Tipo de trabalho", type: "textarea", required: false },
        { name: "Localidade", type: "text", required: false },
      ])],
      automations: [
        { name: "Responder ao pedido", description: "Pedido novo gera tarefa para ligar no próprio dia.", trigger: "lead_created", actions: ["Criar tarefa de chamada"] },
        { name: "Seguir orçamento", description: "Orçamento enviado gera seguimento a 2 e a 7 dias.", trigger: "opportunity_stage_changed", actions: ["Criar tarefa de seguimento a 2 dias", "Criar tarefa de seguimento a 7 dias"] },
        { name: "Pedido sem resposta", description: "Sem resposta, nova tentativa por WhatsApp.", trigger: "lead_no_response", actions: ["Criar tarefa de WhatsApp"] },
      ],
      dashboardKPIs: [
        { name: "Orçamentos aceites", metric: "opportunities_won", priority: "high" },
        { name: "Taxa de aceitação", metric: "conversion_rate", priority: "high" },
      ],
      explanations: {
        pipeline: "Do pedido ao orçamento aceite.",
        customFields: "Tipo de trabalho, localidade, data de início e adiantamento.",
        forms: "Um formulário de pedido de orçamento.",
        automations: "Resposta no próprio dia e seguimento de cada orçamento.",
        general: "Montado para quem vive de orçamentos: nenhum orçamento fica esquecido.",
      },
    },
  },
];

/** Gatilhos aceites por `automation_suggestions.trigger_type` usados nos pacotes. */
export const STARTER_PACK_TRIGGERS = [
  "lead_created",
  "opportunity_stage_changed",
  "lead_no_response",
  "scheduled_time",
] as const;

/**
 * Encontra o pacote pelo id (`?modelo=distribuicao`) ou pelo texto guardado em
 * `workspace_onboarding.business_type` (o rótulo escolhido no formulário).
 */
export function getStarterPack(value: string | undefined | null): StarterPack | undefined {
  const v = (value ?? "").trim().toLowerCase();
  if (!v) return undefined;
  return STARTER_PACKS.find((p) => p.id === v || p.label.toLowerCase() === v);
}
