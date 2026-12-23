/**
 * Comunidade da loja no Telegram, por loja (store_settings.product_page_config.community).
 * Desligada por omissão; nome, textos, ligação e cores são sempre os que a loja escreveu.
 */
export const COMMUNITY_LOCATIONS = [
  "home_banner",
  "main_menu",
  "product_page",
  "order_confirmation",
  "footer",
] as const;

export type CommunityLocation = (typeof COMMUNITY_LOCATIONS)[number];

export const COMMUNITY_LOCATION_LABELS: Record<CommunityLocation, string> = {
  home_banner: "Banner na página inicial",
  main_menu: "Botão «Comunidade» no menu",
  product_page: "Convite na ficha de produto",
  order_confirmation: "Convite na confirmação de encomenda",
  footer: "Ligação no rodapé",
};

export interface CommunityConfig {
  enabled: boolean;
  /** Ligação de adesão (https://t.me/…); vazio = por indicar. */
  url: string;
  name: string;
  headline: string;
  message: string;
  cta: string;
  background_color: string;
  accent_color: string;
  locations: Record<CommunityLocation, boolean>;
}

export const COMMUNITY_LIMITS = {
  name: 60,
  headline: 90,
  message: 240,
  cta: 40,
} as const;

export const DEFAULT_COMMUNITY: CommunityConfig = {
  enabled: false,
  url: "",
  name: "",
  headline: "Junte-se à nossa comunidade",
  message: "Receba novidades e oportunidades diretamente no Telegram.",
  cta: "Aderir gratuitamente",
  background_color: "#111827",
  accent_color: "#2563EB",
  locations: {
    home_banner: true,
    main_menu: true,
    product_page: true,
    order_confirmation: true,
    footer: true,
  },
};

/** Só ligações https do Telegram com destino; qualquer outra coisa fica vazia. */
export function parseTelegramUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  try {
    const url = new URL(raw.trim());
    return url.protocol === "https:" &&
      ["t.me", "telegram.me"].includes(url.hostname) &&
      !url.username &&
      !url.port &&
      url.pathname.length > 1
      ? url.href
      : "";
  } catch {
    return "";
  }
}

export function parseCommunityConfig(raw: unknown): CommunityConfig {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const text = (key: keyof typeof COMMUNITY_LIMITS) => {
    const value = obj[key];
    return typeof value === "string" && value.trim()
      ? value.replace(/\s+/g, " ").trim().slice(0, COMMUNITY_LIMITS[key])
      : DEFAULT_COMMUNITY[key];
  };
  const color = (key: "background_color" | "accent_color") => {
    const value = obj[key];
    return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
      ? value
      : DEFAULT_COMMUNITY[key];
  };
  const stored = (
    obj["locations"] && typeof obj["locations"] === "object"
      ? obj["locations"]
      : {}
  ) as Record<string, unknown>;
  return {
    enabled: obj["enabled"] === true,
    url: parseTelegramUrl(obj["url"]),
    name: text("name"),
    headline: text("headline"),
    message: text("message"),
    cta: text("cta"),
    background_color: color("background_color"),
    accent_color: color("accent_color"),
    locations: Object.fromEntries(
      COMMUNITY_LOCATIONS.map((l) => [l, stored[l] !== false]),
    ) as Record<CommunityLocation, boolean>,
  };
}

/** Aparece neste ponto da loja? */
export function communityAppearsAt(
  config: CommunityConfig,
  location: CommunityLocation,
): boolean {
  return config.enabled && !!config.url && config.locations[location];
}
