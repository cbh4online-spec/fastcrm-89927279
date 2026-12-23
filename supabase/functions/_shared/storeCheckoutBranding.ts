// Partilhado com a loja (src/lib/store/storeCheckoutBranding.ts reexporta, para os testes).
import { parseFaviconUrl } from "./storeFavicon.ts";

/** Primeira versão da API da Stripe que aceita `branding_settings` nas sessões de checkout. */
export const STRIPE_BRANDING_API_VERSION = "2025-09-30.clover";

type StripeImage = { type: "url"; url: string };

export interface StoreCheckoutBranding {
  display_name?: string;
  logo?: StripeImage;
  icon?: StripeImage;
}

/** A Stripe recusa a sessão se o caminho da imagem não acabar numa destas extensões (WebP fica de fora). */
function stripeImage(raw: unknown): StripeImage | undefined {
  const url = parseFaviconUrl(raw);
  if (!url || !/\.(png|jpe?g|svg)$/i.test(new URL(url).pathname))
    return undefined;
  return { type: "url", url };
}

/**
 * Marca da loja na página de pagamento da Stripe, só para aquela sessão. A conta Stripe pode servir
 * vários sites, por isso a identidade definida na conta nunca é alterada. `null` = usa a da conta.
 */
export function storeCheckoutBranding(
  settings:
    | {
        store_name?: unknown;
        logo_url?: unknown;
        product_page_config?: unknown;
      }
    | null
    | undefined,
): StoreCheckoutBranding | null {
  const name =
    typeof settings?.store_name === "string" ? settings.store_name.trim() : "";
  // Sem nome, um ícone da loja ao lado do nome de outra marca só confundia o cliente.
  if (!name) return null;
  const page = settings?.product_page_config;
  const favicon =
    page && typeof page === "object"
      ? (page as Record<string, unknown>)["favicon_url"]
      : undefined;
  const logo = stripeImage(settings?.logo_url);
  const icon = stripeImage(favicon);
  return {
    display_name: name,
    ...(logo ? { logo } : {}),
    ...(icon ? { icon } : {}),
  };
}

type CreateSession<T> = (
  config: Record<string, unknown>,
  options?: { apiVersion: string },
) => Promise<T>;

/**
 * Cria a sessão com a marca da loja. Se a Stripe recusar o pedido (por exemplo, uma imagem inválida),
 * repete-o sem a marca: a aparência nunca pode impedir um pagamento. Os outros erros seguem.
 */
export async function createBrandedCheckoutSession<T>(
  create: CreateSession<T>,
  config: Record<string, unknown>,
  branding: StoreCheckoutBranding | null,
  onRejected?: (message: string) => void,
): Promise<T> {
  // Nas subscrições, a versão mais recente da API muda também o modo de faturação por omissão.
  if (!branding || config["mode"] !== "payment") return create(config);
  try {
    return await create(
      { ...config, branding_settings: branding },
      { apiVersion: STRIPE_BRANDING_API_VERSION },
    );
  } catch (error) {
    const { type, message } = (error ?? {}) as {
      type?: string;
      message?: string;
    };
    if (type !== "StripeInvalidRequestError") throw error;
    onRejected?.(message ?? "");
    return create(config);
  }
}
