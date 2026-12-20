/**
 * Templates da loja online (área «Templates da loja»).
 *
 * Fonte única de verdade para:
 *  - o catálogo de templates disponíveis (nome, descrição, secções suportadas);
 *  - o formato da configuração guardada em `store_template_configs.draft` /
 *    `store_template_configs.published` (por workspace);
 *  - a normalização dessa configuração (nunca confiar no JSON guardado);
 *  - o estado de publicação (ativo, rascunho por publicar, confirmação).
 *
 * Sem dependências de React nem do Supabase, para poder ser testado e reutilizado.
 */

export type StoreTemplateKey = "classic" | "furniture";

/** Secções do topo da loja (sempre no topo, só visibilidade). */
export type TopSectionId = "benefits" | "rooms_nav";
/** Secções da página inicial (ordem e visibilidade configuráveis). */
export type HomeSectionId = "hero" | "popular_categories" | "category_products" | "featured_products";
export type SectionId = TopSectionId | HomeSectionId;

export interface SectionSetting {
  id: SectionId;
  visible: boolean;
}

export const BENEFIT_ICONS = ["truck", "shield", "refresh", "card", "store", "phone", "clock", "sparkles"] as const;
export type BenefitIcon = (typeof BENEFIT_ICONS)[number];

export interface BenefitItem {
  icon: BenefitIcon;
  text: string;
}

export interface ProductSectionSetting {
  categoryId: string;
  /** Título opcional; vazio = nome da categoria. */
  title?: string | undefined;
}

/**
 * Arrumação da página de produto (independente do template da página inicial):
 *  - "stacked": a ficha de sempre, com os blocos empilhados;
 *  - "tabs": «Técnico (separadores)» — pontos-chave junto ao título e a informação em separadores.
 */
export const PRODUCT_LAYOUTS = ["stacked", "tabs"] as const;
export type ProductLayout = (typeof PRODUCT_LAYOUTS)[number];
export const DEFAULT_PRODUCT_LAYOUT: ProductLayout = "stacked";

export function isProductLayout(v: unknown): v is ProductLayout {
  return typeof v === "string" && (PRODUCT_LAYOUTS as readonly string[]).includes(v);
}

export interface ProductLayoutDefinition {
  key: ProductLayout;
  name: string;
  description: string;
  highlights: string[];
}

export const PRODUCT_LAYOUT_OPTIONS: ProductLayoutDefinition[] = [
  {
    key: "stacked",
    name: "Clássico (empilhado)",
    description: "A página de produto atual: destaques, descrição, especificações e documentos uns por baixo dos outros.",
    highlights: ["Igual à ficha atual"],
  },
  {
    key: "tabs",
    name: "Técnico (separadores)",
    description:
      "Para produtos técnicos: pontos-chave junto ao título e a informação arrumada em separadores (Descrição, Especificações, Conteúdo da embalagem, Documentos).",
    highlights: ["Página mais curta", "Separadores com ligação direta", "Acordeão no telemóvel"],
  },
];

export function getProductLayout(key: unknown): ProductLayoutDefinition {
  return (PRODUCT_LAYOUT_OPTIONS.find((o) => o.key === key) ?? PRODUCT_LAYOUT_OPTIONS[0])!;
}

export interface StoreTemplateConfig {
  version: 1;
  template: StoreTemplateKey;
  sections: SectionSetting[];
  /** Faixa de benefícios: conteúdo escrito pelo workspace (nada é inventado por omissão). */
  benefits: BenefitItem[];
  /** Divisões = categorias de topo a mostrar na navegação. Vazio = todas as visíveis com produtos. */
  rooms: string[];
  /** Atalhos para categorias populares. Vazio = as com mais produtos publicados. */
  popular: string[];
  /** Secções de produtos por divisão/categoria. Vazio = as primeiras divisões. */
  productSections: ProductSectionSetting[];
  /** Arrumação da página de produto. Configurações antigas (sem o campo) = "stacked". */
  productLayout: ProductLayout;
}

export const LIMITS = {
  benefits: 4,
  benefitText: 80,
  rooms: 12,
  popular: 8,
  productSections: 6,
  sectionTitle: 60,
  productsPerSection: 8,
} as const;

export const SECTION_LABELS: Record<SectionId, { label: string; hint: string }> = {
  benefits: { label: "Faixa de benefícios", hint: "Mensagens curtas no topo da loja, escritas por si." },
  rooms_nav: { label: "Navegação por divisões", hint: "Divisões (categorias de topo) com as subcategorias." },
  hero: { label: "Destaque principal", hint: "Banner, nome e descrição da loja (Definições da Loja)." },
  popular_categories: { label: "Categorias populares", hint: "Atalhos para as categorias escolhidas." },
  category_products: { label: "Produtos por divisão", hint: "Uma faixa de produtos por categoria escolhida." },
  featured_products: { label: "Produtos em destaque", hint: "Produtos marcados como destaque na ficha." },
};

export const TOP_SECTIONS: TopSectionId[] = ["benefits", "rooms_nav"];
export const HOME_SECTIONS: HomeSectionId[] = ["hero", "popular_categories", "category_products", "featured_products"];

export function isTopSection(id: SectionId): id is TopSectionId {
  return (TOP_SECTIONS as SectionId[]).includes(id);
}

export interface StoreTemplateDefinition {
  key: StoreTemplateKey;
  name: string;
  description: string;
  /** Pontos fortes mostrados no cartão. */
  highlights: string[];
  /** Secções suportadas (vazio = layout fixo, sem configuração de secções). */
  sections: SectionId[];
}

export const STORE_TEMPLATES: StoreTemplateDefinition[] = [
  {
    key: "classic",
    name: "Clássico",
    description: "O aspeto atual da loja FastCRM: destaque, categorias, promoções e catálogo com filtros.",
    highlights: ["Igual à loja atual", "Usa «Mostrar Categorias» das Definições"],
    sections: [],
  },
  {
    key: "furniture",
    name: "Casa & Mobiliário",
    description:
      "Para lojas de mobiliário e decoração: navegação por divisões e subcategorias, atalhos para categorias populares e faixas de produtos por divisão.",
    highlights: ["Divisões e subcategorias", "Faixa de benefícios editável", "Produtos por divisão"],
    sections: [...TOP_SECTIONS, ...HOME_SECTIONS],
  },
];

export const DEFAULT_TEMPLATE_KEY: StoreTemplateKey = "classic";

export function getTemplate(key: string | null | undefined): StoreTemplateDefinition {
  return (STORE_TEMPLATES.find((t) => t.key === key) ?? STORE_TEMPLATES[0])!;
}

export function isTemplateKey(v: unknown): v is StoreTemplateKey {
  return typeof v === "string" && STORE_TEMPLATES.some((t) => t.key === v);
}

export function defaultSections(template: StoreTemplateKey): SectionSetting[] {
  return getTemplate(template).sections.map((id) => ({ id, visible: true }));
}

export function defaultTemplateConfig(template: StoreTemplateKey = DEFAULT_TEMPLATE_KEY): StoreTemplateConfig {
  return {
    version: 1,
    template,
    sections: defaultSections(template),
    benefits: [],
    rooms: [],
    popular: [],
    productSections: [],
    productLayout: DEFAULT_PRODUCT_LAYOUT,
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const cleanText = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

function uniqueIds(v: unknown, max: number): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const x of v) {
    if (typeof x === "string" && UUID_RE.test(x) && !out.includes(x.toLowerCase())) out.push(x.toLowerCase());
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Normaliza o JSON guardado: template desconhecido → Clássico; secções na ordem
 * guardada, sem duplicados, as do template que faltem são acrescentadas no fim;
 * listas limitadas; ids só UUID. Nunca lança.
 */
export function parseTemplateConfig(raw: unknown): StoreTemplateConfig {
  const obj = isObj(raw) ? raw : {};
  const template = isTemplateKey(obj["template"]) ? obj["template"] : DEFAULT_TEMPLATE_KEY;
  const supported = getTemplate(template).sections;

  const sections: SectionSetting[] = [];
  if (Array.isArray(obj["sections"])) {
    for (const s of obj["sections"]) {
      if (!isObj(s)) continue;
      const id = s["id"] as SectionId;
      if (!supported.includes(id) || sections.some((x) => x.id === id)) continue;
      sections.push({ id, visible: s["visible"] !== false });
    }
  }
  for (const id of supported) if (!sections.some((s) => s.id === id)) sections.push({ id, visible: true });
  // Secções do topo ficam sempre no topo, pela ordem do catálogo.
  sections.sort((a, b) => Number(isTopSection(b.id)) - Number(isTopSection(a.id)));
  const top = TOP_SECTIONS.map((id) => sections.find((s) => s.id === id)).filter(Boolean) as SectionSetting[];
  const home = sections.filter((s) => !isTopSection(s.id));

  const benefits: BenefitItem[] = [];
  if (Array.isArray(obj["benefits"])) {
    for (const b of obj["benefits"]) {
      if (!isObj(b)) continue;
      const text = cleanText(b["text"], LIMITS.benefitText);
      if (!text) continue;
      const icon = (BENEFIT_ICONS as readonly string[]).includes(b["icon"] as string) ? (b["icon"] as BenefitIcon) : "sparkles";
      benefits.push({ icon, text });
      if (benefits.length >= LIMITS.benefits) break;
    }
  }

  const productSections: ProductSectionSetting[] = [];
  if (Array.isArray(obj["productSections"])) {
    for (const p of obj["productSections"]) {
      if (!isObj(p) || typeof p["categoryId"] !== "string" || !UUID_RE.test(p["categoryId"])) continue;
      const categoryId = p["categoryId"].toLowerCase();
      if (productSections.some((x) => x.categoryId === categoryId)) continue;
      const title = cleanText(p["title"], LIMITS.sectionTitle);
      productSections.push(title ? { categoryId, title } : { categoryId });
      if (productSections.length >= LIMITS.productSections) break;
    }
  }

  return {
    version: 1,
    template,
    sections: [...top, ...home],
    benefits,
    rooms: uniqueIds(obj["rooms"], LIMITS.rooms),
    popular: uniqueIds(obj["popular"], LIMITS.popular),
    productSections,
    productLayout: isProductLayout(obj["productLayout"]) ? obj["productLayout"] : DEFAULT_PRODUCT_LAYOUT,
  };
}

/** Muda de template mantendo o conteúdo escrito (benefícios, categorias escolhidas). */
export function switchTemplate(config: StoreTemplateConfig, template: StoreTemplateKey): StoreTemplateConfig {
  if (config.template === template) return config;
  return parseTemplateConfig({ ...config, template, sections: defaultSections(template) });
}

/** Move uma secção da página inicial uma posição para cima (-1) ou para baixo (+1). */
export function moveSection(config: StoreTemplateConfig, id: SectionId, delta: -1 | 1): StoreTemplateConfig {
  if (isTopSection(id)) return config;
  const top = config.sections.filter((s) => isTopSection(s.id));
  const home = config.sections.filter((s) => !isTopSection(s.id));
  const i = home.findIndex((s) => s.id === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= home.length) return config;
  const next = [...home];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return { ...config, sections: [...top, ...next] };
}

export function setSectionVisible(config: StoreTemplateConfig, id: SectionId, visible: boolean): StoreTemplateConfig {
  return { ...config, sections: config.sections.map((s) => (s.id === id ? { ...s, visible } : s)) };
}

export function isSectionVisible(config: StoreTemplateConfig, id: SectionId): boolean {
  return config.sections.some((s) => s.id === id && s.visible);
}

/** Comparação estável (após normalizar), para saber se há alterações. */
export function sameConfig(a: unknown, b: unknown): boolean {
  return JSON.stringify(parseTemplateConfig(a)) === JSON.stringify(parseTemplateConfig(b));
}

export interface TemplateRowState {
  draft: unknown | null;
  published: unknown | null;
  published_at: string | null;
}

export interface PublishState {
  /** Template visto hoje pelos clientes (Clássico se nunca foi publicado). */
  activeKey: StoreTemplateKey;
  /** Há configuração publicada (senão a loja usa o aspeto clássico por omissão). */
  hasPublished: boolean;
  /** Template do rascunho. */
  draftKey: StoreTemplateKey;
  /** O rascunho guardado é diferente do publicado. */
  hasUnpublishedChanges: boolean;
}

export function publishState(row: TemplateRowState | null | undefined): PublishState {
  const hasPublished = !!row?.published;
  const published = hasPublished ? parseTemplateConfig(row!.published) : defaultTemplateConfig();
  const draft = row?.draft ? parseTemplateConfig(row.draft) : published;
  return {
    activeKey: published.template,
    hasPublished,
    draftKey: draft.template,
    hasUnpublishedChanges: !row?.draft ? false : !hasPublished || !sameConfig(draft, published),
  };
}

/** Resumo para o diálogo de confirmação: o que muda na loja pública. */
export function publishSummary(row: TemplateRowState | null | undefined): string[] {
  const state = publishState(row);
  const draft = parseTemplateConfig(row?.draft);
  const lines: string[] = [];
  if (state.activeKey !== draft.template) {
    lines.push(`O template ativo passa de «${getTemplate(state.activeKey).name}» para «${getTemplate(draft.template).name}».`);
  } else {
    lines.push(`Mantém o template «${getTemplate(draft.template).name}» com as alterações do rascunho.`);
  }
  const activeLayout = (state.hasPublished ? parseTemplateConfig(row?.published) : defaultTemplateConfig()).productLayout;
  if (activeLayout !== draft.productLayout) {
    lines.push(
      `A página de produto passa de «${getProductLayout(activeLayout).name}» para «${getProductLayout(draft.productLayout).name}».`,
    );
  }
  if (state.hasPublished) lines.push("A configuração publicada atual é substituída. Pode voltar a publicar outra versão quando quiser.");
  else lines.push("É a primeira publicação de um template nesta loja.");
  return lines;
}

/** Parâmetros de pré-visualização no endereço da loja (`?template_preview=draft&template=…`). */
export const PREVIEW_PARAM = "template_preview";
export const PREVIEW_TEMPLATE_PARAM = "template";
export const PREVIEW_PRODUCT_LAYOUT_PARAM = "product_layout";

export function buildPreviewUrl(storePath: string, template?: StoreTemplateKey, productLayout?: ProductLayout): string {
  const base = storePath.replace(/\/$/, "");
  const params = new URLSearchParams({ [PREVIEW_PARAM]: "draft" });
  if (template) params.set(PREVIEW_TEMPLATE_PARAM, template);
  if (productLayout) params.set(PREVIEW_PRODUCT_LAYOUT_PARAM, productLayout);
  return `${base}?${params.toString()}`;
}

export interface PreviewRequest {
  enabled: boolean;
  template?: StoreTemplateKey | undefined;
  productLayout?: ProductLayout | undefined;
}

export function readPreviewRequest(params: URLSearchParams): PreviewRequest {
  if (params.get(PREVIEW_PARAM) !== "draft") return { enabled: false };
  const t = params.get(PREVIEW_TEMPLATE_PARAM);
  const l = params.get(PREVIEW_PRODUCT_LAYOUT_PARAM);
  return {
    enabled: true,
    ...(isTemplateKey(t) ? { template: t } : {}),
    ...(isProductLayout(l) ? { productLayout: l } : {}),
  };
}

/**
 * Configuração a aplicar na loja pública.
 *  - Normal: só a publicada (sem registo/publicação → Clássico = loja atual).
 *  - Pré-visualização (membros): o rascunho, com o template pedido no endereço.
 */
export function resolveStorefrontConfig(input: {
  published: unknown | null | undefined;
  draft?: unknown | null;
  preview: PreviewRequest;
}): { config: StoreTemplateConfig; isPreview: boolean } {
  if (input.preview.enabled && input.draft !== undefined) {
    const base = parseTemplateConfig(input.draft ?? input.published ?? null);
    const switched = input.preview.template ? switchTemplate(base, input.preview.template) : base;
    const config = input.preview.productLayout ? { ...switched, productLayout: input.preview.productLayout } : switched;
    return { config, isPreview: true };
  }
  return { config: input.published ? parseTemplateConfig(input.published) : defaultTemplateConfig(), isPreview: false };
}

/** Cor de texto legível (preto/branco) sobre uma cor de fundo #rrggbb (WCAG, luminância relativa). */
export function readableTextColor(hex: string | null | undefined): "#000000" | "#ffffff" {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || "").trim());
  if (!m) return "#ffffff";
  const n = parseInt(m[1]!, 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const L = 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
  // Contraste com branco = 1.05/(L+0.05); com preto = (L+0.05)/0.05
  return 1.05 / (L + 0.05) >= (L + 0.05) / 0.05 ? "#ffffff" : "#000000";
}
