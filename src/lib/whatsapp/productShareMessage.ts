/**
 * Mensagem de partilha de produto por WhatsApp (diálogo «Enviar produto por WhatsApp»).
 *
 * Regras:
 * - O preço é sempre o `base_price` da ficha, tal como está guardado.
 * - O rótulo de IVA segue `tax_included` da ficha: «IVA incluído» ou «+ IVA».
 * - A imagem é a imagem principal da ficha (`images[primary_image_index]`).
 * - O link no texto passa pelo og-proxy, para que a pré-visualização do WhatsApp
 *   mostre a imagem e o nome do produto em vez da imagem genérica do FastCRM.
 */

export interface ProductShareRecommendation {
  name: string;
  price: number | null;
  taxIncluded?: boolean | null | undefined;
  link: string | null;
}

export interface ProductShareMessageInput {
  contactName?: string | null | undefined;
  productName?: string | null | undefined;
  price?: number | null | undefined;
  taxIncluded?: boolean | null | undefined;
  productLink?: string | null | undefined;
  shortDescription?: string | null | undefined;
  recommendations?: ProductShareRecommendation[] | undefined;
  embedLink?: boolean | undefined;
}

/** 1234.5 → "1234,50 €" (formato pt-PT, só espaços normais). */
export function formatEuroPt(value: number): string {
  const [int, dec] = Math.abs(value).toFixed(2).split(".");
  const grouped = int!.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${value < 0 ? "-" : ""}${grouped},${dec} €`;
}

/** Preço da ficha com indicação explícita de IVA. */
export function formatProductPrice(price: number | null | undefined, taxIncluded: boolean | null | undefined): string | null {
  if (typeof price !== "number" || !Number.isFinite(price)) return null;
  return `${formatEuroPt(price)} (${taxIncluded ? "IVA incluído" : "+ IVA"})`;
}

/** Imagem principal da ficha; recorre à primeira imagem válida quando o índice não serve. */
export function resolvePrimaryImage(
  images: unknown,
  primaryIndex?: number | null,
): string | null {
  if (!Array.isArray(images)) return null;
  const valid = images.filter((u): u is string => typeof u === "string" && /^https?:\/\//i.test(u.trim()));
  if (valid.length === 0) return null;
  const idx = typeof primaryIndex === "number" ? primaryIndex : 0;
  const candidate = images[idx];
  if (typeof candidate === "string" && /^https?:\/\//i.test(candidate.trim())) return candidate.trim();
  return valid[0]!.trim();
}

/**
 * Link de partilha que serve meta tags do produto aos crawlers (WhatsApp, Facebook…)
 * e redireciona as pessoas para a página do produto na loja.
 */
export function buildProductShareLink(projectId: string, workspaceSlug: string, productId: string): string {
  const slug = `${workspaceSlug}/${productId}`;
  return `https://${projectId}.supabase.co/functions/v1/og-proxy?type=product&slug=${encodeURIComponent(slug)}`;
}

export function buildProductShareMessage(opts: ProductShareMessageInput): string {
  const firstName = opts.contactName ? opts.contactName.trim().split(/\s+/)[0] : null;
  const greet = firstName ? `Olá ${firstName} 👋` : "Olá 👋";
  const shortDescription = opts.shortDescription?.trim();
  const clippedDescription = shortDescription && shortDescription.length > 220
    ? `${shortDescription.slice(0, 217).trim()}...`
    : shortDescription;
  const price = formatProductPrice(opts.price, opts.taxIncluded);

  const lines: string[] = [greet, ""];
  if (opts.productName) lines.push(`📦 *${opts.productName}*`);
  if (price) lines.push(`💶 *${price}*`);
  if (opts.productLink && opts.embedLink !== false) {
    lines.push(`🛒 Comprar agora: ${opts.productLink}`);
  }
  if (clippedDescription) {
    lines.push("", clippedDescription);
  }
  if (opts.recommendations && opts.recommendations.length > 0) {
    lines.push("", "✨ *Pode também gostar:*");
    for (const r of opts.recommendations) {
      const p = formatProductPrice(r.price, r.taxIncluded);
      lines.push(`• ${r.name}${p ? ` — ${p}` : ""}`);
      if (r.link) lines.push(`  ${r.link}`);
    }
  }
  lines.push("", "Se quiser, posso ajudar com a compra ou esclarecer qualquer dúvida.");
  return lines.join("\n");
}

/** Texto do envio assistido: acrescenta o link de compra se a mensagem ainda não o tiver. */
export function buildAssistedText(message: string, link: string | null | undefined): string {
  if (!link || message.includes(link)) return message;
  return `${message}\n\n🛒 Comprar agora: ${link}`;
}
