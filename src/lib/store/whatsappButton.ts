/**
 * Botões de ajuda da loja pública (assistente «Precisa de ajuda?» e WhatsApp), por loja (store_settings.product_page_config.whatsapp_button).
 * Por omissão só o assistente aparece; o número é sempre o que a loja escreveu, nunca um valor fixo no código.
 */
export type WhatsAppButtonPosition = "left" | "right";

export interface WhatsAppButtonConfig {
  enabled: boolean;
  /** Número internacional (E.164, ex.: +351912345678); vazio = por indicar. */
  phone: string;
  /** Mensagem que o cliente encontra já escrita. */
  message: string;
  position: WhatsAppButtonPosition;
  /** Mostrar o assistente de IA («Precisa de ajuda?»); true quando a loja nunca escolheu. */
  show_advisor: boolean;
}

/** Escolha apresentada nas definições da loja. */
export type StoreHelpChoice = "advisor" | "whatsapp" | "both" | "none";

export function helpChoiceOf(
  config: Pick<WhatsAppButtonConfig, "enabled" | "show_advisor">,
): StoreHelpChoice {
  if (config.enabled) return config.show_advisor ? "both" : "whatsapp";
  return config.show_advisor ? "advisor" : "none";
}

export function helpChoiceFlags(
  choice: StoreHelpChoice,
): Pick<WhatsAppButtonConfig, "enabled" | "show_advisor"> {
  return {
    enabled: choice === "whatsapp" || choice === "both",
    show_advisor: choice === "advisor" || choice === "both",
  };
}

export const WHATSAPP_MESSAGE_MAX = 300;

export const DEFAULT_WHATSAPP_BUTTON: WhatsAppButtonConfig = {
  enabled: false,
  phone: "",
  message: "Olá! Gostava de receber mais informações.",
  position: "right",
  show_advisor: true,
};

export function parseWhatsAppButtonConfig(raw: unknown): WhatsAppButtonConfig {
  const obj =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const phone =
    typeof obj["phone"] === "string" ? obj["phone"].replace(/[^\d+]/g, "") : "";
  return {
    enabled: obj["enabled"] === true,
    phone: /^\+\d{8,15}$/.test(phone) ? phone : "",
    message:
      typeof obj["message"] === "string"
        ? obj["message"].trim().slice(0, WHATSAPP_MESSAGE_MAX)
        : DEFAULT_WHATSAPP_BUTTON.message,
    position: obj["position"] === "left" ? "left" : "right",
    show_advisor: obj["show_advisor"] !== false,
  };
}

export interface WhatsAppButtonProduct {
  name: string;
  sku?: string | null | undefined;
}

/** Ligação wa.me com a mensagem da loja e, na ficha, o produto e o endereço da página. */
export function whatsAppButtonUrl(
  config: WhatsAppButtonConfig,
  product?: WhatsAppButtonProduct | undefined,
  pageUrl?: string | undefined,
): string | null {
  if (!config.enabled || !config.phone) return null;
  const productText = product
    ? [
        `Produto: ${product.name}${product.sku ? ` (ref. ${product.sku})` : ""}`,
        pageUrl,
      ]
        .filter(Boolean)
        .join("\n")
    : "";
  const text = [config.message, productText].filter(Boolean).join("\n\n");
  return `https://wa.me/${config.phone.slice(1)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
