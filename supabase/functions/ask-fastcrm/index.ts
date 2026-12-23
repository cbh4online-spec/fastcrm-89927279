import { logAIUsage } from '../_shared/ai-instrumentation.ts';
import { aiGate } from '../_shared/ai-gate.ts';
import { createClient } from "@supabase/supabase-js";
import { authorizeRequest, denyResponse } from "../_shared/authz.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-workspace-id, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function differenceInDays(a: Date, b: Date): number {
  return Math.floor((a.getTime() - b.getTime()) / 86400000);
}

// --- Strict Contract Types ---
interface AskResponse {
  version: "1.0";
  routed_via: "deterministic" | "llm";
  confidence: number;
  intent: string;
  object_type: "deals" | "contacts" | "companies";
  query: {
    filters: { field: string; op: string; value: any }[];
    sort: { field: string; dir: "asc" | "desc" }[];
    limit: number;
  };
  answer: {
    headline: string;
    subtext?: string;
  };
  actions_available: string[];
  items: any[];
  actions: any[];
  metric?: any;
  suggestion?: any;
  did_you_mean?: string[];
}

// --- Guardrails ---
const ALLOWED_FIELDS: Record<string, string[]> = {
  deals: ["health_score", "health_label", "last_activity_days", "has_next_step", "stage", "stage_days", "amount", "close_date", "owner_id", "created_at", "updated_at"],
  contacts: ["name", "email", "updated_at", "company_id"],
  companies: ["name", "updated_at"],
};
const ALLOWED_OPS = ["=", "!=", ">", ">=", "<", "<=", "in", "between", "contains"];
const ALLOWED_SORT_FIELDS = ["health_score", "amount", "close_date", "last_activity_days", "stage_days", "updated_at"];

const ACTIONS_ENUM = {
  CREATE_TASKS_BULK: "CREATE_TASKS_BULK",
  SAVE_VIEW: "SAVE_VIEW",
  ASSIGN_OWNER_BULK: "ASSIGN_OWNER_BULK",
  MOVE_STAGE_BULK: "MOVE_STAGE_BULK",
  CREATE_AUTOMATION_FROM_TEMPLATE: "CREATE_AUTOMATION_FROM_TEMPLATE",
  NAVIGATE: "NAVIGATE",
  SEND_FOLLOWUP: "SEND_FOLLOWUP",
  OPEN_FILTERED_VIEW: "OPEN_FILTERED_VIEW",
} as const;

const DID_YOU_MEAN_DEFAULTS = ["Deals em risco", "Sem atividade", "A fechar este mês", "Resumo do pipeline", "Deals de alto valor", "Sem próximo passo"];

// --- buildResponse helper: enforces strict contract ---
function buildResponse(
  intent: string,
  objectType: "deals" | "contacts" | "companies",
  query: { filters: any[]; sort: any[]; limit: number },
  routedVia: "deterministic" | "llm",
  confidence: number,
  handlerResult: {
    headline: string;
    subtext?: string;
    items?: any[];
    actions?: any[];
    actions_available?: string[];
    metric?: any;
    suggestion?: any;
    did_you_mean?: string[];
  }
): AskResponse {
  return {
    version: "1.0",
    routed_via: routedVia,
    confidence: Math.round(confidence * 100) / 100,
    intent,
    object_type: objectType,
    query: {
      filters: query.filters,
      sort: query.sort,
      limit: Math.max(1, Math.min(100, query.limit || 25)),
    },
    answer: {
      headline: (handlerResult.headline || "").slice(0, 80),
      ...(handlerResult.subtext ? { subtext: handlerResult.subtext.slice(0, 500) } : {}),
    },
    actions_available: handlerResult.actions_available || [],
    items: handlerResult.items || [],
    actions: handlerResult.actions || [],
    ...(handlerResult.metric ? { metric: handlerResult.metric } : {}),
    ...(handlerResult.suggestion ? { suggestion: handlerResult.suggestion } : {}),
    ...(handlerResult.did_you_mean ? { did_you_mean: handlerResult.did_you_mean } : {}),
  };
}

// --- Keyword fast-path with additive confidence scoring ---
interface KeywordMatch {
  intent: string;
  days: number;
  confidence: number;
}

const PRIMARY_KEYWORDS = [
  "risk", "at risk", "em risco",
  "forecast", "previsão",
  "closing", "este mês", "this month",
  "no activity", "sem atividade", "inactive",
  "stuck", "preso",
  "high value", "alto valor",
  "no next step", "sem próximo passo",
  "pipeline", "bottleneck", "gargalo",
];

const KEYWORD_MAP: Record<string, string> = {
  "at risk": "deals_at_risk",
  "em risco": "deals_at_risk",
  "risco": "deals_at_risk",
  "inactive": "deals_inactive",
  "no activity": "deals_inactive",
  "sem atividade": "deals_inactive",
  "sem actividade": "deals_inactive",
  "atividade recente": "deals_inactive",
  "actividade recente": "deals_inactive",
  "closing": "closing_soon",
  "this month": "closing_soon",
  "este mês": "closing_soon",
  "acelerar fecho": "closing_soon",
  "acelerar": "closing_soon",
  "fechar mais rápido": "closing_soon",
  "forecast": "forecast_summary",
  "forecast risk": "forecast_risk",
  "blocking forecast": "forecast_risk",
  "forecast slipping": "forecast_risk",
  "previsão": "forecast_summary",
  "receita prevista": "forecast_summary",
  "quanto vou faturar": "forecast_summary",
  "pipeline": "pipeline_summary",
  "pipeline health": "pipeline_summary",
  "pipeline summary": "pipeline_summary",
  "estado do pipeline": "pipeline_summary",
  "como está o pipeline": "pipeline_summary",
  "which pipeline": "pipeline_comparison",
  "pipeline comparison": "pipeline_comparison",
  "riskier pipeline": "pipeline_comparison",
  "riskiest pipeline": "pipeline_comparison",
  "pipeline risco": "pipeline_comparison",
  "comparar pipelines": "pipeline_comparison",
  "revenue concentrated": "pipeline_comparison",
  "receita concentrada": "pipeline_comparison",
  "pipeline slowing": "pipeline_comparison",
  "pipeline mais lento": "pipeline_comparison",
  "bottleneck": "stage_bottleneck",
  "gargalo": "stage_bottleneck",
  "stuck": "deals_stuck_in_stage",
  "preso": "deals_stuck_in_stage",
  "parado": "deals_stuck_in_stage",
  "parados": "deals_stuck_in_stage",
  "estagnado": "deals_stuck_in_stage",
  "no next step": "deals_no_next_step",
  "sem próximo passo": "deals_no_next_step",
  "próximos passos": "deals_no_next_step",
  "próximo passo": "deals_no_next_step",
  "next step": "deals_no_next_step",
  "next action": "deals_no_next_step",
  "o que devo fazer": "deals_no_next_step",
  "high value": "high_value_deals",
  "alto valor": "high_value_deals",
  "maior valor": "high_value_deals",
  "maiores deals": "high_value_deals",
  "melhor deal": "high_value_deals",
  "melhor cliente": "high_value_deals",
  "melhor oportunidade": "high_value_deals",
  "overdue": "overdue_invoices",
  "vencida": "overdue_invoices",
  "faturas em atraso": "overdue_invoices",
  "approval": "pending_approvals",
  "aprovação": "pending_approvals",
  "contacts inactive": "contacts_inactive",
  "contactos inativos": "contacts_inactive",
  "contactos sem atividade": "contacts_inactive",
  // Leads inactive
  "leads sem resposta": "leads_inactive",
  "leads inativos": "leads_inactive",
  "leads sem atividade": "leads_inactive",
  "leads parados": "leads_inactive",
  "leads inactivos": "leads_inactive",
  "inactive leads": "leads_inactive",
  "leads without response": "leads_inactive",
  // Automation intent keywords
  "remind me": "create_automation_rule",
  "alert me": "create_automation_rule",
  "auto-assign": "create_automation_rule",
  "notify me when": "create_automation_rule",
  "notify me if": "create_automation_rule",
  "create follow-up when": "create_automation_rule",
  "create task when": "create_automation_rule",
  "avisar-me": "create_automation_rule",
  "lembrar-me": "create_automation_rule",
  // Multi-object automation keywords
  "invoice overdue": "create_automation_rule",
  "overdue alert": "create_automation_rule",
  "due date approaching": "create_automation_rule",
  "fatura vencida": "create_automation_rule",
  "contact created": "create_automation_rule",
  "contact no reply": "create_automation_rule",
  "contacto criado": "create_automation_rule",
  "new contact": "create_automation_rule",
  "novo contacto": "create_automation_rule",
  // Daily priorities
  "prioridades": "daily_priorities",
  "prioridades do dia": "daily_priorities",
  "o que devo fazer hoje": "daily_priorities",
  "o que tenho para hoje": "daily_priorities",
  "agenda do dia": "daily_priorities",
  "tarefas do dia": "daily_priorities",
  // Kernel decisions
  "decisões pendentes": "kernel_decisions",
  "decisões kernel": "kernel_decisions",
  "decisões": "kernel_decisions",
  "kernel decisions": "kernel_decisions",
  // Kernel live feed
  "atividade recente": "kernel_live_feed",
  "live feed": "kernel_live_feed",
  "feed": "kernel_live_feed",
  "últimos eventos": "kernel_live_feed",
  // Drift overview
  "drift": "drift_overview",
  "contexto desatualizado": "drift_overview",
  "desatualizado": "drift_overview",
  "drift score": "drift_overview",
  // Lead drop analysis
  "queda de leads": "lead_drop_analysis",
  "porque caíram os leads": "lead_drop_analysis",
  "menos leads": "lead_drop_analysis",
  "lead drop": "lead_drop_analysis",
  "entrada de leads": "lead_drop_analysis",
  // Goal / target setting
  "meta de receita": "set_target",
  "meta receita": "set_target",
  "objetivo receita": "set_target",
  "definir meta": "set_target",
  "alterar meta": "set_target",
  "mudar meta": "set_target",
  "meta de reuniões": "set_target",
  "meta reuniões": "set_target",
  "meta de deals": "set_target",
  "meta deals": "set_target",
  "meta de pipeline": "set_target",
  "meta pipeline": "set_target",
  "quero fechar": "set_target",
  "objetivo:": "set_target",
  "minha meta": "set_target",
  // View current goals
  "metas actuais": "view_targets",
  "metas atuais": "view_targets",
  "quais são as metas": "view_targets",
  "ver metas": "view_targets",
  "objetivos actuais": "view_targets",
  "objetivos atuais": "view_targets",
  // CEO copilot
  "ceo copilot": "ceo_summary",
  "resumo executivo completo": "ceo_summary",
  "visão global": "ceo_summary",
  "executive summary": "ceo_summary",
  // Revenue radar
  "revenue radar": "revenue_radar",
  "estado da receita": "revenue_radar",
  // Flight control
  "flight control": "flight_control",
  "saúde do negócio": "flight_control",
};

const EXACT_PHRASES: Record<string, string> = {
  "deals at risk": "deals_at_risk",
  "deals em risco": "deals_at_risk",
  "quais estão em risco": "deals_at_risk",
  "deals em perigo": "deals_at_risk",
  "no activity": "deals_inactive",
  "sem atividade": "deals_inactive",
  "sem actividade": "deals_inactive",
  "closing this month": "closing_soon",
  "a fechar este mês": "closing_soon",
  "acelerar fecho": "closing_soon",
  "como acelerar o fecho": "closing_soon",
  "pipeline summary": "pipeline_summary",
  "pipeline health": "pipeline_summary",
  "pipeline health summary": "pipeline_summary",
  "resumo pipeline": "pipeline_summary",
  "como está o pipeline": "pipeline_summary",
  "estado do pipeline": "pipeline_summary",
  "which pipeline is riskier": "pipeline_comparison",
  "which pipeline has highest confidence": "pipeline_comparison",
  "where is revenue concentrated": "pipeline_comparison",
  "pipeline comparison": "pipeline_comparison",
  "compare pipelines": "pipeline_comparison",
  "comparar pipelines": "pipeline_comparison",
  "forecast": "forecast_summary",
  "previsão de receita": "forecast_summary",
  "quanto vou faturar": "forecast_summary",
  "receita prevista": "forecast_summary",
  "forecast risk": "forecast_risk",
  "what's blocking my forecast": "forecast_risk",
  "why is my forecast slipping": "forecast_risk",
  "stage bottleneck": "stage_bottleneck",
  "gargalo de estágio": "stage_bottleneck",
  "no next step": "deals_no_next_step",
  "sem próximo passo": "deals_no_next_step",
  "próximos passos": "deals_no_next_step",
  "o que devo fazer": "deals_no_next_step",
  "o que posso fazer": "deals_no_next_step",
  "high value deals": "high_value_deals",
  "deals alto valor": "high_value_deals",
  "melhor cliente": "high_value_deals",
  "melhores deals": "high_value_deals",
  "maiores oportunidades": "high_value_deals",
  "overdue invoices": "overdue_invoices",
  "faturas vencidas": "overdue_invoices",
  "faturas em atraso": "overdue_invoices",
  "deals stuck": "deals_stuck_in_stage",
  "deals stuck in stage": "deals_stuck_in_stage",
  "deals parados": "deals_stuck_in_stage",
  "deals estagnados": "deals_stuck_in_stage",
  "inactive contacts": "contacts_inactive",
  "contactos inativos": "contacts_inactive",
  "contactos sem atividade": "contacts_inactive",
  // Leads inactive
  "leads sem resposta": "leads_inactive",
  "leads inativos": "leads_inactive",
  "leads sem atividade": "leads_inactive",
  "leads parados": "leads_inactive",
  "inactive leads": "leads_inactive",
  // Daily priorities
  "o que devo fazer hoje": "daily_priorities",
  "o que tenho para hoje": "daily_priorities",
  "prioridades do dia": "daily_priorities",
  "quais são as prioridades": "daily_priorities",
  // Kernel decisions
  "decisões pendentes": "kernel_decisions",
  "decisões do kernel": "kernel_decisions",
  "quais decisões": "kernel_decisions",
  // Kernel live feed
  "atividade recente do sistema": "kernel_live_feed",
  "live feed": "kernel_live_feed",
  "últimos eventos": "kernel_live_feed",
  // Drift overview
  "contexto desatualizado": "drift_overview",
  "qual o drift": "drift_overview",
  "drift overview": "drift_overview",
  // Lead drop
  "porque caíram os leads": "lead_drop_analysis",
  "queda de leads": "lead_drop_analysis",
  "menos leads esta semana": "lead_drop_analysis",
  // Goal/target setting
  "definir meta": "set_target",
  "quero definir uma meta": "set_target",
  "alterar meta": "set_target",
  "meta de receita": "set_target",
  // View targets
  "quais são as metas": "view_targets",
  "ver metas": "view_targets",
  "metas actuais": "view_targets",
  "metas atuais": "view_targets",
  // CEO
  "ceo copilot": "ceo_summary",
  "resumo executivo completo": "ceo_summary",
  // Revenue
  "revenue radar": "revenue_radar",
  "estado da receita": "revenue_radar",
  // Flight
  "flight control": "flight_control",
  "saúde do negócio": "flight_control",
};

function classifyByKeyword(question: string): KeywordMatch | null {
  const lower = question.toLowerCase().trim();
  const daysMatch = lower.match(/(\d+)\s*d(?:ays|ias)?/);
  const hasParameter = !!(daysMatch || /this month|este mês|next month|próximo mês/.test(lower));

  // 1. Exact phrases → 0.95
  for (const [phrase, intent] of Object.entries(EXACT_PHRASES)) {
    if (lower === phrase || lower === phrase + "?" || lower === phrase + ".") {
      const days = daysMatch ? parseInt(daysMatch[1]) : (intent === "closing_soon" ? 30 : 14);
      return { intent, days, confidence: 0.95 };
    }
  }

  // 2. Keyword partial matches with additive confidence
  const matches: { intent: string; keyword: string }[] = [];
  for (const [keyword, intent] of Object.entries(KEYWORD_MAP)) {
    if (lower.includes(keyword)) {
      matches.push({ intent, keyword });
    }
  }

  if (matches.length === 0) return null;

  const uniqueIntents = new Set(matches.map(m => m.intent));
  
  // Automation intent always needs LLM extraction — cap confidence at 0.60
  if (uniqueIntents.has("create_automation_rule")) {
    const days = daysMatch ? parseInt(daysMatch[1]) : 14;
    return { intent: "create_automation_rule", days, confidence: 0.60 };
  }

  if (uniqueIntents.size > 1) {
    const first = matches[0];
    const days = daysMatch ? parseInt(daysMatch[1]) : (first.intent === "closing_soon" ? 30 : 14);
    return { intent: first.intent, days, confidence: 0.50 };
  }

  // Additive: base 0.5 + 0.2 (primary keyword) + 0.2 (parameter)
  let conf = 0.50;
  const hasPrimary = PRIMARY_KEYWORDS.some(pk => lower.includes(pk));
  if (hasPrimary) conf += 0.20;
  if (hasParameter) conf += 0.20;

  const match = matches[0];
  const days = daysMatch ? parseInt(daysMatch[1]) : (match.intent === "closing_soon" ? 30 : 14);
  return { intent: match.intent, days, confidence: Math.min(conf, 0.90) };
}

// --- Structured query builder ---
interface StructuredQuery {
  intent: string;
  object_type: "deals" | "contacts" | "companies";
  filters: { field: string; op: string; value: any }[];
  sort: { field: string; dir: "asc" | "desc" }[];
  limit: number;
}

function buildStructuredQuery(intent: string, days: number): StructuredQuery {
  const base: StructuredQuery = { intent, object_type: "deals", filters: [], sort: [], limit: 25 };

  switch (intent) {
    case "deals_at_risk":
      return { ...base, filters: [{ field: "health_label", op: "=", value: "AT_RISK" }], sort: [{ field: "health_score", dir: "asc" }] };
    case "deals_inactive":
      return { ...base, filters: [{ field: "last_activity_days", op: ">", value: days }], sort: [{ field: "last_activity_days", dir: "desc" }] };
    case "closing_soon":
      return { ...base, filters: [{ field: "close_date", op: "between", value: { start: "now", end: `+${days}d` } }], sort: [{ field: "close_date", dir: "asc" }] };
    case "forecast_summary":
      return { ...base, filters: [], sort: [] };
    case "forecast_risk":
      return { ...base, filters: [{ field: "health_label", op: "!=", value: "HEALTHY" }, { field: "close_date", op: "between", value: { start: "now", end: "+90d" } }], sort: [{ field: "health_score", dir: "asc" }] };
    case "pipeline_summary":
      return { ...base, filters: [], sort: [{ field: "amount", dir: "desc" }] };
    case "pipeline_comparison":
      return { ...base, filters: [], sort: [{ field: "amount", dir: "desc" }] };
    case "contacts_inactive":
      return { ...base, object_type: "contacts", filters: [{ field: "updated_at", op: "<", value: `${days}_days_ago` }], sort: [{ field: "updated_at", dir: "asc" }] };
    case "leads_inactive":
      return { ...base, object_type: "contacts", filters: [{ field: "updated_at", op: "<", value: `${days}_days_ago` }], sort: [{ field: "updated_at", dir: "asc" }] };
    case "stage_bottleneck":
      return { ...base, filters: [{ field: "stage_days", op: ">", value: 14 }], sort: [{ field: "stage_days", dir: "desc" }] };
    case "deals_no_next_step":
      return { ...base, filters: [{ field: "has_next_step", op: "=", value: false }], sort: [{ field: "amount", dir: "desc" }] };
    case "deals_stuck_in_stage":
      return { ...base, filters: [{ field: "stage_days", op: ">", value: 14 }], sort: [{ field: "stage_days", dir: "desc" }] };
    case "high_value_deals":
      return { ...base, filters: [], sort: [{ field: "amount", dir: "desc" }], limit: 10 };
    default:
      return base;
  }
}

// --- LLM tool definition ---
const INTENT_TOOLS = [
  {
    type: "function" as const,
    function: {
      name: "classify_revenue_question",
      description:
        "Classify a user question about their CRM/revenue data into a structured intent with parameters.",
      parameters: {
        type: "object",
        properties: {
          intent: {
            type: "string",
           enum: [
              "deals_at_risk",
              "deals_inactive",
              "closing_soon",
              "forecast_summary",
              "forecast_risk",
              "pipeline_summary",
              "pipeline_comparison",
              "contacts_inactive",
              "leads_inactive",
              "stage_bottleneck",
              "deals_no_next_step",
              "deals_stuck_in_stage",
              "high_value_deals",
              "overdue_invoices",
              "pending_approvals",
              "daily_priorities",
              "kernel_decisions",
              "kernel_live_feed",
              "drift_overview",
              "lead_drop_analysis",
            ],
            description: "The classified intent of the question.",
          },
          days: {
            type: "number",
            description:
              "Number of days parameter if applicable (e.g. inactive days, closing window). Default 14 for inactive, 30 for closing.",
          },
          object_type: {
            type: "string",
            enum: ["deals", "contacts", "companies"],
            description: "The primary object type being queried. Default 'deals'.",
          },
          filters: {
            type: "array",
            description: "Optional structured filters using allowed fields and operators.",
            items: {
              type: "object",
              properties: {
                field: { type: "string", enum: ALLOWED_FIELDS.deals },
                op: { type: "string", enum: ALLOWED_OPS },
                value: {},
              },
              required: ["field", "op", "value"],
            },
          },
          sort: {
            type: "array",
            description: "Optional sort configuration.",
            items: {
              type: "object",
              properties: {
                field: { type: "string", enum: ALLOWED_SORT_FIELDS },
                dir: { type: "string", enum: ["asc", "desc"] },
              },
              required: ["field", "dir"],
            },
          },
          limit: {
            type: "number",
            description: "Max items to return. Default 25, max 100.",
          },
        },
        required: ["intent"],
        additionalProperties: false,
      },
    },
  },
];

// --- Validate LLM output against whitelist ---
function validateLLMFilters(
  filters: { field: string; op: string; value: any }[] | undefined,
  objectType: string
): boolean {
  if (!filters || filters.length === 0) return true;
  const allowedFields = ALLOWED_FIELDS[objectType] || [];
  return filters.every(
    (f) => allowedFields.includes(f.field) && ALLOWED_OPS.includes(f.op)
  );
}

function validateLLMSort(
  sort: { field: string; dir: string }[] | undefined
): boolean {
  if (!sort || sort.length === 0) return true;
  return sort.every(
    (s) => ALLOWED_SORT_FIELDS.includes(s.field) && ["asc", "desc"].includes(s.dir)
  );
}

// --- Actions available per intent ---
function getActionsAvailable(intent: string, hasItems: boolean): string[] {
  if (!hasItems) return [];
  const base = [ACTIONS_ENUM.SAVE_VIEW];
  switch (intent) {
    case "deals_at_risk":
    case "deals_inactive":
    case "deals_no_next_step":
      return [ACTIONS_ENUM.CREATE_TASKS_BULK, ACTIONS_ENUM.SEND_FOLLOWUP, ...base, ACTIONS_ENUM.ASSIGN_OWNER_BULK, ACTIONS_ENUM.OPEN_FILTERED_VIEW];
    case "deals_stuck_in_stage":
    case "stage_bottleneck":
      return [ACTIONS_ENUM.MOVE_STAGE_BULK, ACTIONS_ENUM.CREATE_TASKS_BULK, ACTIONS_ENUM.SEND_FOLLOWUP, ...base, ACTIONS_ENUM.CREATE_AUTOMATION_FROM_TEMPLATE, ACTIONS_ENUM.OPEN_FILTERED_VIEW];
    case "high_value_deals":
      return [...base, ACTIONS_ENUM.ASSIGN_OWNER_BULK, ACTIONS_ENUM.OPEN_FILTERED_VIEW];
    case "closing_soon":
    case "forecast_summary":
    case "forecast_risk":
    case "pipeline_summary":
    case "pipeline_comparison":
      return [ACTIONS_ENUM.NAVIGATE, ...base, ACTIONS_ENUM.OPEN_FILTERED_VIEW];
    case "daily_priorities":
      return [ACTIONS_ENUM.CREATE_TASKS_BULK, ACTIONS_ENUM.SEND_FOLLOWUP, ACTIONS_ENUM.NAVIGATE];
    case "leads_inactive":
      return [ACTIONS_ENUM.CREATE_TASKS_BULK, ACTIONS_ENUM.SEND_FOLLOWUP, ACTIONS_ENUM.NAVIGATE, ACTIONS_ENUM.OPEN_FILTERED_VIEW];
    case "kernel_decisions":
    case "kernel_live_feed":
    case "drift_overview":
    case "lead_drop_analysis":
      return [ACTIONS_ENUM.NAVIGATE];
    default:
      return [ACTIONS_ENUM.NAVIGATE];
  }
}

// --- Goal-setting handler ---
async function handleSetTarget(
  question: string,
  workspaceId: string,
  userId: string,
  serviceClient: any
): Promise<AskResponse> {
  // Extract metric type and value using patterns
  const lower = question.toLowerCase();
  let metricType = "revenue";
  let targetValue: number | null = null;

  // Detect metric type
  if (/reuni[õo]|meetings?/i.test(lower)) metricType = "meetings";
  else if (/deals?|oportunidade/i.test(lower)) metricType = "deals_closed";
  else if (/pipeline/i.test(lower)) metricType = "pipeline_generated";
  else if (/leads?/i.test(lower)) metricType = "leads";

  // Extract number
  const numMatch = lower.match(/(\d[\d.,]*)\s*[€$]?/);
  if (numMatch) {
    targetValue = parseFloat(numMatch[1].replace(/\./g, "").replace(",", "."));
  }
  // Also try €X format
  const euroMatch = lower.match(/[€$]\s*(\d[\d.,]*)/);
  if (!targetValue && euroMatch) {
    targetValue = parseFloat(euroMatch[1].replace(/\./g, "").replace(",", "."));
  }

  if (!targetValue || targetValue <= 0) {
    return buildResponse("set_target", "deals", { filters: [], sort: [], limit: 0 }, "deterministic", 0.8, {
      headline: "Não consegui extrair o valor da meta",
      subtext: "Diz algo como: \"Meta de receita 5000€\" ou \"Quero fechar 3 deals esta semana\".",
    });
  }

  // Calculate period (current week)
  const now = new Date();
  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const periodStart = new Date(now);
  periodStart.setDate(now.getDate() + mondayOffset);
  periodStart.setHours(0, 0, 0, 0);
  const periodEnd = new Date(periodStart);
  periodEnd.setDate(periodStart.getDate() + 6);
  periodEnd.setHours(23, 59, 59, 999);

  const startStr = periodStart.toISOString().split("T")[0];
  const endStr = periodEnd.toISOString().split("T")[0];

  // Upsert to performance_targets
  const { error } = await serviceClient
    .from("performance_targets")
    .upsert(
      {
        workspace_id: workspaceId,
        metric_type: metricType,
        target_value: targetValue,
        period_type: "weekly",
        period_start: startStr,
        period_end: endStr,
        created_by: userId,
      },
      { onConflict: "workspace_id,metric_type,period_start" }
    );

  if (error) {
    // If unique constraint doesn't exist, try insert/update separately
    const { data: existing } = await serviceClient
      .from("performance_targets")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("metric_type", metricType)
      .eq("period_start", startStr)
      .maybeSingle();

    if (existing) {
      await serviceClient
        .from("performance_targets")
        .update({ target_value: targetValue })
        .eq("id", existing.id);
    } else {
      await serviceClient
        .from("performance_targets")
        .insert({
          workspace_id: workspaceId,
          metric_type: metricType,
          target_value: targetValue,
          period_type: "weekly",
          period_start: startStr,
          period_end: endStr,
          created_by: userId,
        });
    }
  }

  const metricLabels: Record<string, string> = {
    revenue: "receita",
    meetings: "reuniões",
    deals_closed: "deals fechados",
    pipeline_generated: "pipeline gerado",
    leads: "leads",
  };

  const formattedValue = metricType === "revenue" || metricType === "pipeline_generated"
    ? `${targetValue.toLocaleString("pt-PT")}€`
    : `${targetValue}`;

  return buildResponse("set_target", "deals", { filters: [], sort: [], limit: 0 }, "deterministic", 0.95, {
    headline: `Meta de ${metricLabels[metricType] || metricType} semanal definida: ${formattedValue} ✅`,
    subtext: `Período: ${startStr} a ${endStr}. Podes acompanhar o progresso no Performance Engine ou perguntar-me "como estão as metas".`,
  });
}

// --- View targets handler ---
async function handleViewTargets(
  workspaceId: string,
  serviceClient: any
): Promise<AskResponse> {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const periodStart = new Date(now);
  periodStart.setDate(now.getDate() + mondayOffset);
  periodStart.setHours(0, 0, 0, 0);
  const startStr = periodStart.toISOString().split("T")[0];

  const { data: targets } = await serviceClient
    .from("performance_targets")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("period_start", startStr);

  if (!targets || targets.length === 0) {
    return buildResponse("view_targets", "deals", { filters: [], sort: [], limit: 0 }, "deterministic", 0.9, {
      headline: "Sem metas definidas para esta semana",
      subtext: "Diz algo como: \"Meta de receita 5000€\" ou \"Quero fechar 3 deals\" para definir uma meta.",
    });
  }

  const metricLabels: Record<string, string> = {
    revenue: "💰 Receita",
    meetings: "📅 Reuniões",
    deals_closed: "🤝 Deals Fechados",
    pipeline_generated: "📊 Pipeline Gerado",
    leads: "👥 Leads",
  };

  const lines = targets.map((t: any) => {
    const label = metricLabels[t.metric_type] || t.metric_type;
    const val = t.metric_type === "revenue" || t.metric_type === "pipeline_generated"
      ? `${Number(t.target_value).toLocaleString("pt-PT")}€`
      : `${t.target_value}`;
    return `- ${label}: **${val}**`;
  });

  return buildResponse("view_targets", "deals", { filters: [], sort: [], limit: 0 }, "deterministic", 0.95, {
    headline: `Metas desta semana (${startStr})`,
    subtext: lines.join("\n") + "\n\nPara alterar, diz: \"Meta de receita 8000€\"",
  });
}

// --- Main handler ---
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    // Build claims-compatible object for backward compatibility
    const claimsData = { claims: { sub: userData.user.id, email: userData.user.email } };

    const workspaceId = req.headers.get("X-Workspace-Id");
    if (!workspaceId) {
      return new Response(
        JSON.stringify({ error: "Missing X-Workspace-Id" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // O workspace vem de um cabeçalho: confirmar que o utilizador lhe pertence
    // antes de gastar quota de IA ou consultar dados com a service role.
    const authz = await authorizeRequest(
      createClient(supabaseUrl, serviceKey),
      req,
      workspaceId,
      "crm.read",
    );
    if (!authz.ok) return denyResponse(authz, corsHeaders);

    const body = await req.json();

    // AI Gate check
    const _gateWsId = typeof workspaceId !== 'undefined' ? workspaceId : (typeof workspace_id !== 'undefined' ? workspace_id : null);
    if (_gateWsId) {
      const gate = await aiGate(_gateWsId, 'heavy', 'ask-fastcrm');
      if (!gate.allowed) {
        return new Response(JSON.stringify({ error: 'quota_exceeded', upgrade_required: true }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const { question, conversation_history, conversation_context, crm_summary } = body;
    if (!question || typeof question !== "string") {
      return new Response(
        JSON.stringify({ error: "Missing question field" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const serviceClient = createClient(supabaseUrl, serviceKey);

    // --- Hybrid: Try deterministic first, fallback to LLM ---
    let intent: string;
    let days: number;
    let confidence: number;
    let routedVia: "deterministic" | "llm";

    const keywordResult = classifyByKeyword(question);

    // --- Automation intent: always route to LLM for structured extraction ---
    if (keywordResult?.intent === "create_automation_rule") {
      const detectedObjectType = detectAutomationObjectType(question);
      const automationResponse = await handleAutomationIntent(question, workspaceId, claimsData.claims.sub, serviceClient, detectedObjectType);
      return new Response(JSON.stringify(automationResponse), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // --- Goal-setting intent: extract and upsert target ---
    if (keywordResult?.intent === "set_target") {
      const targetResponse = await handleSetTarget(question, workspaceId, claimsData.claims.sub, serviceClient);
      return new Response(JSON.stringify(targetResponse), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // --- View targets intent ---
    if (keywordResult?.intent === "view_targets") {
      const viewResponse = await handleViewTargets(workspaceId, serviceClient);
      return new Response(JSON.stringify(viewResponse), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // --- CEO/Revenue/Flight: route to combined pipeline+forecast summary ---
    if (keywordResult?.intent === "ceo_summary" || keywordResult?.intent === "revenue_radar" || keywordResult?.intent === "flight_control") {
      // Map to pipeline_summary which gives a comprehensive overview
      const mappedIntent = "pipeline_summary";
      const query = buildStructuredQuery(mappedIntent, 14);
      const handlerResult = await executeIntent(serviceClient, workspaceId, mappedIntent, 14);
      
      const intentLabels: Record<string, string> = {
        ceo_summary: "🧠 CEO Copilot",
        revenue_radar: "💰 Revenue Radar",
        flight_control: "🛫 Flight Control",
      };
      
      // Override headline with strategic framing
      handlerResult.headline = `${intentLabels[keywordResult.intent]} — ${handlerResult.headline || "Visão Global"}`;
      
      const response = buildResponse(keywordResult.intent, "deals", query, "deterministic", 0.90, {
        ...handlerResult,
        actions_available: [ACTIONS_ENUM.NAVIGATE],
        actions: [
          ...(handlerResult.actions || []),
          { id: "nav-ceo", type: "navigate", label: "Ver CEO Copilot →", payload: { link: "/dashboard/ceo-copilot" } },
          { id: "nav-revenue", type: "navigate", label: "Ver Revenue Radar →", payload: { link: "/dashboard/revenue-radar" } },
        ],
      });
      return new Response(JSON.stringify(response), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (keywordResult && keywordResult.confidence >= 0.50) {
      intent = keywordResult.intent;
      days = keywordResult.days;
      confidence = keywordResult.confidence;
      routedVia = "deterministic";
    } else {
      // LLM fallback
      const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
      if (!LOVABLE_API_KEY) {
        return new Response(
          JSON.stringify({ error: "LOVABLE_API_KEY not configured" }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const aiResponse = await fetch(
        "https://ai.gateway.lovable.dev/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            messages: [
              {
                role: "system",
                content: `You classify CRM revenue questions into intents. Return ONLY structured output via tool call.
IMPORTANT: The user speaks Portuguese (pt-PT). All headline and subtext responses MUST be in Portuguese de Portugal. Never respond in English.

${crm_summary ? `CRM Context (use to answer questions about clients, contacts, companies):
- Top contacts: ${JSON.stringify(crm_summary.top_contacts || [])}
- Top companies: ${JSON.stringify(crm_summary.top_companies || [])}
- Active leads: ${crm_summary.active_leads_count ?? 'unknown'}
` : ''}
${conversation_context ? `## Contexto da conversa anterior (use para interpretar follow-ups como "desses", "quais", "explica melhor"):
- Última pergunta: ${conversation_context.last_question || 'N/A'}
- Dados retornados: intent=${conversation_context.last_dataset?.intent || 'N/A'}, object_type=${conversation_context.last_dataset?.object_type || 'N/A'}, ${conversation_context.last_dataset?.items_count ?? 0} items
- Última análise: ${conversation_context.last_analysis || 'N/A'}
If the user asks a follow-up (e.g. pronouns, "desses", "quais", "explica"), use the same intent and object_type from last_dataset.
` : ''}
Available intents: deals_at_risk, deals_inactive, closing_soon, forecast_summary, forecast_risk, pipeline_summary, pipeline_comparison, contacts_inactive, leads_inactive, stage_bottleneck, deals_no_next_step, deals_stuck_in_stage, high_value_deals, overdue_invoices, pending_approvals, daily_priorities, kernel_decisions, kernel_live_feed, drift_overview, lead_drop_analysis

Intent descriptions:
- deals_at_risk: deals with low health scores
- deals_inactive: deals with no recent activity (default 14 days)
- closing_soon: deals expected to close within N days (default 30)
- forecast_summary: revenue forecast overview
- forecast_risk: deals blocking/slipping forecast (unhealthy + closing soon)
- pipeline_summary / pipeline_health_summary: pipeline stage distribution and health
- pipeline_comparison: compare multiple pipelines (risk, health, velocity, revenue concentration)
- contacts_inactive: contacts without recent activity
- leads_inactive: leads without recent response or activity (use when user asks about "leads sem resposta", "leads inativos", "leads parados")
- stage_bottleneck: stages where deals are stuck longer than expected
- deals_no_next_step: deals without a defined next action
- deals_stuck_in_stage: deals staying too long in current stage
- high_value_deals: top deals by value
- overdue_invoices: invoices past due date
- pending_approvals: items waiting for approval
- daily_priorities: combined view of deals at risk + leads without response + pending kernel decisions + critical drift
- kernel_decisions: list of open kernel decisions awaiting action
- kernel_live_feed: most recent kernel events and system activity
- drift_overview: context drift scores and stale entities
- lead_drop_analysis: compare lead creation volume this week vs previous week

Allowed filter fields per object_type:
- deals: ${ALLOWED_FIELDS.deals.join(", ")}
- contacts: ${ALLOWED_FIELDS.contacts.join(", ")}
- companies: ${ALLOWED_FIELDS.companies.join(", ")}

Allowed operators: ${ALLOWED_OPS.join(", ")}
Allowed sort fields: ${ALLOWED_SORT_FIELDS.join(", ")}

Always call the tool. Only use allowed fields, operators, and sort fields.`,
              },
              // Include conversation history for context
              ...(Array.isArray(conversation_history) ? conversation_history.slice(-20).map((m: any) => ({
                role: m.role === 'user' ? 'user' as const : 'assistant' as const,
                content: String(m.content || ''),
              })) : []),
              { role: "user", content: question },
            ],
            tools: INTENT_TOOLS,
            tool_choice: {
              type: "function",
              function: { name: "classify_revenue_question" },
            },
          }),
        }
      );

      if (!aiResponse.ok) {
        const status = aiResponse.status;
        const txt = await aiResponse.text();
        console.error("AI gateway error:", status, txt);
        if (status === 429) {
          return new Response(
            JSON.stringify({ error: "Rate limit exceeded. Try again shortly." }),
            { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        if (status === 402) {
          return new Response(
            JSON.stringify({ error: "AI credits exhausted." }),
            { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        const fallbackQuery = buildStructuredQuery("unknown", 14);
        return new Response(
          JSON.stringify(buildResponse("unknown", "deals", fallbackQuery, "llm", 0, {
            headline: "Não consegui processar essa pergunta.",
            subtext: "Tenta reformular ou usa um dos comandos sugeridos.",
            items: [],
            actions: [],
            did_you_mean: DID_YOU_MEAN_DEFAULTS,
          })),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const aiData = await aiResponse.json();
      const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
      if (!toolCall) {
        const fallbackQuery = buildStructuredQuery("unknown", 14);
        return new Response(
          JSON.stringify(buildResponse("unknown", "deals", fallbackQuery, "llm", 0, {
            headline: "Não compreendi a pergunta.",
            subtext: "Tenta reformular ou escolhe uma das sugestões abaixo.",
            items: [],
            actions: [],
            did_you_mean: DID_YOU_MEAN_DEFAULTS,
          })),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      let parsed: any;
      try {
        parsed = JSON.parse(toolCall.function.arguments);
      } catch {
        const fallbackQuery = buildStructuredQuery("unknown", 14);
        return new Response(
          JSON.stringify(buildResponse("unknown", "deals", fallbackQuery, "llm", 0, {
            headline: "Não compreendi a pergunta.",
            subtext: "Tenta reformular ou escolhe uma das sugestões abaixo.",
            items: [],
            actions: [],
            did_you_mean: DID_YOU_MEAN_DEFAULTS,
          })),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Validate LLM output
      const objectType = parsed.object_type || "deals";
      if (!validateLLMFilters(parsed.filters, objectType) || !validateLLMSort(parsed.sort)) {
        const fallbackQuery = buildStructuredQuery("unknown", 14);
        return new Response(
          JSON.stringify(buildResponse("unknown", "deals", fallbackQuery, "llm", 0, {
            headline: "Não consegui construir a consulta para essa pergunta.",
            subtext: "Tenta reformular de outra forma.",
            items: [],
            actions: [],
            did_you_mean: DID_YOU_MEAN_DEFAULTS,
          })),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      intent = parsed.intent;
      days = parsed.days ?? (intent === "closing_soon" ? 30 : 14);
      confidence = 0.70;
      routedVia = "llm";
    }

    // --- Build structured query ---
    const query = buildStructuredQuery(intent, days);
    // Clamp limit
    query.limit = Math.max(1, Math.min(100, query.limit));

    // --- Execute query based on intent (with telemetry) ---
    const execStart = performance.now();
    const handlerResult = await executeIntent(serviceClient, workspaceId, intent, days);
    const execMs = Math.round(performance.now() - execStart);

    // Derive actions_available
    const hasItems = (handlerResult.items?.length || 0) > 0;
    const isFallback = intent === "unknown" || (!hasItems && !handlerResult.metric);
    const actionsAvailable = getActionsAvailable(intent, hasItems);

    // --- LLM Contextual Response: Feed real data to LLM for natural language answer ---
    let aiContextualResponse: string | undefined;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (LOVABLE_API_KEY && hasItems) {
      try {
        const dataSummary = JSON.stringify({
          intent,
          headline: handlerResult.headline,
          items_count: handlerResult.items?.length || 0,
          items_preview: (handlerResult.items || []).slice(0, 5).map((i: any) => ({
            title: i.title,
            subtitle: i.subtitle,
            value: i.value,
            health: i.health_label,
          })),
          metric: handlerResult.metric,
          ...(crm_summary ? { crm_context: crm_summary } : {}),
        });

        const contextMessages: any[] = [
          {
            role: "system",
            content: `Generates a brief, actionable Portuguese (pt-PT) analysis based on CRM query results. 
Rules:
- Max 3 sentences
- Be specific: use names, values, numbers from the data
- Suggest 1-2 concrete next actions
- Never invent data not present in the input
- Always in Portuguese de Portugal`,
          },
        ];

        // Include conversation history for contextual follow-ups
        if (Array.isArray(conversation_history)) {
          conversation_history.slice(-10).forEach((m: any) => {
            contextMessages.push({
              role: m.role === 'user' ? 'user' : 'assistant',
              content: String(m.content || ''),
            });
          });
        }

        contextMessages.push({
          role: "user",
          content: `The user asked: "${question}"\n\nQuery results:\n${dataSummary}\n\nGenerate a brief contextual analysis in Portuguese.`,
        });

        const contextualAiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash-lite",
            messages: contextMessages,
          }),
        });

        if (contextualAiResponse.ok) {
          const ctxData = await contextualAiResponse.json();
          aiContextualResponse = ctxData.choices?.[0]?.message?.content;
        }
      } catch (e) {
        console.error("Contextual LLM response error (non-fatal):", e);
      }
    }

    // --- Build strict response ---
    const finalSubtext = aiContextualResponse || handlerResult.subtext;
    const response = buildResponse(
      intent,
      query.object_type,
      query,
      routedVia,
      confidence,
      {
        headline: handlerResult.headline || handlerResult.header || "",
        subtext: finalSubtext,
        items: handlerResult.items,
        actions: handlerResult.actions,
        actions_available: actionsAvailable,
        metric: handlerResult.metric,
        suggestion: handlerResult.suggestion,
        did_you_mean: handlerResult.did_you_mean,
      }
    );

    // --- Emit Kernel Events (non-blocking) ---
    const userId = claimsData.claims.sub;
    serviceClient
      .from("kernel_events")
      .insert([
        {
          workspace_id: workspaceId,
          event_type: "CHAT.INTENT_DETECTED",
          actor_type: "system",
          actor_id: userId,
          entity_type: "ask_fastcrm",
          entity_id: workspaceId,
          payload: { intent, confidence, routed_via: routedVia, question_length: question.length, execution_time_ms: execMs },
        },
        {
          workspace_id: workspaceId,
          event_type: "CHAT.ACTION_EXECUTED",
          actor_type: "system",
          actor_id: userId,
          entity_type: query.object_type,
          entity_id: workspaceId,
          payload: { intent, items_count: response.items?.length ?? 0, has_contextual_response: !!aiContextualResponse, execution_time_ms: execMs, is_fallback: isFallback },
        },
        {
          workspace_id: workspaceId,
          event_type: "CHAT.RESPONSE_GENERATED",
          actor_type: "system",
          actor_id: userId,
          entity_type: "ask_fastcrm",
          entity_id: workspaceId,
          payload: { intent, routed_via: routedVia, items_count: response.items?.length ?? 0, actions_count: response.actions?.length ?? 0, execution_time_ms: execMs, is_fallback: isFallback },
        },
      ])
      .then(({ error: evtErr }: any) => {
        if (evtErr) console.error("kernel_events insert error:", evtErr);
      });

    // --- Log query (non-blocking) ---
    serviceClient
      .from("ask_fastcrm_query_logs")
      .insert({
        workspace_id: workspaceId,
        user_id: userId,
        question,
        intent,
        items_count: response.items?.length ?? 0,
        routed_via: routedVia,
        confidence,
      })
      .then(({ error: logErr }: any) => {
        if (logErr) console.error("ask-fastcrm log error:", logErr);
      });

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ask-fastcrm error:", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

// --- Multi-Object Automation Config ---

type AutomationObjectType = "deal" | "contact" | "invoice";

const AUTOMATION_OBJECT_CONFIG: Record<AutomationObjectType, {
  triggers: string[];
  actions: string[];
  condition_fields: string[];
  requires_extension?: string;
}> = {
  deal: {
    triggers: ["opportunity_stage_changed", "lead_no_response", "lead_score_changed", "lead_temperature_changed"],
    actions: ["create_task", "assign_owner", "notify_user", "move_opportunity_stage"],
    condition_fields: ["amount", "stage", "health_label", "close_date", "owner_id"],
  },
  contact: {
    triggers: ["contact_created", "contact_updated", "contact_no_activity", "contact_score_changed"],
    actions: ["create_task", "assign_owner", "notify_user"],
    condition_fields: ["name", "email", "owner_id"],
  },
  invoice: {
    triggers: ["invoice_created", "invoice_overdue", "due_date_approaching", "invoice_status_changed"],
    actions: ["create_task", "notify_user", "mark_as_at_risk", "send_overdue_alert"],
    condition_fields: ["amount", "status", "days_overdue", "due_date"],
    requires_extension: "invoices",
  },
};

const ALL_AUTOMATION_TRIGGERS = Object.values(AUTOMATION_OBJECT_CONFIG).flatMap(c => c.triggers);
const ALL_AUTOMATION_ACTIONS = Object.values(AUTOMATION_OBJECT_CONFIG).flatMap(c => c.actions);
const ALL_AUTOMATION_CONDITION_FIELDS = [...new Set(Object.values(AUTOMATION_OBJECT_CONFIG).flatMap(c => c.condition_fields))];

function detectAutomationObjectType(question: string): AutomationObjectType {
  const lower = question.toLowerCase();
  const invoiceKeywords = ["invoice", "fatura", "overdue", "vencida", "due date", "data de vencimento"];
  const contactKeywords = ["contact", "contacto", "replied", "reply", "resposta", "respondeu"];
  if (invoiceKeywords.some(k => lower.includes(k))) return "invoice";
  if (contactKeywords.some(k => lower.includes(k))) return "contact";
  return "deal";
}

const AUTOMATION_TOOL = {
  type: "function" as const,
  function: {
    name: "extract_automation_rule",
    description: "Extract a structured automation rule from a natural language CRM request. Supports deals, contacts, and invoices.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "Short descriptive name for the rule (max 60 chars)" },
        object_type: {
          type: "string",
          enum: ["deal", "contact", "invoice"],
          description: "The object type this rule applies to.",
        },
        trigger: {
          type: "string",
          enum: ALL_AUTOMATION_TRIGGERS,
          description: "The event that triggers this rule.",
        },
        trigger_config: {
          type: "object",
          properties: {
            delay_days: { type: "number", description: "Number of days for inactivity/approaching triggers" },
            stage_name: { type: "string", description: "Stage name for stage-change triggers" },
            days_overdue: { type: "number", description: "Number of overdue days for invoice triggers" },
            days_before_due: { type: "number", description: "Days before due date for approaching triggers" },
            status: { type: "string", description: "Status value for status-change triggers" },
          },
        },
        trigger_label: { type: "string", description: "Human-readable description of the trigger" },
        conditions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              field_name: { type: "string", enum: ALL_AUTOMATION_CONDITION_FIELDS },
              operator: { type: "string", enum: ["equals", "not_equals", "greater_than", "less_than", "is_empty"] },
              value: { type: "string" },
            },
            required: ["field_name", "operator", "value"],
          },
        },
        conditions_labels: {
          type: "array",
          items: { type: "string" },
          description: "Human-readable descriptions of each condition",
        },
        actions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              action_type: { type: "string", enum: ALL_AUTOMATION_ACTIONS },
              config: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  due_in_days: { type: "number" },
                  priority: { type: "string", enum: ["high", "medium", "low"] },
                  message: { type: "string" },
                  stage_name: { type: "string" },
                },
              },
            },
            required: ["action_type", "config"],
          },
        },
        actions_labels: {
          type: "array",
          items: { type: "string" },
          description: "Human-readable descriptions of each action",
        },
      },
      required: ["name", "object_type", "trigger", "trigger_label", "actions", "actions_labels"],
      additionalProperties: false,
    },
  },
};

const AUTOMATION_DID_YOU_MEAN: Record<AutomationObjectType, string[]> = {
  deal: ["Avisar se sem atividade há 7 dias", "Criar follow-up quando deal entra em Proposta", "Alertar quando deals estão em risco"],
  contact: ["Notificar se contacto não respondeu em 14 dias", "Criar tarefa quando novo contacto é criado", "Atribuir novos contactos à equipa SDR"],
  invoice: ["Alertar quando fatura está vencida", "Notificar responsável 3 dias antes do vencimento", "Marcar como risco se vencida há 10 dias"],
};

async function handleAutomationIntent(question: string, workspaceId: string, userId: string, serviceClient: any, detectedObjectType: AutomationObjectType) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    return buildResponse("create_automation_rule", "deals",
      { filters: [], sort: [], limit: 0 }, "llm", 0,
      { headline: "AI not configured.", items: [], actions: [], did_you_mean: DID_YOU_MEAN_DEFAULTS }
    );
  }

  // Extension gate for invoices
  if (detectedObjectType === "invoice") {
    const { data: modulesData } = await serviceClient
      .from("workspace_modules")
      .select("id, module_id")
      .eq("workspace_id", workspaceId)
      .in("status", ["active", "trial"]);

    let hasInvoiceModule = false;
    if (modulesData && modulesData.length > 0) {
      const moduleIds = modulesData.map((m: any) => m.module_id);
      const { data: marketplaceModules } = await serviceClient
        .from("marketplace_modules")
        .select("id, slug")
        .in("id", moduleIds);
      hasInvoiceModule = marketplaceModules?.some((m: any) => m.slug === "invoices") || false;
    }

    if (!hasInvoiceModule) {
      return {
        version: "1.0",
        routed_via: "llm" as const,
        confidence: 0.90,
        intent: "create_automation_rule",
        object_type: "deals",
        query: { filters: [], sort: [], limit: 0 },
        answer: {
          headline: "Automações de faturação requerem o módulo Financeiro.",
          subtext: "Activa-o no Marketplace para desbloquear regras de faturação.",
        },
        actions_available: [],
        items: [],
        actions: [],
        did_you_mean: AUTOMATION_DID_YOU_MEAN.deal,
      };
    }
  }

  const objectConfig = AUTOMATION_OBJECT_CONFIG[detectedObjectType];
  const objectLabel = detectedObjectType === "deal" ? "Deal" : detectedObjectType === "contact" ? "Contact" : "Invoice";

  try {
    const _startTime = Date.now();
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You extract automation rules from natural language CRM requests. The user wants to create an automated rule.

The detected object type is: ${detectedObjectType}

Allowed triggers for ${detectedObjectType}:
${objectConfig.triggers.map(t => `- ${t}`).join("\n")}

Allowed actions for ${detectedObjectType}:
${objectConfig.actions.map(a => `- ${a}`).join("\n")}

Allowed condition fields for ${detectedObjectType}: ${objectConfig.condition_fields.join(", ")}
Allowed condition operators: equals, not_equals, greater_than, less_than, is_empty

Trigger descriptions:
- opportunity_stage_changed: deal moves to a specific stage (use trigger_config.stage_name)
- lead_no_response: no activity for N days (use trigger_config.delay_days)
- lead_score_changed / lead_temperature_changed: score/temperature changes
- contact_created: new contact is created
- contact_updated: contact is updated
- contact_no_activity: no activity on contact for N days (use trigger_config.delay_days)
- contact_score_changed: contact score changes
- invoice_created: new invoice is created
- invoice_overdue: invoice is past due date (use trigger_config.days_overdue)
- due_date_approaching: invoice due date is approaching (use trigger_config.days_before_due)
- invoice_status_changed: invoice status changes (use trigger_config.status)

Action descriptions:
- create_task: creates a follow-up task (config: title, due_in_days, priority)
- assign_owner: assigns to a user (config: message describing who)
- notify_user: sends a notification (config: message)
- move_opportunity_stage: moves deal to another stage (config: stage_name)
- mark_as_at_risk: flags entity as at risk (no config needed)
- send_overdue_alert: sends overdue alert (config: message)

IMPORTANT: Set object_type to "${detectedObjectType}". Only use triggers and actions listed above for this object type.
Always call the tool. Generate clear human-readable labels. Keep names short.`,
          },
          { role: "user", content: question },
        ],
        tools: [AUTOMATION_TOOL],
        tool_choice: { type: "function", function: { name: "extract_automation_rule" } },
      }),
    });

    if (!aiResponse.ok) {
      console.error("AI gateway error for automation:", aiResponse.status);
      return buildResponse("create_automation_rule", "deals",
        { filters: [], sort: [], limit: 0 }, "llm", 0,
        { headline: "Não consegui compreender esse pedido de automação.", items: [], actions: [], did_you_mean: AUTOMATION_DID_YOU_MEAN[detectedObjectType] }
      );
    }

    const aiData = await aiResponse.json()

    // AI Usage Instrumentation
    try {
      const _usage = aiData?.usage;
      logAIUsage({
        workspace_id: workspace_id,
        feature: 'ask-fastcrm',
        model: aiData?.model || 'google/gemini-3-flash-preview',
        tokens_input: _usage?.prompt_tokens ?? 0,
        tokens_output: _usage?.completion_tokens ?? 0,
        request_type: 'completion',
        latency_ms: Date.now() - (_startTime ?? Date.now()),
      });
    } catch (_e) { /* instrumentation error - non-blocking */ };
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      return buildResponse("create_automation_rule", "deals",
        { filters: [], sort: [], limit: 0 }, "llm", 0,
        { headline: "Não consegui interpretar como regra de automação.", items: [], actions: [], did_you_mean: AUTOMATION_DID_YOU_MEAN[detectedObjectType] }
      );
    }

    let parsed: any;
    try {
      parsed = JSON.parse(toolCall.function.arguments);
    } catch {
      return buildResponse("create_automation_rule", "deals",
        { filters: [], sort: [], limit: 0 }, "llm", 0,
        { headline: "Não consegui processar a regra de automação.", items: [], actions: [], did_you_mean: DID_YOU_MEAN_DEFAULTS }
      );
    }

    // Resolve object type — prefer LLM output but validate
    const resolvedObjectType: AutomationObjectType = (["deal", "contact", "invoice"] as const).includes(parsed.object_type) ? parsed.object_type : detectedObjectType;
    const resolvedConfig = AUTOMATION_OBJECT_CONFIG[resolvedObjectType];

    // Guardrails: validate trigger belongs to resolved object
    if (!resolvedConfig.triggers.includes(parsed.trigger)) {
      return buildResponse("create_automation_rule", "deals",
        { filters: [], sort: [], limit: 0 }, "llm", 0.3,
        { headline: `Esse gatilho não é suportado para ${resolvedObjectType === "deal" ? "deals" : resolvedObjectType === "contact" ? "contactos" : "faturas"}.`, items: [], actions: [], did_you_mean: AUTOMATION_DID_YOU_MEAN[resolvedObjectType] }
      );
    }

    // Guardrails: validate actions belong to resolved object
    const validActions = (parsed.actions || []).filter((a: any) => resolvedConfig.actions.includes(a.action_type));
    if (validActions.length === 0) {
      return buildResponse("create_automation_rule", "deals",
        { filters: [], sort: [], limit: 0 }, "llm", 0.3,
        { headline: `Essa ação não é suportada para ${resolvedObjectType === "deal" ? "deals" : resolvedObjectType === "contact" ? "contactos" : "faturas"}.`, items: [], actions: [], did_you_mean: AUTOMATION_DID_YOU_MEAN[resolvedObjectType] }
      );
    }

    // Guardrails: validate conditions
    const validConditions = (parsed.conditions || []).filter((c: any) => resolvedConfig.condition_fields.includes(c.field_name));

    // Server-side plan gating: check workspace subscription for condition/action limits
    let planNote = "";
    try {
      const { data: subData } = await serviceClient
        .from("workspace_subscriptions")
        .select("plan")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      const wsPlan = subData?.plan || "starter";
      if (wsPlan === "starter") {
        // Starter: max 1 condition, max 1 action
        if (validConditions.length > 1) validConditions.length = 1;
        if (validActions.length > 1) validActions.length = 1;
        planNote = "O teu plano suporta 1 condição e 1 ação por regra.";
      } else if (wsPlan === "growth") {
        // Growth: multi-conditions allowed, but max 1 action
        if (validActions.length > 1) validActions.length = 1;
      }
    } catch (e) {
      console.error("Plan check error in automation:", e);
    }

    // Build automation_preview response
    const automationPreview = {
      name: (parsed.name || "New automation rule").slice(0, 60),
      object_type: resolvedObjectType,
      trigger: parsed.trigger,
      trigger_config: parsed.trigger_config || {},
      trigger_label: parsed.trigger_label || parsed.trigger,
      conditions: validConditions,
      conditions_labels: parsed.conditions_labels || validConditions.map((c: any) => `${c.field_name} ${c.operator} ${c.value}`),
      actions: validActions,
      actions_labels: parsed.actions_labels || validActions.map((a: any) => a.action_type),
    };

    // Log (non-blocking)
    serviceClient
      .from("ask_fastcrm_query_logs")
      .insert({
        workspace_id: workspaceId,
        user_id: userId,
        question,
        intent: "create_automation_rule",
        items_count: 0,
        routed_via: "llm",
        confidence: 0.85,
      })
      .then(({ error: logErr }: any) => {
        if (logErr) console.error("ask-fastcrm automation log error:", logErr);
      });

    const objectLabelPT = resolvedObjectType === "deal" ? "Deals" : resolvedObjectType === "contact" ? "Contactos" : "Faturas";
    return {
      version: "1.0",
      routed_via: "llm",
      confidence: 0.85,
      intent: "create_automation_rule",
      object_type: "deals",
      query: { filters: [], sort: [], limit: 0 },
      answer: {
        headline: `A criar nova automação para ${objectLabelPT}.`,
        subtext: planNote || "Revê os detalhes abaixo e confirma.",
      },
      actions_available: ["CONFIRM_AUTOMATION", "CANCEL"],
      items: [],
      actions: [],
      automation_preview: automationPreview,
    };
  } catch (e) {
    console.error("Automation intent error:", e);
    return buildResponse("create_automation_rule", "deals",
      { filters: [], sort: [], limit: 0 }, "llm", 0,
      { headline: "Ocorreu um erro ao criar a regra.", items: [], actions: [], did_you_mean: DID_YOU_MEAN_DEFAULTS }
    );
  }
}

async function executeIntent(
  client: any,
  workspaceId: string,
  intent: string,
  days: number
) {
  switch (intent) {
    case "deals_at_risk":
      return await queryDealsAtRisk(client, workspaceId);
    case "deals_inactive":
      return await queryDealsInactive(client, workspaceId, days);
    case "closing_soon":
      return await queryClosingSoon(client, workspaceId, days);
    case "forecast_summary":
      return await queryForecast(client, workspaceId);
    case "forecast_risk":
      return await queryForecastRisk(client, workspaceId);
    case "pipeline_summary":
      return await queryPipeline(client, workspaceId);
    case "pipeline_comparison":
      return await queryPipelineComparison(client, workspaceId);
    case "contacts_inactive":
      return await queryContactsInactive(client, workspaceId, days);
    case "leads_inactive":
      return await queryLeadsInactive(client, workspaceId, days);
    case "stage_bottleneck":
      return await queryStageBottleneck(client, workspaceId);
    case "deals_no_next_step":
      return await queryDealsNoNextStep(client, workspaceId);
    case "deals_stuck_in_stage":
      return await queryDealsStuckInStage(client, workspaceId);
    case "high_value_deals":
      return await queryHighValueDeals(client, workspaceId);
    case "overdue_invoices":
      return await queryOverdueInvoices(client, workspaceId);
    case "pending_approvals":
      return {
        headline: "Aprovações pendentes",
        subtext: "As aprovações são geridas no módulo Portal B2B. Consulta directamente essa secção.",
        items: [],
        actions: [{ id: "nav_approvals", label: "Ir para Aprovações", icon: "arrow-right", type: "navigate", payload: { link: "/dashboard/b2b/approvals" } }],
        metric: { label: "Aprovações", value: "—", trend: "neutral" as const },
      };
    case "daily_priorities":
      return await queryDailyPriorities(client, workspaceId);
    case "kernel_decisions":
      return await queryKernelDecisions(client, workspaceId);
    case "kernel_live_feed":
      return await queryKernelLiveFeed(client, workspaceId);
    case "drift_overview":
      return await queryDriftOverview(client, workspaceId);
    case "lead_drop_analysis":
      return await queryLeadDropAnalysis(client, workspaceId);
    default:
      return {
        headline: "Não tenho dados suficientes para essa análise.",
        subtext: "Tenta uma destas perguntas: \"como está o pipeline?\", \"deals em risco\", \"prioridades do dia\", ou usa /brief para um resumo executivo.",
        items: [],
        actions: [
          { id: "try_pipeline", label: "Ver pipeline", icon: "Eye", type: "navigate", payload: { link: "/dashboard/opportunities" } },
          { id: "try_brief", label: "Gerar brief", icon: "FileText", type: "navigate", payload: { link: "/dashboard" } },
        ],
        did_you_mean: ["Como está o pipeline?", "Deals em risco", "Prioridades do dia", "Previsão de receita", "Decisões pendentes", "Leads sem resposta"],
      };
  }
}

// ---- Intent Handlers ----
// Each returns { headline, subtext?, items, actions, metric?, suggestion? }

async function queryDealsAtRisk(client: any, workspaceId: string) {
  const { data: cache } = await client
    .from("deal_intelligence_cache")
    .select("deal_id, payload")
    .eq("workspace_id", workspaceId)
    .is("invalidated_at", null)
    .gt("expires_at", new Date().toISOString());

  const atRisk = (cache || []).filter(
    (c: any) => c.payload?.health_label === "AT_RISK"
  );

  const dealIds = atRisk.map((r: any) => r.deal_id);

  const [{ data: deals }, { data: scores }] = await Promise.all([
    dealIds.length
      ? client.from("opportunities").select("id, title, value").in("id", dealIds).eq("workspace_id", workspaceId)
      : Promise.resolve({ data: [] }),
    dealIds.length
      ? client.from("deal_scores").select("deal_id, overall_score").in("deal_id", dealIds).eq("workspace_id", workspaceId)
      : Promise.resolve({ data: [] }),
  ]);

  const dealMap = new Map((deals || []).map((d: any) => [d.id, d]));
  const scoreMap = new Map((scores || []).map((s: any) => [s.deal_id, s.overall_score]));

  const items = atRisk
    .map((r: any) => {
      const deal = dealMap.get(r.deal_id);
      if (!deal) return null;
      const score = scoreMap.get(r.deal_id) ?? r.payload.health_score;
      return {
        id: deal.id,
        title: deal.title || "Deal sem nome",
        subtitle: `Saúde ${score} · ${r.payload.top_reason || "Em risco"}`,
        value: Number(deal.value) || 0,
        health_label: "AT_RISK",
        link: `/dashboard/opportunities?deal=${deal.id}`,
        _score: score,
      };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => (a._score ?? 100) - (b._score ?? 100))
    .slice(0, 10)
    .map(({ _score, ...rest }: any) => rest);

  const suggestion = items.length > 0 ? {
    text: `Tens ${items.length} deal${items.length !== 1 ? "s" : ""} em risco. Queres que crie tarefas de follow-up?`,
    action: {
      id: "suggest_tasks",
      label: "Criar follow-ups",
      icon: "ListTodo",
      type: "bulk_task",
      payload: {
        deal_ids: items.map((i: any) => i.id),
        task_title: "Follow up deal em risco",
        priority: "HIGH",
      },
    },
  } : undefined;

  return {
    headline: items.length > 0
      ? `${items.length} deal${items.length !== 1 ? "s" : ""} em risco.`
      : "Nenhum deal em risco neste momento.",
    subtext: items.length > 0 ? "A maioria não tem atividade recente nem próximo passo." : undefined,
    items,
    actions: items.length > 0
      ? [
          {
            id: "create_tasks_all",
            label: "Criar tarefas de follow-up",
            icon: "ListTodo",
            type: "bulk_task",
            payload: {
              deal_ids: items.map((i: any) => i.id),
              task_title: "Follow up deal em risco",
              priority: "HIGH",
            },
          },
          {
            id: "save_view",
            label: "Guardar como vista",
            icon: "Bookmark",
            type: "create_saved_view",
            payload: {
              view_name: "Deals em Risco",
              object_type_id: "opportunity",
              filters: { health_label: "AT_RISK" },
              columns: ["title", "value", "health_label"],
            },
          },
          {
            id: "send_followup",
            label: "Enviar follow-up",
            icon: "Send",
            type: "send_followup",
            payload: {
              entity_ids: items.map((i: any) => i.id),
              entity_type: "opportunity",
              task_title: "Follow-up deal em risco",
            },
          },
          {
            id: "open_filtered",
            label: "Ver filtrados",
            icon: "Filter",
            type: "open_filtered_view",
            payload: {
              path: "/dashboard/opportunities",
              query_params: { health: "at_risk" },
            },
          },
          {
            id: "view_as_list",
            label: "Ver no pipeline",
            icon: "Eye",
            type: "navigate",
            payload: { link: "/dashboard/opportunities" },
          },
        ]
      : [],
    metric: {
      label: "Deals em Risco",
      value: String(items.length),
      trend: items.length > 0 ? "down" : "neutral",
    },
    suggestion,
  };
}

async function queryDealsInactive(
  client: any,
  workspaceId: string,
  days: number
) {
  const cutoff = new Date(Date.now() - days * 86400000).toISOString();

  const { data: opps } = await client
    .from("opportunities")
    .select("id, title, value, updated_at")
    .eq("workspace_id", workspaceId)
    .eq("status", "open")
    .order("updated_at", { ascending: true })
    .limit(50);

  if (!opps || opps.length === 0) {
    return { headline: "Nenhum deal aberto encontrado.", items: [], actions: [] };
  }

  const oppIds = opps.map((o: any) => o.id);
  const { data: activities } = await client
    .from("crm_activities")
    .select("entity_id, created_at")
    .eq("entity_type", "opportunity")
    .in("entity_id", oppIds)
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  const lastActivityMap = new Map<string, string>();
  (activities || []).forEach((a: any) => {
    if (!lastActivityMap.has(a.entity_id)) {
      lastActivityMap.set(a.entity_id, a.created_at);
    }
  });

  const inactive = opps
    .filter((o: any) => {
      const lastAct = lastActivityMap.get(o.id) || o.updated_at;
      return lastAct < cutoff;
    })
    .map((o: any) => {
      const lastAct = lastActivityMap.get(o.id) || o.updated_at;
      const daysSince = differenceInDays(new Date(), new Date(lastAct));
      return {
        id: o.id,
      title: o.title || "Deal sem nome",
      subtitle: `Sem atividade há ${daysSince} dias`,
      value: Number(o.value) || 0,
        health_label: daysSince > 21 ? "AT_RISK" : "WATCH",
        link: `/dashboard/opportunities?deal=${o.id}`,
      };
    })
    .slice(0, 10);

  const suggestion = inactive.length > 0 ? {
    text: `${inactive.length} deal${inactive.length !== 1 ? "s" : ""} sem atividade há ${days}+ dias.`,
    action: {
      id: "suggest_tasks",
      label: "Criar follow-ups",
      icon: "ListTodo",
      type: "bulk_task",
      payload: {
        deal_ids: inactive.map((i) => i.id),
        task_title: "Reengajar deal inativo",
        priority: "HIGH",
      },
    },
  } : undefined;

  return {
    headline: inactive.length > 0
      ? `${inactive.length} deal${inactive.length !== 1 ? "s" : ""} sem atividade há ${days}+ dias.`
      : `Todos os deals tiveram atividade nos últimos ${days} dias.`,
    subtext: inactive.length > 0 ? "Estes deals podem precisar de atenção imediata." : undefined,
    items: inactive,
    actions: inactive.length > 0
      ? [
          {
            id: "create_tasks_all",
            label: "Criar tarefas de follow-up",
            icon: "ListTodo",
            type: "bulk_task",
            payload: {
              deal_ids: inactive.map((i) => i.id),
              task_title: "Reengajar deal inativo",
              priority: "HIGH",
            },
          },
          {
            id: "save_view",
            label: "Guardar como vista",
            icon: "Bookmark",
            type: "create_saved_view",
            payload: {
              view_name: `Deals Inativos (${days}d+)`,
              object_type_id: "opportunity",
              filters: { inactive_days: days },
              columns: ["title", "value", "updated_at"],
            },
          },
          {
            id: "move_stage",
            label: "Mover etapa",
            icon: "ArrowRight",
            type: "bulk_move_stage",
            payload: {
              deal_ids: inactive.map((i) => i.id),
            },
          },
          {
            id: "send_followup",
            label: "Enviar follow-up",
            icon: "Send",
            type: "send_followup",
            payload: {
              entity_ids: inactive.map((i) => i.id),
              entity_type: "opportunity",
              task_title: "Reengajar deal inativo",
            },
          },
          {
            id: "open_filtered",
            label: "Ver filtrados",
            icon: "Filter",
            type: "open_filtered_view",
            payload: {
              path: "/dashboard/opportunities",
              query_params: { inactive_days: String(days) },
            },
          },
          {
            id: "view_as_list",
            label: "Ver deals",
            icon: "Eye",
            type: "navigate",
            payload: { link: "/dashboard/opportunities" },
          },
        ]
      : [],
    metric: {
      label: "Deals Inativos",
      value: String(inactive.length),
      trend: inactive.length > 0 ? "down" : "neutral",
    },
    suggestion,
  };
}

async function queryClosingSoon(
  client: any,
  workspaceId: string,
  days: number
) {
  const now = new Date();
  const limit = new Date(now.getTime() + days * 86400000).toISOString();

  const { data: opps } = await client
    .from("opportunities")
    .select("id, title, value, expected_close_date, status")
    .eq("workspace_id", workspaceId)
    .eq("status", "open")
    .lte("expected_close_date", limit)
    .gte("expected_close_date", now.toISOString())
    .order("expected_close_date", { ascending: true })
    .limit(10);

  const items = (opps || []).map((o: any) => {
    const daysLeft = differenceInDays(new Date(o.expected_close_date), now);
    return {
      id: o.id,
      title: o.title || "Deal sem nome",
      subtitle: `Fecha em ${daysLeft} dia${daysLeft !== 1 ? "s" : ""}`,
      value: Number(o.value) || 0,
      health_label: daysLeft <= 7 ? "WATCH" : "HEALTHY",
      link: `/dashboard/opportunities?deal=${o.id}`,
    };
  });

  const totalValue = items.reduce((s: number, i: any) => s + i.value, 0);

  return {
    headline: items.length > 0
      ? `${items.length} deal${items.length !== 1 ? "s" : ""} a fechar nos próximos ${days} dias.`
      : `Nenhum deal a fechar nos próximos ${days} dias.`,
    subtext: items.length > 0 ? `Total esperado: €${totalValue.toLocaleString()}.` : undefined,
    items,
    actions: items.length > 0
      ? [
          {
            id: "view_as_list",
            label: "Ver deals a fechar",
            icon: "Eye",
            type: "navigate",
            payload: { link: "/dashboard/opportunities" },
          },
        ]
      : [],
    metric: {
      label: "Receita Esperada",
      value: `€${totalValue.toLocaleString()}`,
      trend: "up",
    },
  };
}

async function queryForecast(client: any, workspaceId: string) {
  const { data } = await client
    .from("revenue_forecasts")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("generated_at", { ascending: false })
    .limit(1);

  const forecast = data?.[0];
  if (!forecast) {
    return {
      headline: "Ainda não há dados de previsão disponíveis.",
      items: [],
      actions: [
        {
          id: "view_as_list",
          label: "Abrir pipeline",
          icon: "Eye",
          type: "navigate",
          payload: { link: "/dashboard/opportunities" },
        },
      ],
    };
  }

  const gross = forecast.best_case ?? 0;
  const expected = forecast.expected_case ?? 0;
  const stageWeighted = forecast.stage_weighted ?? 0;
  const riskAdjusted = forecast.health_adjusted_expected ?? 0;
  const confidence = forecast.forecast_confidence ?? 0;
  const blockers: string[] = forecast.blockers ?? [];

  const fmt = (v: number) => `€${Math.round(v).toLocaleString()}`;

  const confidenceText = confidence >= 70 ? "confiança alta" : confidence >= 40 ? "confiança moderada" : "confiança baixa";
  const isRealistic = confidence >= 60;

  return {
    headline: `Previsão: ${fmt(riskAdjusted)} ajustado ao risco (${confidenceText}).`,
    subtext: !isRealistic ? "Questões de qualidade de dados podem afetar a precisão." : `Ponderado por etapa: ${fmt(stageWeighted)}`,
    items: [
      {
        id: "gross",
        title: "Bruto (Pipeline Total)",
        subtitle: fmt(gross),
        value: gross,
        link: "/dashboard/opportunities",
      },
      {
        id: "stage_weighted",
        title: "Ponderado por Etapa",
        subtitle: fmt(stageWeighted),
        value: stageWeighted,
        link: "/dashboard/opportunities",
      },
      {
        id: "risk_adjusted",
        title: "Ajustado ao Risco",
        subtitle: fmt(riskAdjusted),
        value: riskAdjusted,
        link: "/dashboard/opportunities",
      },
      ...blockers.slice(0, 3).map((b, i) => ({
        id: `blocker_${i}`,
        title: "⚠ Bloqueio",
        subtitle: b,
        value: 0,
        link: "/dashboard/opportunities",
      })),
    ],
    actions: [
      {
        id: "view_as_list",
        label: "Ver pipeline",
        icon: "Eye",
        type: "navigate",
        payload: { link: "/dashboard/opportunities" },
      },
    ],
    metric: {
      label: "Confiança",
      value: `${confidence}%`,
      trend: confidence >= 60 ? "up" : "down",
    },
  };
}

// NEW: forecast_risk intent
async function queryForecastRisk(client: any, workspaceId: string) {
  const now = new Date();
  const forecastEnd = new Date(now.getTime() + 90 * 86400000).toISOString();

  // Get deals closing in forecast period
  const { data: opps } = await client
    .from("opportunities")
    .select("id, title, value, expected_close_date")
    .eq("workspace_id", workspaceId)
    .eq("status", "open")
    .lte("expected_close_date", forecastEnd)
    .gte("expected_close_date", now.toISOString())
    .order("value", { ascending: false })
    .limit(50);

  if (!opps || opps.length === 0) {
    return {
      headline: "Nenhum deal no período de previsão.",
      items: [],
      actions: [],
    };
  }

  const oppIds = opps.map((o: any) => o.id);

  // Get health from intelligence cache
  const { data: cache } = await client
    .from("deal_intelligence_cache")
    .select("deal_id, payload")
    .eq("workspace_id", workspaceId)
    .in("deal_id", oppIds)
    .is("invalidated_at", null)
    .gt("expires_at", now.toISOString());

  const healthMap = new Map((cache || []).map((c: any) => [c.deal_id, c.payload]));

  const atRiskDeals = opps
    .filter((o: any) => {
      const health = healthMap.get(o.id);
      return health && health.health_label !== "HEALTHY";
    })
    .map((o: any) => {
      const health = healthMap.get(o.id);
      const daysLeft = differenceInDays(new Date(o.expected_close_date), now);
      return {
        id: o.id,
        title: o.title || "Deal sem nome",
        subtitle: `${health?.health_label || "WATCH"} · Fecha em ${daysLeft}d · ${health?.top_reason || ""}`,
        value: Number(o.value) || 0,
        health_label: health?.health_label || "WATCH",
        link: `/dashboard/opportunities?deal=${o.id}`,
      };
    })
    .slice(0, 10);

  const totalAtRiskValue = atRiskDeals.reduce((s: number, i: any) => s + i.value, 0);

  return {
    headline: atRiskDeals.length > 0
      ? `${atRiskDeals.length} deal${atRiskDeals.length !== 1 ? "s" : ""} a bloquear a previsão.`
      : "Nenhum deal problemático no período de previsão.",
    subtext: atRiskDeals.length > 0 ? `€${totalAtRiskValue.toLocaleString()} em valor de risco.` : undefined,
    items: atRiskDeals,
    actions: atRiskDeals.length > 0
      ? [
          {
            id: "create_tasks_all",
            label: "Criar follow-ups",
            icon: "ListTodo",
            type: "bulk_task",
            payload: {
              deal_ids: atRiskDeals.map((i) => i.id),
              task_title: "Resolver risco na previsão",
              priority: "HIGH",
            },
          },
          {
            id: "save_view",
            label: "Guardar como vista",
            icon: "Bookmark",
            type: "create_saved_view",
            payload: {
              view_name: "Forecast Risk Deals",
              object_type_id: "opportunity",
              filters: { health_label_not: "HEALTHY", close_date_within: "90d" },
              columns: ["title", "value", "health_label", "expected_close_date"],
            },
          },
          {
            id: "view_as_list",
            label: "Ver pipeline",
            icon: "Eye",
            type: "navigate",
            payload: { link: "/dashboard/opportunities" },
          },
        ]
      : [],
    metric: {
      label: "Valor em Risco",
      value: `€${totalAtRiskValue.toLocaleString()}`,
      trend: atRiskDeals.length > 0 ? "down" : "neutral",
    },
  };
}

async function queryPipeline(client: any, workspaceId: string) {
  const { data: opps } = await client
    .from("opportunities")
    .select("id, title, value, stage_id, status")
    .eq("workspace_id", workspaceId)
    .eq("status", "open");

  const { data: stages } = await client
    .from("pipeline_stages")
    .select("id, name, position")
    .eq("workspace_id", workspaceId)
    .order("position", { ascending: true });

  const stageMap = new Map(
    (stages || []).map((s: any) => [s.id, s.name])
  );

  const groups = new Map<string, { count: number; value: number; name: string }>();
  (opps || []).forEach((o: any) => {
    const stageName = stageMap.get(o.stage_id) || "Unknown";
    const g = groups.get(o.stage_id) || { count: 0, value: 0, name: stageName };
    g.count++;
    g.value += Number(o.value) || 0;
    groups.set(o.stage_id, g);
  });

  const totalDeals = (opps || []).length;
  const totalValue = (opps || []).reduce(
    (s: number, o: any) => s + (Number(o.value) || 0),
    0
  );

  const items = (stages || [])
    .filter((s: any) => groups.has(s.id))
    .map((s: any) => {
      const g = groups.get(s.id)!;
      return {
        id: s.id,
        title: s.name,
        subtitle: `${g.count} deal${g.count !== 1 ? "s" : ""} · €${g.value.toLocaleString()}`,
        value: g.value,
        link: "/dashboard/opportunities",
      };
    });

  return {
    headline: `${totalDeals} deal${totalDeals !== 1 ? "s" : ""} abertos no valor de €${totalValue.toLocaleString()}.`,
    subtext: items.length > 0 ? `Distribuídos por ${items.length} etapas.` : undefined,
    items,
    actions: [
      {
        id: "view_as_list",
        label: "Abrir pipeline",
        icon: "Eye",
        type: "navigate",
        payload: { link: "/dashboard/opportunities" },
      },
    ],
    metric: {
      label: "Pipeline Total",
      value: `€${totalValue.toLocaleString()}`,
      trend: "neutral",
    },
  };
}

async function queryContactsInactive(
  client: any,
  workspaceId: string,
  days: number
) {
  const cutoff = new Date(Date.now() - days * 86400000).toISOString();

  const { data: contacts } = await client
    .from("contacts")
    .select("id, name, email, updated_at")
    .eq("workspace_id", workspaceId)
    .lt("updated_at", cutoff)
    .order("updated_at", { ascending: true })
    .limit(10);

  const items = (contacts || []).map((c: any) => {
    const daysSince = differenceInDays(new Date(), new Date(c.updated_at));
    return {
      id: c.id,
      title: c.name || c.email || "Contacto desconhecido",
      subtitle: `Última atualização há ${daysSince} dias`,
      value: 0,
      link: `/dashboard/contacts/${c.id}`,
    };
  });

  return {
    headline: items.length > 0
      ? `${items.length} contacto${items.length !== 1 ? "s" : ""} sem atividade há ${days}+ dias.`
      : `Todos os contactos tiveram atualizações nos últimos ${days} dias.`,
    items,
    actions: items.length > 0
      ? [
          {
            id: "view_as_list",
            label: "Ver contactos",
            icon: "Eye",
            type: "navigate",
            payload: { link: "/dashboard/contacts" },
          },
        ]
      : [],
    metric: {
      label: "Contactos Inativos",
      value: String(items.length),
      trend: items.length > 0 ? "down" : "neutral",
    },
  };
}

async function queryLeadsInactive(
  client: any,
  workspaceId: string,
  days: number
) {
  const cutoff = new Date(Date.now() - days * 86400000).toISOString();

  const { data: leads } = await client
    .from("leads")
    .select("id, name, email, status, updated_at")
    .eq("workspace_id", workspaceId)
    .in("status", ["new", "contacted"])
    .lt("updated_at", cutoff)
    .order("updated_at", { ascending: true })
    .limit(10);

  const items = (leads || []).map((l: any) => {
    const daysSince = differenceInDays(new Date(), new Date(l.updated_at));
    return {
      id: l.id,
      title: l.name || l.email || "Lead desconhecido",
      subtitle: `Sem resposta há ${daysSince} dias`,
      value: 0,
      health_label: "WATCH",
      link: `/dashboard/leads/${l.id}`,
    };
  });

  return {
    headline: items.length > 0
      ? `${items.length} lead${items.length !== 1 ? "s" : ""} sem resposta há ${days}+ dias.`
      : `Todos os leads tiveram atividade nos últimos ${days} dias.`,
    subtext: items.length > 0 ? "Estes leads podem precisar de follow-up." : undefined,
    items,
    actions: items.length > 0
      ? [
          {
            id: "create_tasks_all",
            label: "Criar tarefas de follow-up",
            icon: "ListTodo",
            type: "bulk_task",
            payload: {
              lead_ids: items.map((i: any) => i.id),
              task_title: "Follow-up lead sem resposta",
              priority: "HIGH",
            },
          },
          {
            id: "view_as_list",
            label: "Ver leads",
            icon: "Eye",
            type: "navigate",
            payload: { link: "/dashboard/leads" },
          },
          {
            id: "send_followup",
            label: "Enviar follow-up",
            icon: "Send",
            type: "send_followup",
            payload: {
              entity_ids: items.map((i: any) => i.id),
              entity_type: "lead",
              task_title: "Follow-up lead sem resposta",
            },
          },
          {
            id: "open_filtered",
            label: "Ver filtrados",
            icon: "Filter",
            type: "open_filtered_view",
            payload: {
              path: "/dashboard/leads",
              query_params: { inactive_days: String(days) },
            },
          },
        ]
      : [],
    metric: {
      label: "Leads sem resposta",
      value: String(items.length),
      trend: items.length > 0 ? "down" : "neutral",
    },
  };
}

async function queryStageBottleneck(client: any, workspaceId: string) {
  const { data: stages } = await client
    .from("pipeline_stages")
    .select("id, name, expected_days, position")
    .eq("workspace_id", workspaceId)
    .order("position", { ascending: true });

  const { data: opps } = await client
    .from("opportunities")
    .select("id, title, value, stage_id, updated_at")
    .eq("workspace_id", workspaceId)
    .eq("status", "open");

  if (!stages || !opps) {
    return { headline: "Sem dados de pipeline disponíveis.", items: [], actions: [] };
  }

  const now = new Date();
  const stageStats = new Map<
    string,
    { name: string; expected: number; totalDays: number; count: number; deals: any[] }
  >();

  stages.forEach((s: any) => {
    stageStats.set(s.id, {
      name: s.name,
      expected: s.expected_days ?? 14,
      totalDays: 0,
      count: 0,
      deals: [],
    });
  });

  opps.forEach((o: any) => {
    const stat = stageStats.get(o.stage_id);
    if (!stat) return;
    const daysIn = differenceInDays(now, new Date(o.updated_at));
    stat.totalDays += daysIn;
    stat.count++;
    stat.deals.push({ ...o, daysIn });
  });

  const bottlenecks = Array.from(stageStats.values())
    .filter((s) => s.count > 0 && s.totalDays / s.count > s.expected)
    .sort(
      (a, b) =>
        b.totalDays / b.count - b.expected - (a.totalDays / a.count - a.expected)
    )
    .slice(0, 5);

  const stuckDealIds = bottlenecks.flatMap((b) => b.deals.map((d: any) => d.id));

  const items = bottlenecks.map((b) => {
    const avg = Math.round(b.totalDays / b.count);
    return {
      id: b.name,
      title: b.name,
      subtitle: `Média ${avg} dias vs ${b.expected} esperados · ${b.count} deal${b.count !== 1 ? "s" : ""}`,
      value: b.count,
      health_label: avg > b.expected * 2 ? "AT_RISK" : "WATCH",
      link: "/dashboard/opportunities",
    };
  });

  return {
    headline: items.length > 0
      ? `${items.length} etapa${items.length !== 1 ? "s" : ""} com gargalo.`
      : "Nenhum gargalo detectado.",
    subtext: items.length > 0 ? "Deals estão a demorar mais do que o esperado." : undefined,
    items,
    actions: items.length > 0
      ? [
          {
            id: "move_stage",
            label: "Mover deals parados",
            icon: "ArrowRight",
            type: "bulk_move_stage",
            payload: { deal_ids: stuckDealIds },
          },
          {
            id: "create_tasks_all",
            label: "Criar follow-ups",
            icon: "ListTodo",
            type: "bulk_task",
            payload: {
              deal_ids: stuckDealIds,
              task_title: "Follow up deal parado",
              priority: "HIGH",
            },
          },
          {
            id: "create_automation",
            label: "Criar alerta de estagnação",
            icon: "Zap",
            type: "automation",
            payload: {
              link: "/dashboard/automations?create=true&template=opportunity-stale-alert",
            },
          },
        ]
      : [],
    metric: {
      label: "Etapas com Gargalo",
      value: String(items.length),
      trend: items.length > 0 ? "down" : "neutral",
    },
  };
}

async function queryDealsNoNextStep(client: any, workspaceId: string) {
  const { data: opps } = await client
    .from("opportunities")
    .select("id, title, value, ai_next_action, updated_at")
    .eq("workspace_id", workspaceId)
    .eq("status", "open")
    .is("ai_next_action", null)
    .order("value", { ascending: false })
    .limit(50);

  if (!opps || opps.length === 0) {
    return {
      headline: "Todos os deals abertos têm próximo passo definido.",
      items: [],
      actions: [],
      metric: { label: "Sem Próximo Passo", value: "0", trend: "neutral" },
    };
  }

  const oppIds = opps.map((o: any) => o.id);
  const { data: tasks } = await client
    .from("tasks")
    .select("related_id")
    .eq("workspace_id", workspaceId)
    .eq("related_type", "opportunity")
    .eq("status", "pending")
    .in("related_id", oppIds);

  const dealsWithTasks = new Set((tasks || []).map((t: any) => t.related_id));
  const noNextStep = opps
    .filter((o: any) => !dealsWithTasks.has(o.id))
    .slice(0, 10);

  const items = noNextStep.map((o: any) => ({
    id: o.id,
    title: o.title || "Deal sem nome",
    subtitle: "Sem próxima ação ou tarefas pendentes",
    value: Number(o.value) || 0,
    health_label: "WATCH" as const,
    link: `/dashboard/opportunities?deal=${o.id}`,
  }));

  const suggestion = items.length > 0 ? {
    text: `${items.length} deal${items.length !== 1 ? "s" : ""} sem próximo passo.`,
    action: {
      id: "suggest_tasks",
      label: "Criar follow-ups",
      icon: "ListTodo",
      type: "bulk_task",
      payload: {
        deal_ids: items.map((i) => i.id),
        task_title: "Definir próximo passo do deal",
        priority: "MEDIUM",
      },
    },
  } : undefined;

  return {
    headline: `${items.length} deal${items.length !== 1 ? "s" : ""} sem próximo passo.`,
    subtext: "Estes deals precisam de ações definidas.",
    items,
    actions: items.length > 0
      ? [
          {
            id: "create_tasks_all",
            label: "Criar tarefas de follow-up",
            icon: "ListTodo",
            type: "bulk_task",
            payload: {
              deal_ids: items.map((i) => i.id),
              task_title: "Definir próximo passo do deal",
              priority: "MEDIUM",
            },
          },
          {
            id: "save_view",
            label: "Guardar como vista",
            icon: "Bookmark",
            type: "create_saved_view",
            payload: {
              view_name: "Deals Sem Próximo Passo",
              object_type_id: "opportunity",
              filters: { no_next_step: true },
              columns: ["title", "value", "stage"],
            },
          },
          {
            id: "view_as_list",
            label: "Ver deals",
            icon: "Eye",
            type: "navigate",
            payload: { link: "/dashboard/opportunities" },
          },
        ]
      : [],
    metric: {
      label: "Sem Próximo Passo",
      value: String(items.length),
      trend: items.length > 0 ? "down" : "neutral",
    },
    suggestion,
  };
}

async function queryDealsStuckInStage(client: any, workspaceId: string) {
  const [{ data: stages }, { data: opps }] = await Promise.all([
    client
      .from("pipeline_stages")
      .select("id, name, expected_days, position")
      .eq("workspace_id", workspaceId)
      .order("position", { ascending: true }),
    client
      .from("opportunities")
      .select("id, title, value, stage_id, updated_at")
      .eq("workspace_id", workspaceId)
      .eq("status", "open"),
  ]);

  if (!stages || !opps) {
    return { headline: "Sem dados de pipeline disponíveis.", items: [], actions: [] };
  }

  const stageMap = new Map(
    (stages || []).map((s: any) => [s.id, { name: s.name, expected: s.expected_days ?? 14 }])
  );

  const now = new Date();
  const stuck = opps
    .map((o: any) => {
      const stage = stageMap.get(o.stage_id);
      if (!stage) return null;
      const daysIn = differenceInDays(now, new Date(o.updated_at));
      if (daysIn <= stage.expected) return null;
      return {
        id: o.id,
        title: o.title || "Deal sem nome",
        subtitle: `${daysIn} dias em "${stage.name}" (esperado ${stage.expected})`,
        value: Number(o.value) || 0,
        health_label: daysIn > stage.expected * 2 ? "AT_RISK" : "WATCH",
        link: `/dashboard/opportunities?deal=${o.id}`,
        _daysOver: daysIn - stage.expected,
      };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => b._daysOver - a._daysOver)
    .slice(0, 10)
    .map(({ _daysOver, ...rest }: any) => rest);

  return {
    headline: stuck.length > 0
      ? `${stuck.length} deal${stuck.length !== 1 ? "s" : ""} parados na etapa actual.`
      : "Nenhum deal parado além do tempo esperado.",
    subtext: stuck.length > 0 ? "Considera avançar ou reengajar estes deals." : undefined,
    items: stuck,
    actions: stuck.length > 0
      ? [
          {
            id: "move_stage",
            label: "Mover etapa",
            icon: "ArrowRight",
            type: "bulk_move_stage",
            payload: { deal_ids: stuck.map((s: any) => s.id) },
          },
          {
            id: "create_tasks_all",
            label: "Criar follow-ups",
            icon: "ListTodo",
            type: "bulk_task",
            payload: {
              deal_ids: stuck.map((s: any) => s.id),
              task_title: "Follow up deal parado",
              priority: "HIGH",
            },
          },
          {
            id: "create_automation",
            label: "Criar automação",
            icon: "Zap",
            type: "automation",
            payload: {
              link: "/dashboard/automations?create=true&template=opportunity-stale-alert",
            },
          },
        ]
      : [],
    metric: {
      label: "Deals Parados",
      value: String(stuck.length),
      trend: stuck.length > 0 ? "down" : "neutral",
    },
  };
}

async function queryHighValueDeals(client: any, workspaceId: string) {
  const { data: opps } = await client
    .from("opportunities")
    .select("id, title, value, expected_close_date, stage_id")
    .eq("workspace_id", workspaceId)
    .eq("status", "open")
    .order("value", { ascending: false })
    .limit(10);

  const items = (opps || []).map((o: any) => ({
    id: o.id,
    title: o.title || "Deal sem nome",
    subtitle: o.expected_close_date
      ? `Fecha em ${new Date(o.expected_close_date).toLocaleDateString('pt-PT')}`
      : "Sem data de fecho",
    value: Number(o.value) || 0,
    health_label: "HEALTHY" as const,
    link: `/dashboard/opportunities?deal=${o.id}`,
  }));

  const totalValue = items.reduce((s: number, i: any) => s + i.value, 0);

  return {
    headline: items.length > 0
      ? `Top ${items.length} deals no valor de €${totalValue.toLocaleString()}.`
      : "Nenhum deal aberto encontrado.",
    subtext: items.length > 0 ? "As oportunidades abertas de maior valor." : undefined,
    items,
    actions: items.length > 0
      ? [
          {
            id: "save_view",
            label: "Guardar como vista",
            icon: "Bookmark",
            type: "create_saved_view",
            payload: {
              view_name: "Deals de Alto Valor",
              object_type_id: "opportunity",
              filters: { sort: "value_desc", limit: 10 },
              columns: ["title", "value", "expected_close_date"],
            },
          },
          {
            id: "assign_owner",
            label: "Atribuir responsável",
            icon: "UserPlus",
            type: "bulk_assign_owner",
            payload: { deal_ids: items.map((i) => i.id) },
          },
          {
            id: "view_as_list",
            label: "Ver deals",
            icon: "Eye",
            type: "navigate",
            payload: { link: "/dashboard/opportunities" },
          },
        ]
      : [],
    metric: {
      label: "Valor Total",
      value: `€${totalValue.toLocaleString()}`,
      trend: "up",
    },
  };
}

async function queryOverdueInvoices(client: any, workspaceId: string) {
  const { data: modules } = await client
    .from("workspace_modules")
    .select("module_id")
    .eq("workspace_id", workspaceId)
    .eq("is_enabled", true);

  const hasInvoicing = (modules || []).some(
    (m: any) => m.module_id === "invoicing" || m.module_id === "billing"
  );

  if (!hasInvoicing) {
    return {
      headline: "Extensão de faturação não está activa.",
      items: [],
      actions: [
        {
          id: "enable_invoicing",
          label: "Activar no Marketplace",
          icon: "Zap",
          type: "navigate",
          payload: { link: "/dashboard/marketplace" },
        },
      ],
      metric: { label: "Em atraso", value: "—", trend: "neutral" },
    };
  }

  try {
    const { data: invoices } = await client
      .from("invoices")
      .select("id, number, total, due_date, status, contact_id")
      .eq("workspace_id", workspaceId)
      .eq("status", "overdue")
      .order("due_date", { ascending: true })
      .limit(10);

    const items = (invoices || []).map((inv: any) => {
      const daysOverdue = differenceInDays(new Date(), new Date(inv.due_date));
      return {
        id: inv.id,
        title: `Fatura ${inv.number || inv.id.slice(0, 8)}`,
        subtitle: `${daysOverdue} dias em atraso`,
        value: Number(inv.total) || 0,
        health_label: daysOverdue > 30 ? "AT_RISK" : "WATCH",
        link: `/dashboard/invoices/${inv.id}`,
      };
    });

    const totalOverdue = items.reduce((s: number, i: any) => s + i.value, 0);

    return {
      headline: items.length > 0
        ? `${items.length} fatura${items.length !== 1 ? "s" : ""} em atraso no total de €${totalOverdue.toLocaleString()}.`
        : "Nenhuma fatura em atraso.",
      items,
      actions: items.length > 0
        ? [
            {
              id: "view_invoices",
              label: "Ver faturas",
              icon: "Eye",
              type: "navigate",
              payload: { link: "/dashboard/invoices" },
            },
          ]
        : [],
      metric: {
        label: "Valor em Atraso",
        value: `€${totalOverdue.toLocaleString()}`,
        trend: items.length > 0 ? "down" : "neutral",
      },
    };
  } catch {
    return {
      headline: "Dados de faturação não disponíveis.",
      items: [],
      actions: [],
      metric: { label: "Em atraso", value: "—", trend: "neutral" },
    };
  }
}

// ---- Pipeline Comparison Handler ----
async function queryPipelineComparison(client: any, workspaceId: string) {
  try {
    const [{ data: pipelines }, { data: stages }, { data: opps }, { data: healthCache }] = await Promise.all([
      client.from("pipelines").select("id, name").eq("workspace_id", workspaceId),
      client.from("pipeline_stages").select("id, pipeline_id, expected_days").eq("workspace_id", workspaceId),
      client.from("opportunities").select("id, stage_id, value, status").eq("workspace_id", workspaceId).in("status", ["open", "active", "in_progress"]),
      client.from("deal_intelligence_cache").select("deal_id, payload").eq("workspace_id", workspaceId).is("invalidated_at", null).gt("expires_at", new Date().toISOString()),
    ]);

    const stageMap = new Map<string, { pipeline_id: string; expected_days: number | null }>();
    for (const s of stages || []) stageMap.set(s.id, { pipeline_id: s.pipeline_id, expected_days: s.expected_days });
    const healthMap = new Map<string, any>();
    for (const h of healthCache || []) healthMap.set(h.deal_id, h.payload);
    const pipelineNames = new Map<string, string>();
    for (const p of pipelines || []) pipelineNames.set(p.id, p.name);

    const buckets: Record<string, { value: number; healthSum: number; count: number; atRisk: number; velocities: number[] }> = {};

    for (const opp of opps || []) {
      const si = stageMap.get(opp.stage_id);
      if (!si || !pipelineNames.has(si.pipeline_id)) continue;
      const pid = si.pipeline_id;
      if (!buckets[pid]) buckets[pid] = { value: 0, healthSum: 0, count: 0, atRisk: 0, velocities: [] };
      const b = buckets[pid];
      b.count++;
      b.value += opp.value || 0;
      const h = healthMap.get(opp.id);
      if (h) {
        b.healthSum += h.health_score || 50;
        if (h.health_label === "AT_RISK") b.atRisk++;
        const sd = h.debug?.stage_days ?? h.stage_days;
        if (sd != null && si.expected_days && si.expected_days > 0) b.velocities.push(sd / si.expected_days);
      } else {
        b.healthSum += 50;
      }
    }

    const totalValue = Object.values(buckets).reduce((s, b) => s + b.value, 0);
    const items: any[] = [];
    const insights: string[] = [];

    for (const [pid, b] of Object.entries(buckets)) {
      if (b.count < 5) continue;
      const health = Math.round(b.healthSum / b.count);
      const risk = Math.round((b.atRisk / b.count) * 100);
      const velocity = b.velocities.length > 0 ? (b.velocities.reduce((a, v) => a + v, 0) / b.velocities.length) : 1;
      const share = totalValue > 0 ? Math.round((b.value / totalValue) * 100) : 0;
      const name = pipelineNames.get(pid) || pid;

      items.push({
        id: pid,
        label: name,
        sublabel: `${b.count} deals · €${b.value.toLocaleString()}`,
        value: health,
        badge: risk > 30 ? "ALTO RISCO" : risk > 15 ? "ATENÇÃO" : "SAUDÁVEL",
        meta: { health, risk_pct: risk, velocity: Math.round(velocity * 100) / 100, revenue_share: share },
      });

      if (risk > 30) insights.push(`${name} apresenta risco alto (${risk}% em risco).`);
      if (velocity > 1.2) insights.push(`${name} está ${Math.round((velocity - 1) * 100)}% mais lento que o esperado.`);
      if (share > 60) insights.push(`Receita concentrada: ${share}% em ${name}.`);
    }

    items.sort((a, b) => b.value - a.value);

    return {
      headline: items.length > 0
        ? `Comparação de ${items.length} pipeline${items.length !== 1 ? "s" : ""} com ${(opps || []).length} deals activos.`
        : "Dados insuficientes para comparar pipelines (necessário ≥5 deals cada).",
      subtext: insights.length > 0 ? insights[0] : undefined,
      items: items.slice(0, 10),
      actions: items.length > 0
        ? [{ id: "view_revenue", label: "Ver receita", icon: "TrendingUp", type: "navigate", payload: { link: "/dashboard/revenue" } }]
        : [],
      metric: {
        label: "Pipelines Analisados",
        value: `${items.length}`,
        trend: "neutral" as const,
      },
    };
  } catch (err) {
    console.error("queryPipelineComparison error:", err);
    return {
      headline: "Dados de comparação de pipelines não disponíveis.",
      items: [],
      actions: [],
      metric: { label: "Pipelines", value: "—", trend: "neutral" as const },
    };
  }
}

// ---- Daily Priorities Handler ----
async function queryDailyPriorities(client: any, workspaceId: string) {
  const now = new Date();
  const fiveDaysAgo = new Date(now.getTime() - 5 * 86400000).toISOString();
  const threeDaysAgo = new Date(now.getTime() - 3 * 86400000).toISOString();

  const [{ data: riskyDeals }, { data: staleLeads }, { data: decisions }, { data: driftItems }] = await Promise.all([
    client.from("opportunities").select("id, title, value, updated_at").eq("workspace_id", workspaceId).eq("status", "open").lt("updated_at", fiveDaysAgo).order("value", { ascending: false }).limit(5),
    client.from("leads").select("id, name, email, updated_at").eq("workspace_id", workspaceId).in("status", ["new", "contacted"]).lt("updated_at", threeDaysAgo).order("updated_at", { ascending: true }).limit(5),
    client.from("kernel_decisions").select("id, summary, type, created_at").eq("workspace_id", workspaceId).eq("status", "open").order("created_at", { ascending: false }).limit(5),
    client.from("context_drift").select("block_id, drift_score, severity, context_blocks(title)").eq("workspace_id", workspaceId).in("severity", ["risk", "critical"]).limit(5),
  ]);

  const items: any[] = [];
  const sections: string[] = [];

  if (riskyDeals?.length) {
    const totalVal = riskyDeals.reduce((s: number, d: any) => s + (Number(d.value) || 0), 0);
    sections.push(`**${riskyDeals.length} deals sem atividade** (€${totalVal.toLocaleString()})`);
    riskyDeals.forEach((d: any) => {
      const daysSince = differenceInDays(now, new Date(d.updated_at));
      items.push({ id: d.id, title: d.title || "Deal", subtitle: `Sem atividade há ${daysSince}d · €${(Number(d.value) || 0).toLocaleString()}`, value: Number(d.value) || 0, health_label: "AT_RISK", link: `/dashboard/opportunities?deal=${d.id}` });
    });
  }

  if (staleLeads?.length) {
    sections.push(`**${staleLeads.length} leads sem resposta**`);
    staleLeads.forEach((l: any) => {
      const daysSince = differenceInDays(now, new Date(l.updated_at));
      items.push({ id: l.id, title: l.name || l.email || "Lead", subtitle: `Sem resposta há ${daysSince}d`, value: 0, health_label: "WATCH", link: `/dashboard/leads/${l.id}` });
    });
  }

  if (decisions?.length) {
    sections.push(`**${decisions.length} decisões pendentes**`);
    decisions.forEach((d: any) => {
      items.push({ id: d.id, title: d.summary || "Decisão pendente", subtitle: d.type || "kernel", value: 0, link: `/dashboard/strategy` });
    });
  }

  if (driftItems?.length) {
    sections.push(`**${driftItems.length} blocos com drift crítico**`);
  }

  const total = (riskyDeals?.length || 0) + (staleLeads?.length || 0) + (decisions?.length || 0) + (driftItems?.length || 0);

  if (total === 0) {
    return {
      headline: "Sem prioridades urgentes hoje.",
      subtext: "Todos os deals têm atividade recente, leads respondidos e sem decisões pendentes. 🚀",
      items: [],
      actions: [{ id: "view_pipeline", label: "Ver pipeline", icon: "Eye", type: "navigate", payload: { link: "/dashboard/opportunities" } }],
      metric: { label: "Prioridades", value: "0", trend: "neutral" as const },
    };
  }

  const dealIds = (riskyDeals || []).map((d: any) => d.id);
  return {
    headline: `${total} prioridades para hoje.`,
    subtext: sections.join(" · "),
    items: items.slice(0, 10),
    actions: [
      ...(dealIds.length > 0 ? [{ id: "create_tasks_deals", label: "Criar follow-ups", icon: "ListTodo", type: "bulk_task" as const, payload: { deal_ids: dealIds, task_title: "Follow up deal prioritário", priority: "HIGH" } }] : []),
      { id: "view_decisions", label: "Ver decisões", icon: "AlertCircle", type: "navigate" as const, payload: { link: "/dashboard/strategy" } },
      { id: "view_leads", label: "Ver leads", icon: "Users", type: "navigate" as const, payload: { link: "/dashboard/leads" } },
    ],
    metric: { label: "Prioridades Hoje", value: String(total), trend: total > 3 ? "down" as const : "neutral" as const },
  };
}

// ---- Kernel Decisions Handler ----
async function queryKernelDecisions(client: any, workspaceId: string) {
  const { data: decisions } = await client
    .from("kernel_decisions")
    .select("id, summary, rationale, type, status, created_at")
    .eq("workspace_id", workspaceId)
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(10);

  const items = (decisions || []).map((d: any) => ({
    id: d.id,
    title: d.summary || "Decisão pendente",
    subtitle: d.rationale || d.type || "",
    value: 0,
    link: `/dashboard/strategy`,
  }));

  return {
    headline: items.length > 0
      ? `${items.length} decisão${items.length !== 1 ? "ões" : ""} pendente${items.length !== 1 ? "s" : ""} do Kernel.`
      : "Nenhuma decisão pendente do Kernel.",
    subtext: items.length > 0 ? "Revê e aceita ou rejeita cada decisão." : "O Kernel está alinhado. ✅",
    items,
    actions: items.length > 0
      ? [{ id: "view_decisions", label: "Gerir decisões", icon: "AlertCircle", type: "navigate", payload: { link: "/dashboard/strategy" } }]
      : [],
    metric: { label: "Decisões Pendentes", value: String(items.length), trend: items.length > 0 ? "down" as const : "neutral" as const },
  };
}

// ---- Kernel Live Feed Handler ----
async function queryKernelLiveFeed(client: any, workspaceId: string) {
  const { data: events } = await client
    .from("kernel_events")
    .select("id, event_type, entity_type, created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(20);

  const items = (events || []).map((e: any) => ({
    id: e.id,
    title: (e.event_type || "").replace(/\./g, " "),
    subtitle: `${e.entity_type || ""} · ${new Date(e.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}`,
    value: 0,
    link: `/dashboard`,
  }));

  return {
    headline: items.length > 0 ? `${items.length} eventos recentes.` : "Sem eventos recentes.",
    subtext: items.length > 0 ? `Último: ${items[0]?.title}` : undefined,
    items,
    actions: [{ id: "view_dashboard", label: "Ver Command Center", icon: "Eye", type: "navigate", payload: { link: "/dashboard" } }],
    metric: { label: "Eventos Recentes", value: String(items.length), trend: "neutral" as const },
  };
}

// ---- Drift Overview Handler ----
async function queryDriftOverview(client: any, workspaceId: string) {
  const { data: driftItems } = await client
    .from("context_drift")
    .select("block_id, drift_score, severity, reasons_json, context_blocks(title, block_type)")
    .eq("workspace_id", workspaceId)
    .order("drift_score", { ascending: true })
    .limit(10);

  const items = (driftItems || []).map((d: any) => {
    const block = d.context_blocks as any;
    return {
      id: d.block_id,
      title: block?.title || "Bloco",
      subtitle: `Drift: ${d.drift_score} · ${d.severity || "watch"}`,
      value: d.drift_score || 0,
      health_label: d.severity === "critical" ? "AT_RISK" : d.severity === "risk" ? "WATCH" : "HEALTHY",
      link: `/dashboard/command-center?tab=context`,
    };
  });

  const critical = (driftItems || []).filter((d: any) => d.severity === "critical" || d.severity === "risk").length;

  return {
    headline: items.length > 0 ? `${items.length} blocos com drift${critical > 0 ? ` (${critical} críticos)` : ""}.` : "Contexto actualizado. ✅",
    subtext: items.length > 0 ? "Blocos desatualizados podem afetar decisões do Kernel." : undefined,
    items,
    actions: items.length > 0
      ? [{ id: "view_context", label: "Ver Context OS", icon: "Eye", type: "navigate", payload: { link: "/dashboard/command-center?tab=context" } }]
      : [],
    metric: { label: "Drift Crítico", value: String(critical), trend: critical > 0 ? "down" as const : "neutral" as const },
  };
}

// ---- Lead Drop Analysis Handler ----
async function queryLeadDropAnalysis(client: any, workspaceId: string) {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000).toISOString();
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 86400000).toISOString();

  const [{ count: thisWeek }, { count: lastWeek }] = await Promise.all([
    client.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).gte("created_at", sevenDaysAgo),
    client.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).gte("created_at", fourteenDaysAgo).lt("created_at", sevenDaysAgo),
  ]);

  const current = thisWeek ?? 0;
  const previous = lastWeek ?? 0;
  const delta = previous > 0 ? Math.round(((current - previous) / previous) * 100) : (current > 0 ? 100 : 0);
  const dropped = delta < 0;

  const { data: recentLeads } = await client
    .from("leads")
    .select("source")
    .eq("workspace_id", workspaceId)
    .gte("created_at", sevenDaysAgo);

  const sources = new Map<string, number>();
  (recentLeads || []).forEach((l: any) => {
    const src = l.source || "Desconhecido";
    sources.set(src, (sources.get(src) || 0) + 1);
  });

  const items = Array.from(sources.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([source, count], i) => ({
      id: `source_${i}`,
      title: source,
      subtitle: `${count} lead${count !== 1 ? "s" : ""} esta semana`,
      value: count,
      link: `/dashboard/leads`,
    }));

  const headline = dropped
    ? `Leads caíram ${Math.abs(delta)}% esta semana (${current} vs ${previous}).`
    : current === previous
      ? `Leads estáveis: ${current} esta semana, ${previous} na anterior.`
      : `Leads subiram ${delta}% (${current} vs ${previous}).`;

  return {
    headline,
    subtext: dropped ? "Verifica fontes de aquisição e campanhas activas." : current === 0 && previous === 0 ? "Sem leads nas últimas 2 semanas." : undefined,
    items,
    actions: [{ id: "view_leads", label: "Ver leads", icon: "Eye", type: "navigate", payload: { link: "/dashboard/leads" } }],
    metric: { label: "Variação Semanal", value: `${delta >= 0 ? "+" : ""}${delta}%`, trend: dropped ? "down" as const : delta > 0 ? "up" as const : "neutral" as const },
  };
}
