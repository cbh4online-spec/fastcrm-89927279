/**
 * Secções opcionais da página inicial da loja, controladas em
 * Definições da Loja → Geral (store_settings, exposto pela view public_store_settings).
 */
export interface StorefrontSectionSettings {
  show_categories?: boolean | null | undefined;
}

/**
 * Cards de categorias (faixa no topo + grelha da página inicial).
 * `undefined` = definições ainda a carregar: não mostra, para evitar que os cards
 * apareçam e desapareçam. `null` (loja sem registo) ou coluna nula = valor por omissão (mostrar).
 */
export function shouldShowCategoryCards(settings: StorefrontSectionSettings | null | undefined): boolean {
  if (settings === undefined) return false;
  return settings?.show_categories !== false;
}
