/**
 * Planos comerciais mostrados no site marketing (/precos e página inicial).
 *
 * Fonte de verdade: tabela platform_pricing_config, gerida no super-admin
 * (Gestão de preços). As páginas leem essa tabela com useMarketingPricing;
 * os valores abaixo são só o recurso quando a leitura falha ou ainda não terminou,
 * e foram copiados da tabela a 14 dez 2026. Ao mudar preços no super-admin,
 * atualizar também estes valores, public/llm.txt, public/llms.txt e public/llm.html.
 */

export interface MarketingPricingPlan {
  slug: string;
  name: string;
  /** Preço mensal do plano (texto pronto a mostrar). */
  price: string;
  /** Linha por baixo do preço: utilizadores incluídos e preço por utilizador extra. */
  sub: string;
  /** Preço com faturação anual, quando existe. */
  annualNote: string | null;
  description: string;
  features: string[];
  highlight: boolean;
  ctaLabel: string;
  ctaHref: string;
  badge?: string | undefined;
}

export interface MarketingPricingPack {
  key: string;
  name: string;
  includes: string;
  price: string;
  note: string | null;
}

/** Linha de platform_pricing_config (só os campos usados no site). */
export interface PricingConfigRow {
  config_type: string;
  config_key: string;
  name: string;
  description: string | null;
  price_monthly: number | null;
  price_yearly: number | null;
  features: unknown;
  metadata: unknown;
  is_highlighted?: boolean | null | undefined;
}

/** 1826 → «1 826 €». O pt-PT do Intl não agrupa números de 4 algarismos. */
export function formatEuro(value: number): string {
  const rounded = Number.isInteger(value) ? String(value) : value.toFixed(2).replace(".", ",");
  const [int, dec] = rounded.split(",");
  const grouped = int!.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${grouped}${dec ? `,${dec}` : ""} €`;
}

/** Valor de ?plano= aceite por parseTrialPlanParam (src/lib/onboardingIntent.ts). */
const TRIAL_PLAN_PARAM: Record<string, string> = { starter: "start", growth: "grow", scale: "pro", pro: "pro" };

/** «FASTCRM GROW» → «Grow». */
export function planDisplayName(name: string): string {
  const short = name.replace(/^\s*fastcrm\s+/i, "").trim().toLowerCase();
  return short.charAt(0).toUpperCase() + short.slice(1);
}

/** Lê «2 Utilizadores incluídos (12€/extra)» das features do plano. */
export function parseIncludedUsers(features: string[]): { included: number; extra: number | null } | null {
  for (const f of features) {
    const m = f.match(/(\d+)\s*utilizador(?:es)?\s+inclu[ií]dos?(?:\s*\((\d+(?:[.,]\d+)?)\s*€\s*\/\s*extra\))?/i);
    if (m) return { included: Number(m[1]), extra: m[2] ? Number(m[2].replace(",", ".")) : null };
  }
  return null;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

export function planFromPricingConfig(row: PricingConfigRow): MarketingPricingPlan | null {
  if (row.config_type !== "plan" || row.price_monthly == null) return null;
  const allFeatures = asStringArray(row.features);
  const users = parseIncludedUsers(allFeatures);
  const features = allFeatures.filter((f) => !/utilizador(?:es)?\s+inclu[ií]dos?/i.test(f));
  const name = planDisplayName(row.name);
  const meta = (row.metadata ?? {}) as { badge?: string | null | undefined };
  const highlight = Boolean(row.is_highlighted) || meta.badge === "mostPopular";
  const usersLine = users
    ? `${users.included} ${users.included === 1 ? "utilizador incluído" : "utilizadores incluídos"}` +
      (users.extra != null ? ` · ${formatEuro(users.extra)} por utilizador extra` : "")
    : null;
  const plano = TRIAL_PLAN_PARAM[row.config_key] ?? "grow";
  return {
    slug: row.config_key,
    name,
    price: formatEuro(row.price_monthly),
    sub: usersLine ? `/mês · ${usersLine}` : "/mês",
    annualNote: row.price_yearly ? `ou ${formatEuro(row.price_yearly)}/ano com faturação anual` : null,
    description: (row.description ?? "").replace(/\s+/g, " ").trim(),
    features,
    highlight,
    badge: highlight ? "Mais escolhido" : undefined,
    ctaLabel: "Experimentar 14 dias grátis",
    ctaHref: `/auth?plano=${plano}`,
  };
}

/** Nomes em português para os packs conhecidos; os outros mostram o nome da tabela. */
const PACK_LABELS: Record<string, { name: string; includes: string }> = {
  education: { name: "Formação", includes: "Percurso do aluno e gestão de formação." },
  proposals: { name: "Propostas", includes: "Criação e gestão de propostas comerciais." },
  finance: { name: "Finanças", includes: "Faturação e intermediação de crédito." },
  commerce: { name: "Comércio", includes: "Loja online e marketplace C2C." },
  "advanced-intelligence": { name: "Inteligência avançada", includes: "Enriquecimento de leads, prospeção e SEO avançado." },
  "b2b-revenue": { name: "Receita B2B", includes: "Propostas, faturas e portal B2B para clientes." },
};

const PLAN_LABELS: Record<string, string> = { starter: "Start", growth: "Grow", scale: "Pro", pro: "Pro" };

export function packFromPricingConfig(row: PricingConfigRow): MarketingPricingPack | null {
  if (row.config_type !== "bundle" || row.price_monthly == null) return null;
  const label = PACK_LABELS[row.config_key];
  const required = ((row.metadata ?? {}) as { requiredPlan?: string | undefined }).requiredPlan;
  return {
    key: row.config_key,
    name: label?.name ?? row.name,
    includes: label?.includes ?? (row.description ?? ""),
    price: formatEuro(row.price_monthly),
    note: required && PLAN_LABELS[required] ? `A partir do plano ${PLAN_LABELS[required]}` : null,
  };
}

/** Cópia de platform_pricing_config a 14 dez 2026 (recurso). */
export const FALLBACK_PRICING_ROWS: PricingConfigRow[] = [
  {
    config_type: "plan",
    config_key: "starter",
    name: "FASTCRM START",
    description:
      "Tira a empresa do caos e centraliza contactos, pipeline, comunicação e operação base. Indicado para: Profissionais, microempresas e equipas pequenas.",
    price_monthly: 79,
    price_yearly: 806,
    features: [
      "2 Utilizadores incluídos (12€/extra)",
      "Gestão Ilimitada de Contactos e Empresas",
      "Pipeline de Vendas Visual e Personalizável",
      "Método Vision: Planeamento Estratégico e OKRs",
      "Bio OS: Páginas de Conversão e Micro-sites",
      "Integração Meta (Leads FB/IG e Messenger)",
      "Email Marketing Base (Envio manual e templates)",
      "Histórico de Interações Unificado (Timeline)",
      "Acesso à App Móvel (iOS/Android)",
      "Integração Zapier para automações externas",
    ],
    metadata: { badge: null },
    is_highlighted: false,
  },
  {
    config_type: "plan",
    config_key: "growth",
    name: "FASTCRM GROW",
    description:
      "Indicado para: PME pequenas e equipas que já precisam de automatizar. Reduz trabalho manual, melhora seguimento e acelera captação e conversão.",
    price_monthly: 179,
    price_yearly: 1826,
    features: [
      "Tudo do plano START incluído",
      "5 Utilizadores incluídos (10€/extra)",
      "150 Créditos IA / mês (Copilot e Sugestões)",
      "WhatsApp Business API (Integração Oficial)Base",
      "Automações de Workflow (Triggers & Actions)",
      "Finance Pack: Gestão de Cashflow e Faturação",
      "Proposals Pack: Propostas Digitais com Tracking de abertura",
      "Email Marketing Pro: Sequências e Drip Campaigns",
      "Lead Enricher Pro (200 pesquisas/mês) e Google Local Services",
      "Dashboards de Performance de Vendas e Equipa",
    ],
    metadata: { badge: "mostPopular" },
    is_highlighted: true,
  },
  {
    config_type: "plan",
    config_key: "scale",
    name: "FASTCRM PRO",
    description:
      "Indicado para: Empresas com vendas, marketing e operação mais exigente. Entrega mais previsibilidade, melhor decisão e mais profundidade operacional.",
    price_monthly: 349,
    price_yearly: 3560,
    features: [
      "Tudo do plano GROW incluído",
      "10 Utilizadores incluídos (8€/extra)",
      "500 Créditos IA / mês (Full AI Suite)",
      "AI Sales Coach & Account Brief (Inteligência B2B)",
      "Módulo RH: Gestão de assiduidade, férias e RH",
      "Purchase & Procurement: Gestão de Compras e Fornecedores",
      "Helpdesk & Suporte: Sistema de Tickets com SLAs",
      "Portal B2B: Área Self-Service para Clientes Corporativos",
      "Security Ops: Logs de Auditoria e Permissões Avançadas",
      "BI Integrado: Relatórios Customizados e Análise de Dados",
    ],
    metadata: { badge: "enterprise" },
    is_highlighted: false,
  },
  ...(
    [
      ["education", 19, 190],
      ["proposals", 19, 190],
      ["finance", 19, 190],
      ["commerce", 29, 290],
      ["advanced-intelligence", 29, 290],
      ["b2b-revenue", 29, 290],
    ] as const
  ).map(([key, monthly, yearly]) => ({
    config_type: "bundle",
    config_key: key,
    name: key,
    description: null,
    price_monthly: monthly,
    price_yearly: yearly,
    features: [],
    metadata: { requiredPlan: "growth" },
  })),
];

export const MARKETING_PLANS: MarketingPricingPlan[] = FALLBACK_PRICING_ROWS.map(planFromPricingConfig).filter(
  (p): p is MarketingPricingPlan => p !== null,
);

export const MARKETING_PACKS: MarketingPricingPack[] = FALLBACK_PRICING_ROWS.map(packFromPricingConfig).filter(
  (p): p is MarketingPricingPack => p !== null,
);

export const ENTERPRISE_PLAN = {
  slug: "enterprise",
  name: "Enterprise",
  description:
    "Implementação dedicada, SLA premium, integrações à medida e onboarding completo da equipa.",
  features: [
    "Tudo do Pro",
    "SLA dedicado e gestor de conta",
    "Integrações personalizadas (ERP, BI)",
    "Onboarding com consultoria PARE",
    "Créditos IA personalizados",
    "Single Sign-On (SSO) e auditoria avançada",
  ],
  ctaLabel: "Falar com a equipa",
  ctaHref: "/contacto?plano=enterprise",
};
