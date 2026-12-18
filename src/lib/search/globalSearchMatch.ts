import { normalizeSearchTerm } from "./normalize";
import { matchesPhoneDigits, onlyDigits, phoneQueryDigits } from "./phoneSearch";
/**
 * Correspondência da pesquisa global (lupa): texto, telefone e NIF normalizados.
 * "913 428 951", "+351 913 428 951" e "00351913428951" encontram "+351913428951".
 */
export interface SearchFields {
  text?: Array<string | null | undefined> | undefined;
  phones?: Array<string | null | undefined> | undefined;
  taxIds?: Array<string | null | undefined> | undefined;
}

export function matchesGlobalSearch(rawQuery: string, fields: SearchFields): boolean {
  const q = normalizeSearchTerm(rawQuery);
  if (!q) return true;
  if ((fields.text ?? []).some((t) => t && normalizeSearchTerm(t).includes(q))) return true;

  // Só tratar como número se a pesquisa for essencialmente numérica.
  const qd = phoneQueryDigits(q);
  if (!qd) return false;
  if (matchesPhoneDigits(fields.phones ?? [], qd)) return true;
  if ((fields.taxIds ?? []).some((t) => t && onlyDigits(t).includes(onlyDigits(q)))) return true;
  return false;
}
