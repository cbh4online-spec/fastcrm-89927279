const ORIGINAL = "/storage/v1/object/public/";
const RESIZED = "/storage/v1/render/image/public/";

/** Largura pedida para os cartões: chega para um telemóvel com ecrã de alta resolução em duas colunas. */
export const STORE_CARD_IMAGE_WIDTH = 600;

/**
 * Endereço da versão reduzida de uma fotografia guardada no Supabase (WebP, poucos KB em vez do original).
 * As de outros servidores ficam como estão. O Supabase cobra por fotografia original distinta reduzida em cada
 * mês, por isso usa-se só na fotografia principal dos produtos em listas.
 */
export function storeCardImageUrl(url: string): string {
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\//.test(url)) return url;
  if (!url.includes(ORIGINAL) || url.includes("?") || /\.(svg|gif)$/i.test(url))
    return url;
  return `${url.replace(ORIGINAL, RESIZED)}?width=${STORE_CARD_IMAGE_WIDTH}&quality=75`;
}
