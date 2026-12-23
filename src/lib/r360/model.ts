/**
 * Cliente 360º — tipos e regras de apresentação.
 * A nota é calculada só no servidor (drizzle/migrations/0174_r360_core.sql); aqui só se mostra.
 */
export type R360EntityType = "contact" | "company" | "lead" | "seller" | "manager";

export const PERSON_TYPES: R360EntityType[] = ["seller", "manager"];
export const isPerson = (t: R360EntityType) => t === "seller" || t === "manager";
export type R360State = "saudavel" | "atencao" | "risco" | "sem_dados";
export type R360Confidence = "alta" | "media" | "baixa";

export const R360_MODULE_SLUG = "cliente-360";

export interface R360Evidence {
  type: "invoice" | "conversation" | "ticket" | "contact" | "company" | "opportunity";
  id: string;
}

export interface R360Indicator {
  dim: string;
  key: string;
  sub: number | null;
  text: string;
  evidence: R360Evidence | null;
  impact?: number | undefined;
}

export interface R360Dimension {
  key: string;
  label: string;
  weight: number;
  score: number | null;
  coverage: number;
  indicators: R360Indicator[];
}

export interface R360NextAction {
  kind: string;
  label: string;
  task: string;
  because?: string | undefined;
  /** O que esta ação resultou nesta organização (a partir de 10 casos). */
  learned?: { n: number; n_up: number; uplift: number } | undefined;
}

export interface R360Score {
  entity_type: R360EntityType;
  entity_id: string;
  workspace_id: string;
  score: number | null;
  state: R360State;
  confidence: number;
  confidence_level: R360Confidence;
  trend_30d: number | null;
  dimensions: R360Dimension[];
  factors: { up: R360Indicator[]; down: R360Indicator[] };
  verdict: string | null;
  next_action: R360NextAction | null;
  computed_at: string;
}

export interface R360Snapshot {
  day: string;
  score: number | null;
  state: R360State;
}

export interface R360Alert {
  id: string;
  workspace_id: string;
  entity_type: R360EntityType;
  entity_id: string;
  kind: string;
  status: "aberto" | "adiado" | "tratado" | "resolvido";
  title: string;
  message: string | null;
  score: number | null;
  snoozed_until: string | null;
  created_at: string;
}

export const STATE_LABEL: Record<R360State, string> = {
  saudavel: "Saudável",
  atencao: "Atenção",
  risco: "Em risco",
  sem_dados: "Pouca informação",
};

const LEAD_STATE_LABEL: Record<R360State, string> = {
  saudavel: "Quente",
  atencao: "Morna",
  risco: "Fria",
  sem_dados: "Pouca informação",
};

const PERSON_STATE_LABEL: Record<R360State, string> = {
  saudavel: "Bom desempenho",
  atencao: "A acompanhar",
  risco: "Precisa de apoio",
  sem_dados: "Pouca informação",
};

/** Leads leem-se como temperatura; pessoas como desempenho; clientes e contactos como saúde. */
export function stateLabel(type: R360EntityType, state: R360State): string {
  if (type === "lead") return LEAD_STATE_LABEL[state];
  if (isPerson(type)) return PERSON_STATE_LABEL[state];
  return STATE_LABEL[state];
}

/** Empresas são os clientes; contactos são as pessoas das empresas. */
export const ENTITY_TITLE: Record<R360EntityType, string> = {
  company: "Cliente 360º",
  contact: "Contacto 360º",
  lead: "Lead 360º",
  seller: "Vendedor 360º",
  manager: "Gestor de conta 360º",
};

/** Cores semânticas (tokens do tema), nunca a única pista: o estado vai sempre escrito. */
export const STATE_TONE: Record<R360State, { text: string; bg: string; bar: string }> = {
  saudavel: { text: "text-emerald-700 dark:text-emerald-400", bg: "bg-emerald-500/10", bar: "bg-emerald-500" },
  atencao: { text: "text-amber-700 dark:text-amber-400", bg: "bg-amber-500/10", bar: "bg-amber-500" },
  risco: { text: "text-red-700 dark:text-red-400", bg: "bg-red-500/10", bar: "bg-red-500" },
  sem_dados: { text: "text-muted-foreground", bg: "bg-muted", bar: "bg-muted-foreground/40" },
};

export const CONFIDENCE_LABEL: Record<R360Confidence, string> = {
  alta: "Confiança alta",
  media: "Confiança média",
  baixa: "Confiança baixa",
};

export function subTone(sub: number | null): string {
  if (sub == null) return STATE_TONE.sem_dados.bar;
  if (sub >= 75) return STATE_TONE.saudavel.bar;
  if (sub >= 50) return STATE_TONE.atencao.bar;
  return STATE_TONE.risco.bar;
}

export function trendLabel(trend: number | null): string | null {
  if (trend == null) return null;
  if (trend === 0) return "Igual há 30 dias";
  return `${trend > 0 ? "+" : "−"}${Math.abs(trend)} em 30 dias`;
}

/** Ligação para a prova de um fator (o registo de onde veio). */
export function evidenceHref(e: R360Evidence | null | undefined): string | null {
  if (!e?.id) return null;
  switch (e.type) {
    case "invoice": return `/dashboard/invoices/${e.id}`;
    case "conversation": return `/dashboard/inbox?conversation=${e.id}`;
    case "ticket": return `/dashboard/helpdesk/tickets/${e.id}`;
    case "contact": return `/dashboard/contacts/${e.id}`;
    case "company": return `/dashboard/companies/${e.id}`;
    case "opportunity": return `/dashboard/opportunities/${e.id}`;
    default: return null;
  }
}

export function entityHref(type: R360EntityType, id: string): string {
  if (type === "contact") return `/dashboard/contacts/${id}`;
  if (type === "lead") return `/dashboard/leads/${id}`;
  if (isPerson(type)) return `/dashboard/360/pessoa/${type}/${id}`;
  return `/dashboard/companies/${id}`;
}

/** Ordem do painel: risco primeiro, depois atenção, saudável e por fim sem dados; dentro, nota mais baixa primeiro. */
export function compareForBoard(a: Pick<R360Score, "state" | "score">, b: Pick<R360Score, "state" | "score">): number {
  const rank: Record<R360State, number> = { risco: 0, atencao: 1, saudavel: 2, sem_dados: 3 };
  if (rank[a.state] !== rank[b.state]) return rank[a.state] - rank[b.state];
  return (a.score ?? 101) - (b.score ?? 101);
}

/** Briefing para a chamada ou visita: só factos já calculados na ficha. */
export function buildBriefing(type: R360EntityType, name: string, score: R360Score): string {
  const lines: string[] = [];
  lines.push(`${ENTITY_TITLE[type]} — ${name}`);
  lines.push(score.state === "sem_dados"
    ? "Estado: pouca informação para avaliar"
    : `Estado: ${stateLabel(type, score.state)} (${score.score}/100)${score.trend_30d != null ? `, ${trendLabel(score.trend_30d)}` : ""}`);
  if (score.verdict) lines.push(score.verdict);
  const dims = score.dimensions.filter((d) => d.score != null).map((d) => `${d.label} ${d.score}`);
  if (dims.length) lines.push(`Dimensões: ${dims.join(" · ")}`);
  if (score.factors.up.length) lines.push("A favor:", ...score.factors.up.map((f) => `• ${f.text}`));
  if (score.factors.down.length) lines.push("A atenção:", ...score.factors.down.map((f) => `• ${f.text}`));
  if (score.next_action) lines.push(`Próximo passo: ${score.next_action.label}`);
  lines.push(`Calculado em ${new Date(score.computed_at).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}`);
  return lines.join("\n");
}

/** Pesos de partida (iguais a r360_default_weights no servidor) e nomes das dimensões. */
export const DEFAULT_WEIGHTS: Record<R360EntityType, Record<string, number>> = {
  contact: { relacao: 25, valor: 25, compra: 20, satisfacao: 15, risco_financeiro: 15 },
  company: { saude_contactos: 25, valor_conta: 25, cobertura: 20, expansao: 15, risco: 15 },
  lead: { encaixe: 25, interesse: 25, rapidez: 20, intencao: 20, frescura: 10 },
  seller: { resultado: 30, pipeline: 20, conversao: 20, atividade: 15, rapidez: 15 },
  manager: { saude_carteira: 30, retencao: 25, crescimento: 20, cobertura: 15, reacao_risco: 10 },
};

export const DIMENSION_LABEL: Record<string, string> = {
  relacao: "Relação", valor: "Valor", compra: "Compra", satisfacao: "Satisfação", risco_financeiro: "Risco financeiro",
  saude_contactos: "Saúde dos contactos", valor_conta: "Valor da conta", cobertura: "Cobertura", expansao: "Expansão", risco: "Risco",
  encaixe: "Encaixe", interesse: "Interesse", rapidez: "Rapidez", intencao: "Intenção", frescura: "Frescura",
  resultado: "Resultado", pipeline: "Pipeline", conversao: "Conversão", atividade: "Atividade",
  saude_carteira: "Saúde da carteira", retencao: "Retenção", crescimento: "Crescimento", reacao_risco: "Reação ao risco",
};
