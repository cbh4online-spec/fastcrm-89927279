/**
 * Configuração da ficha de produto pública (guardada em store_settings.product_page_config).
 * Fonte única de verdade partilhada entre backoffice e loja pública.
 *
 * Tudo aqui é por loja (uma linha de store_settings por workspace): nenhum valor de uma loja
 * concreta (prazo, código de desconto, bundles) pode ficar fixo no código.
 */
import {
  cleanLeadTime,
  parseStoreAvailability,
  STORE_LEAD_TIME_MODES,
  type StoreAvailabilityMode,
  type StoreLeadTimeMode,
} from "@/lib/store/storeAvailability";
import { parseQuoteAboveAmount } from "@/lib/store/purchaseRules";
import {
  parseAttributeFilterModes,
  type AttributeFilterModes,
} from "@/lib/store/attributeFacets";
import { parseFaviconUrl } from "@/lib/store/storeFavicon";
import {
  DEFAULT_COMMUNITY,
  parseCommunityConfig,
  type CommunityConfig,
} from "@/lib/store/community";
import { parseStoreHomeTitle } from "@/lib/store/storeSeoTitle";
import { DEFAULT_STORE_THEME, parseStoreThemeConfig, type StoreThemeConfig } from "@/lib/store/storeTheme";
import {
  DEFAULT_WHATSAPP_BUTTON,
  parseWhatsAppButtonConfig,
  type WhatsAppButtonConfig,
} from "@/lib/store/whatsappButton";

/** Estado predefinido da loja (aplicado aos produtos sem estado próprio). */
export interface StoreAvailabilityDefaultConfig {
  mode: StoreAvailabilityMode;
}

/** Prazo por estado, usado pelos produtos sem prazo próprio. Vazio = «prazo a confirmar». */
export type StoreLeadTimesConfig = Partial<Record<StoreLeadTimeMode, string>>;

export type ExitPopupTrigger = "exit_intent" | "delay";
export type ExitPopupPages = "home" | "home_and_products";

/** Pop-up promocional da loja: se aparece e em que condições. */
export interface ExitPopupConfig {
  enabled: boolean;
  /** exit_intent = ao tentar sair (rato para fora no computador, subida rápida no telemóvel); delay = após N segundos. */
  trigger: ExitPopupTrigger;
  delay_seconds: number;
  pages: ExitPopupPages;
  headline: string;
  message: string;
  /** Código de um cupão desta loja (Cupões); vazio = pop-up sem código. */
  discount_code: string;
  /** Dias até voltar a mostrar ao mesmo visitante; 0 = uma vez por sessão do browser. */
  frequency_days: number;
}

export const EXIT_POPUP_LIMITS = {
  delayMin: 3,
  delayMax: 120,
  frequencyMax: 90,
  headlineMax: 80,
  messageMax: 240,
  codeMax: 40,
} as const;

export const DEFAULT_EXIT_POPUP: ExitPopupConfig = {
  enabled: false,
  trigger: "exit_intent",
  delay_seconds: 15,
  pages: "home",
  headline: "Antes de sair",
  message: "",
  discount_code: "",
  frequency_days: 0,
};

export interface ProductPageConfig {
  /** Faixa de confiança */
  trust_enabled: boolean;
  trust_delivery: boolean;
  trust_free_shipping: boolean;
  trust_returns: boolean;
  trust_secure_payment: boolean;
  trust_support: boolean;
  trust_returns_text: string;
  trust_support_text: string;
  /** Blocos da ficha */
  decision_nudge_enabled: boolean;
  sections_enabled: boolean;
  bundles_enabled: boolean;
  cheaper_alternatives_enabled: boolean;
  qa_enabled: boolean;
  /** Permitir submissão pública de perguntas (mantém moderação) */
  qa_allow_questions: boolean;
  /** Painel de decisão: escolha entre compra direta e proposta de preço */
  purchase_modes_enabled: boolean;
  /** Painel de decisão: bloco de contacto com a loja */
  seller_contact_enabled: boolean;
  /** Pop-up promocional (desligado por omissão). */
  exit_popup: ExitPopupConfig;
  /** Disponibilidade aplicada aos produtos sem disponibilidade própria; null = regra de stock. */
  availability_default: StoreAvailabilityDefaultConfig | null;
  /** Prazos da loja por estado (Em stock, Entrega rápida, Por encomenda). */
  lead_times: StoreLeadTimesConfig;
  /** Tema claro/escuro da loja (independente do CRM). Por omissão: claro, sem escolha do visitante. */
  store_theme: StoreThemeConfig;
  /** Preço (com as regras da loja) a partir do qual o botão de compra passa a «Pedir proposta»; null = nunca. */
  quote_above_amount: number | null;
  /**
   * Tipo de filtro por característica no catálogo (caixas, barra de intervalo ou escondida).
   * Guarda só o que difere do padrão de `STORE_ATTRIBUTES`; vazio = padrão.
   */
  attribute_filter_modes: AttributeFilterModes;
  /** Botão flutuante do WhatsApp na loja pública (desligado por omissão). */
  whatsapp_button: WhatsAppButtonConfig;
  /** Comunidade da loja no Telegram (desligada por omissão). */
  community: CommunityConfig;
  /** Ícone do separador do browser (favicon); vazio = ícone da plataforma. */
  favicon_url: string;
  /** Título da página inicial no Google e no separador; vazio = nome da loja. */
  seo_home_title: string;
}

export const DEFAULT_PRODUCT_PAGE_CONFIG: ProductPageConfig = {
  trust_enabled: true,
  trust_delivery: true,
  trust_free_shipping: true,
  trust_returns: true,
  trust_secure_payment: true,
  trust_support: true,
  trust_returns_text: "14 dias para devolver (direito de livre resolução)",
  trust_support_text: "Respondemos a todas as questões",
  decision_nudge_enabled: true,
  sections_enabled: true,
  bundles_enabled: true,
  cheaper_alternatives_enabled: true,
  qa_enabled: true,
  qa_allow_questions: true,
  purchase_modes_enabled: true,
  seller_contact_enabled: true,
  exit_popup: DEFAULT_EXIT_POPUP,
  availability_default: null,
  lead_times: {},
  store_theme: DEFAULT_STORE_THEME,
  quote_above_amount: null,
  attribute_filter_modes: {},
  whatsapp_button: DEFAULT_WHATSAPP_BUTTON,
  community: DEFAULT_COMMUNITY,
  favicon_url: "",
  seo_home_title: "",
};

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function cleanText(v: unknown, max: number, fallback: string): string {
  if (typeof v !== "string") return fallback;
  return v.replace(/\s+/g, " ").trim().slice(0, max);
}

/** Normaliza o pop-up. Aceita o campo antigo exit_popup_enabled (PR 94) como «ligado». */
export function parseExitPopupConfig(raw: unknown, legacyEnabled?: unknown): ExitPopupConfig {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_EXIT_POPUP;
  const enabled =
    typeof obj["enabled"] === "boolean" ? obj["enabled"] : typeof legacyEnabled === "boolean" ? legacyEnabled : d.enabled;
  return {
    enabled,
    trigger: obj["trigger"] === "delay" ? "delay" : "exit_intent",
    delay_seconds: clampInt(obj["delay_seconds"], EXIT_POPUP_LIMITS.delayMin, EXIT_POPUP_LIMITS.delayMax, d.delay_seconds),
    pages: obj["pages"] === "home_and_products" ? "home_and_products" : "home",
    headline: cleanText(obj["headline"], EXIT_POPUP_LIMITS.headlineMax, d.headline) || d.headline,
    message: cleanText(obj["message"], EXIT_POPUP_LIMITS.messageMax, d.message),
    discount_code: cleanText(obj["discount_code"], EXIT_POPUP_LIMITS.codeMax, "").toUpperCase().replace(/\s/g, ""),
    frequency_days: clampInt(obj["frequency_days"], 0, EXIT_POPUP_LIMITS.frequencyMax, d.frequency_days),
  };
}

/** O pop-up só aparece se estiver ligado e tiver algo a mostrar (mensagem ou código). */
export function exitPopupHasContent(cfg: ExitPopupConfig): boolean {
  return cfg.enabled && (cfg.message.length > 0 || cfg.discount_code.length > 0);
}

/** Deve aparecer nesta página? */
export function exitPopupAppliesTo(cfg: ExitPopupConfig, page: "home" | "product"): boolean {
  if (!exitPopupHasContent(cfg)) return false;
  return page === "home" || cfg.pages === "home_and_products";
}

/** Normaliza o estado predefinido para o formato guardado. */
export function parseAvailabilityDefaultConfig(raw: unknown): StoreAvailabilityDefaultConfig | null {
  const parsed = parseStoreAvailability(raw);
  return parsed ? { mode: parsed.mode } : null;
}

/**
 * Normaliza os prazos por estado. Compatibilidade: o prazo guardado junto do estado
 * predefinido (availability_default.lead_time, PR 100) passa a ser o prazo desse estado.
 */
export function parseLeadTimesConfig(raw: unknown, legacyDefault?: unknown): StoreLeadTimesConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out: StoreLeadTimesConfig = {};
  for (const m of STORE_LEAD_TIME_MODES) {
    const t = cleanLeadTime(obj[m]);
    if (t) out[m] = t;
  }
  const legacy = parseStoreAvailability(legacyDefault);
  if (legacy?.leadTime && (legacy.mode === "in_stock" || legacy.mode === "quick_delivery" || legacy.mode === "made_to_order") && !out[legacy.mode]) {
    out[legacy.mode] = legacy.leadTime;
  }
  return out;
}

/** Normaliza o JSON guardado, aplicando defaults a campos em falta. */
export function parseProductPageConfig(raw: unknown): ProductPageConfig {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const bool = (key: keyof ProductPageConfig) =>
    typeof obj[key] === "boolean" ? (obj[key] as boolean) : (DEFAULT_PRODUCT_PAGE_CONFIG[key] as boolean);
  const text = (key: keyof ProductPageConfig) => {
    const v = obj[key];
    return typeof v === "string" && v.trim().length > 0 ? v.trim() : (DEFAULT_PRODUCT_PAGE_CONFIG[key] as string);
  };

  return {
    trust_enabled: bool("trust_enabled"),
    trust_delivery: bool("trust_delivery"),
    trust_free_shipping: bool("trust_free_shipping"),
    trust_returns: bool("trust_returns"),
    trust_secure_payment: bool("trust_secure_payment"),
    trust_support: bool("trust_support"),
    trust_returns_text: text("trust_returns_text"),
    trust_support_text: text("trust_support_text"),
    decision_nudge_enabled: bool("decision_nudge_enabled"),
    sections_enabled: bool("sections_enabled"),
    bundles_enabled: bool("bundles_enabled"),
    cheaper_alternatives_enabled: bool("cheaper_alternatives_enabled"),
    qa_enabled: bool("qa_enabled"),
    qa_allow_questions: bool("qa_allow_questions"),
    purchase_modes_enabled: bool("purchase_modes_enabled"),
    seller_contact_enabled: bool("seller_contact_enabled"),
    exit_popup: parseExitPopupConfig(obj["exit_popup"], obj["exit_popup_enabled"]),
    availability_default: parseAvailabilityDefaultConfig(obj["availability_default"]),
    lead_times: parseLeadTimesConfig(obj["lead_times"], obj["availability_default"]),
    store_theme: parseStoreThemeConfig(obj["store_theme"]),
    quote_above_amount: parseQuoteAboveAmount(obj["quote_above_amount"]),
    attribute_filter_modes: parseAttributeFilterModes(
      obj["attribute_filter_modes"],
    ),
    whatsapp_button: parseWhatsAppButtonConfig(obj["whatsapp_button"]),
    community: parseCommunityConfig(obj["community"]),
    favicon_url: parseFaviconUrl(obj["favicon_url"]),
    seo_home_title: parseStoreHomeTitle(obj["seo_home_title"]),
  };
}
