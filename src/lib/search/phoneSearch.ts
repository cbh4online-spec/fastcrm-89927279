/**
 * Pesquisa por telefone, tolerante ao formato.
 * "+351 964 449 703", "964 449 703", "00351964449703" e números colados do
 * WhatsApp ou do telemóvel (que trazem caracteres invisíveis) encontram
 * "+351964449703", e o inverso.
 */

// Marcas de direção e outros caracteres invisíveis que vêm agarrados a números copiados.
const INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;
const ODD_SPACES = /[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g;

/** Remove caracteres invisíveis e converte espaços especiais em espaços normais. */
export function stripInvisible(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(INVISIBLE, "").replace(ODD_SPACES, " ");
}

export function onlyDigits(value: unknown): string {
  return String(value ?? "").replace(/\D/g, "");
}

/** Dígitos do número sem "00" inicial nem indicativo português. */
export function corePhoneDigits(value: unknown): string {
  let d = onlyDigits(value);
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("351") && d.length === 12) d = d.slice(3);
  return d;
}

/**
 * Dígitos a procurar quando a pesquisa é essencialmente um número
 * (dígitos, espaços, +, parênteses, pontos, hífenes ou barras); senão null.
 */
export function phoneQueryDigits(rawQuery: unknown): string | null {
  const q = stripInvisible(rawQuery).trim();
  if (!q) return null;
  if (q.replace(/[\s+()./-]/g, "").replace(/^pt/i, "") !== onlyDigits(q)) return null;
  const d = corePhoneDigits(q);
  return d.length >= 3 ? d : null;
}

/** true se algum dos valores contém o número pesquisado, seja qual for o formato. */
export function matchesPhoneDigits(values: unknown[], queryDigits: string): boolean {
  return values.some((v) => v !== null && v !== undefined && v !== "" && corePhoneDigits(v).includes(queryDigits));
}

/**
 * Padrão ilike para procurar o número na base de dados mesmo que esteja
 * guardado com espaços ou pontuação ("964 449 703"). Com poucos dígitos
 * procura-os seguidos, para não devolver resultados a mais.
 */
export function phoneIlikePattern(queryDigits: string): string {
  return queryDigits.length >= 7 ? `%${queryDigits.split("").join("%")}%` : `%${queryDigits}%`;
}
