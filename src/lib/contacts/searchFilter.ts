import { phoneIlikePattern, phoneQueryDigits, stripInvisible } from "@/lib/search/phoneSearch";

/**
 * Torna o texto seguro para filtros ilike dentro de .or(...): vírgulas e parênteses
 * partem o filtro, por isso passam a "_" (qualquer carácter), e "Silva, Lda" continua
 * a encontrar "Silva, Lda".
 */
export function sanitizeIlikeTerm(raw: unknown): string {
  const clean = stripInvisible(raw).replace(/\s+/g, " ").trim();
  if (!clean.replace(/[,()\s]/g, "")) return "";
  return clean.replace(/[\\%_]/g, (m) => `\\${m}`).replace(/[,()]/g, "_");
}

/**
 * Para .ilike(coluna, ...) direto: limpa espaços e caracteres invisíveis e escapa % e _,
 * mas mantém vírgulas e parênteses, que aí são texto normal ("Pack (10)").
 */
export function escapeIlikeTerm(raw: unknown): string {
  return stripInvisible(raw)
    .replace(/[\\%_]/g, (m) => `\\${m}`)
    .replace(/\s+/g, " ")
    .trim();
}

/** Filtros de telefone: o número em qualquer formato, se a pesquisa for um número. */
function phoneFilters(raw: string, columns: string[]): string[] {
  const digits = phoneQueryDigits(raw);
  if (!digits) return [];
  const pattern = phoneIlikePattern(digits);
  return columns.map((c) => `${c}.ilike.${pattern}`);
}

export function buildContactSearchOr(raw: string): string | null {
  const t = sanitizeIlikeTerm(raw);
  if (!t) return null;
  return [`name.ilike.%${t}%`, `email.ilike.%${t}%`, `company.ilike.%${t}%`, ...phoneFilters(raw, ["phone"])].join(",");
}

export function buildLeadSearchOr(raw: string): string | null {
  const t = sanitizeIlikeTerm(raw);
  if (!t) return null;
  return [`name.ilike.%${t}%`, `email.ilike.%${t}%`, `phone.ilike.%${t}%`, ...phoneFilters(raw, ["phone"])].join(",");
}

export function buildCompanySearchOr(raw: string): string | null {
  const t = sanitizeIlikeTerm(raw);
  if (!t) return null;
  return [`name.ilike.%${t}%`, `email.ilike.%${t}%`, `industry.ilike.%${t}%`, ...phoneFilters(raw, ["phone"])].join(",");
}
