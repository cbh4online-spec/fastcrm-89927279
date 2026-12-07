/**
 * Catálogo de planos comerciais usado no site marketing.
 *
 * Modelo de preços (dez 2026): base por utilizador + pack de módulos por empresa.
 * Preço mensal = utilizadores × preço base + preço do pack.
 * Valores com faturação anual, sem IVA.
 *
 * Independente de DEFAULT_PRICING_PLANS (src/lib/pitch/tokens.ts), que alimenta
 * os cálculos do pitch deck e não foi alterado aqui.
 */

export interface MarketingPricingPlan {
  slug: string;
  name: string;
  /** Preço base por utilizador/mês (texto pronto a mostrar). */
  price: string;
  /** Linha por baixo do preço: pack por empresa e condições. */
  sub: string;
  description: string;
  features: string[];
  highlight: boolean;
  ctaLabel: string;
  ctaHref: string;
  badge?: string;
  /** Exemplo de custo mensal para uma equipa de 3 utilizadores. */
  exampleTeamOf3: string;
}

export const BASE_PRICE_PER_USER = {
  annual: 19,
  monthly: 24,
};

export const MARKETING_PLANS: MarketingPricingPlan[] = [
  {
    slug: "start",
    name: "Start",
    price: "€19",
    sub: "/utilizador/mês + 39 €/mês por empresa",
    description: "Para equipas que querem deixar de perder contactos no WhatsApp e no email.",
    features: [
      "CRM completo: contactos, empresas, leads e pipeline",
      "Tarefas, calendário e relatórios",
      "WhatsApp Pro: caixa única, campanhas e modelos",
      "Automações e sequências de seguimento",
      "App móvel e suporte em português",
    ],
    highlight: false,
    ctaLabel: "Experimentar 14 dias grátis",
    ctaHref: "/auth?plano=start",
    exampleTeamOf3: "96 €/mês para 3 utilizadores",
  },
  {
    slug: "grow",
    name: "Grow",
    price: "€19",
    sub: "/utilizador/mês + 99 €/mês por empresa",
    description: "Para equipas que querem vender mais com IA e faturar no mesmo sistema.",
    features: [
      "Tudo do Start",
      "IA comercial: AI SDR, copiloto e sugestões",
      "Propostas e faturação certificada",
      "Marketing: email, funis e landing pages",
      "Créditos de IA incluídos todos os meses",
    ],
    highlight: true,
    ctaLabel: "Experimentar 14 dias grátis",
    ctaHref: "/auth?plano=grow",
    badge: "Mais escolhido",
    exampleTeamOf3: "156 €/mês para 3 utilizadores",
  },
  {
    slug: "pro",
    name: "Pro",
    price: "€29",
    sub: "/utilizador/mês + 199 €/mês por empresa",
    description: "Para operações com loja, portal B2B ou marketplace e todos os módulos.",
    features: [
      "Tudo do Grow",
      "Loja online, Portal B2B e Marketplace C2C",
      "Suporte (helpdesk), RH e gamificação",
      "Renovações, cobranças e Account Brief",
      "Suporte prioritário",
    ],
    highlight: false,
    ctaLabel: "Experimentar 14 dias grátis",
    ctaHref: "/auth?plano=pro",
    exampleTeamOf3: "286 €/mês para 3 utilizadores",
  },
];

/** Módulos avulsos, cobrados por empresa (não por utilizador), por mês. */
export interface MarketingModulePrice {
  name: string;
  price: string;
  includes: string;
}

export const MARKETING_MODULE_PRICES: MarketingModulePrice[] = [
  { name: "WhatsApp Pro", price: "29 €", includes: "Caixa única, campanhas, bot e modelos. Mensagens da Meta ao custo." },
  { name: "Automações e sequências", price: "19 €", includes: "Fluxos multicanal, seguimentos e cobranças automáticas." },
  { name: "IA comercial", price: "39 €", includes: "AI SDR, copiloto, sugestões e um pacote de créditos." },
  { name: "Propostas e faturação certificada", price: "19 €", includes: "Propostas, encomendas, faturas e InvoiceXpress." },
  { name: "Marketing", price: "29 €", includes: "Email, funis, landing pages, ebooks e formulários." },
  { name: "Suporte", price: "19 €", includes: "Helpdesk, tickets e base de conhecimento." },
  { name: "Recursos humanos", price: "19 €", includes: "Colaboradores, férias e recrutamento." },
  { name: "Loja online", price: "39 €", includes: "Loja B2C e checkout." },
  { name: "Portal B2B", price: "49 €", includes: "Preços por cliente, encomendas e stock." },
  { name: "Marketplace C2C", price: "49 €", includes: "Multi-vendedor, destaques e lives." },
  { name: "Gamificação", price: "9 €", includes: "Rankings, desafios e modo TV." },
];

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
