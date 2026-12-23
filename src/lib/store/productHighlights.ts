/**
 * Pontos-chave da ficha pública («Sobre este produto» no modo empilhado, lista junto
 * ao título no modo «Técnico (separadores)»). Uma só regra para os dois modos, para
 * mostrarem exatamente os mesmos textos:
 *  1. benefícios do produto (ou do AI Commerce, já resolvidos em productContent);
 *  2. se faltarem, especificações-chave já públicas;
 *  3. sem nada disso, a descrição curta como ponto único.
 * Nada é inventado nem lido do fornecedor em bruto.
 */
export const PRODUCT_HIGHLIGHTS_MAX = 5;

const PRIORITY_SPEC_KEYS = [
  "marca",
  "brand",
  "proteção",
  "protection",
  "ip",
  "connectivity",
  "conectividade",
  "resolution",
  "resolução",
];

export function resolveProductHighlights(input: {
  benefits?: string[] | null | undefined;
  shortDescription?: string | null | undefined;
  specs?: Record<string, string> | null | undefined;
  maxItems?: number | undefined;
}): string[] {
  const maxItems = input.maxItems ?? PRODUCT_HIGHLIGHTS_MAX;
  const highlights: string[] = [];

  if (input.benefits && input.benefits.length > 0) {
    highlights.push(...input.benefits.slice(0, maxItems));
  }

  if (highlights.length < maxItems && input.specs) {
    for (const key of PRIORITY_SPEC_KEYS) {
      if (highlights.length >= maxItems) break;
      const val = input.specs[key] || input.specs[key.toLowerCase()];
      if (val && val.trim()) {
        const label = key.charAt(0).toUpperCase() + key.slice(1);
        highlights.push(`${label}: ${val}`);
      }
    }
  }

  if (highlights.length === 0 && input.shortDescription) {
    highlights.push(input.shortDescription);
  }

  return highlights;
}
