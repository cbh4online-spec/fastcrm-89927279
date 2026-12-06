/**
 * Verificação determinística (sem IA) do que o modelo extraiu de uma página.
 *
 * Regra do motor de produtos: um valor só é proposto como verificado se a
 * citação existir literalmente no texto obtido da fonte e o valor estiver
 * contido nessa citação. O que não passar é descartado — o campo fica vazio.
 * Módulo puro (sem Deno nem rede) para poder ser testado.
 */

export interface ExtractedField {
  value: string | number | null | undefined;
  quote: string | null | undefined;
}

export interface ExtractedSpec {
  key: string;
  value: string;
  unit?: string | null;
  group?: string | null;
  quote: string;
}

export interface ExtractedProduct {
  name?: ExtractedField;
  brand?: ExtractedField;
  model?: ExtractedField;
  gtin?: ExtractedField;
  short_description?: ExtractedField;
  commercial_description?: ExtractedField;
  warranty_months?: ExtractedField;
  weight?: ExtractedField & { unit?: string | null };
  specs?: ExtractedSpec[];
}

export interface Proposal {
  scope: "product" | "spec" | "ai_commerce";
  key: string;
  value: unknown;
  unit?: string | null;
  group?: string | null;
  source_kind: "web" | "ai_rewrite";
  source_url?: string;
  quote?: string;
  fetched_at?: string;
  quote_found?: boolean;
  derived_from?: string[];
}

export interface Rejection { field: string; reason: string }

/** Texto comparável: sem marcação Markdown, acentos preservados, espaços colapsados, minúsculas. */
export function normalizeText(input: string): string {
  return (input ?? "")
    .normalize("NFKC")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>|]+/g, " ")
    .replace(/\\([\\\-.()[\]])/g, "$1")
    .replace(/[  -​ ]/g, " ")
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Só letras e algarismos, em maiúsculas — para comparar SKU e referências. */
export function alnum(input: string): string {
  return (input ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** A página só é aceite se o SKU (ou a referência do fabricante) aparecer no texto. */
export function pageMentionsSku(pageText: string, ...codes: (string | null | undefined)[]): boolean {
  const haystack = alnum(pageText);
  return codes.some((code) => {
    const needle = alnum(code ?? "");
    return needle.length >= 4 && haystack.includes(needle);
  });
}

/** Números presentes num texto, com vírgula decimal tratada como ponto. */
export function numbersIn(text: string): string[] {
  const out: string[] = [];
  for (const m of (text ?? "").matchAll(/\d+(?:[.,]\d+)?/g)) {
    const n = Number(m[0].replace(",", "."));
    if (Number.isFinite(n)) out.push(String(n));
  }
  return out;
}

/** Dígito de controlo GS1 para EAN-8, UPC-12, EAN-13 e GTIN-14. */
export function isValidGtin(code: string): boolean {
  const digits = (code ?? "").replace(/\D/g, "");
  if (![8, 12, 13, 14].includes(digits.length) || /^0+$/.test(digits)) return false;
  const padded = digits.padStart(14, "0");
  let sum = 0;
  for (let i = 0; i < 13; i++) sum += Number(padded[i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (sum % 10)) % 10 === Number(padded[13]);
}

const WEIGHT_TO_KG: Record<string, number> = { kg: 1, g: 0.001, gr: 0.001, mg: 0.000001 };

function checkQuote(quote: string | null | undefined, page: string): string | null {
  const q = normalizeText(quote ?? "");
  if (q.length < 2) return null;
  return page.includes(q) ? q : null;
}

/**
 * Converte a extração do modelo em propostas verificadas.
 * `pageText` é o texto obtido da fonte (Markdown); `fetchedAt` em ISO 8601.
 */
export function buildVerifiedProposals(
  extracted: ExtractedProduct,
  pageText: string,
  sourceUrl: string,
  fetchedAt: string,
  sku: string,
): { proposals: Proposal[]; rejected: Rejection[] } {
  const page = normalizeText(pageText);
  const proposals: Proposal[] = [];
  const rejected: Rejection[] = [];
  const base = { source_kind: "web" as const, source_url: sourceUrl, fetched_at: fetchedAt, quote_found: true };

  const literal = (field: keyof ExtractedProduct, maxLen: number, minLen = 2) => {
    const f = extracted[field] as ExtractedField | undefined;
    if (!f || f.value === null || f.value === undefined || String(f.value).trim() === "") return;
    const value = String(f.value).trim();
    const q = checkQuote(f.quote, page);
    if (!q) return void rejected.push({ field, reason: "citação não encontrada na página" });
    if (!q.includes(normalizeText(value))) return void rejected.push({ field, reason: "valor não está na citação" });
    if (value.length < minLen || value.length > maxLen) return void rejected.push({ field, reason: "tamanho fora dos limites" });
    if (field === "name" && alnum(value) === alnum(sku)) return void rejected.push({ field, reason: "o nome é apenas o SKU" });
    if (field === "gtin") {
      const digits = value.replace(/\D/g, "");
      if (!isValidGtin(digits)) return void rejected.push({ field, reason: "EAN com dígito de controlo inválido" });
      return void proposals.push({ ...base, scope: "product", key: "gtin", value: digits, quote: String(f.quote).trim() });
    }
    proposals.push({ ...base, scope: "product", key: field, value, quote: String(f.quote).trim() });
  };

  literal("name", 200, 4);
  literal("brand", 80);
  literal("model", 120);
  literal("gtin", 20, 8);
  literal("short_description", 400, 20);
  literal("commercial_description", 4000, 40);

  const numeric = (field: "warranty_months" | "weight", toValue: (n: number) => number | null) => {
    const f = extracted[field] as (ExtractedField & { unit?: string | null }) | undefined;
    if (!f || f.value === null || f.value === undefined || f.value === "") return;
    const raw = Number(String(f.value).replace(",", "."));
    const q = checkQuote(f.quote, page);
    if (!Number.isFinite(raw) || raw <= 0) return void rejected.push({ field, reason: "número inválido" });
    if (!q) return void rejected.push({ field, reason: "citação não encontrada na página" });
    if (!numbersIn(q).includes(String(raw))) return void rejected.push({ field, reason: "número não está na citação" });
    const value = toValue(raw);
    if (value === null) return void rejected.push({ field, reason: "unidade não reconhecida na citação" });
    proposals.push({ ...base, scope: "product", key: field, value, quote: String(f.quote).trim() });
  };

  numeric("warranty_months", (n) => {
    const q = normalizeText(extracted.warranty_months?.quote ?? "");
    if (/\b(anos?|years?|años?)\b/.test(q)) return Math.round(n * 12);
    if (/\b(mes(es)?|months?|mês)\b/.test(q)) return Math.round(n);
    return null;
  });
  numeric("weight", (n) => {
    const unit = (extracted.weight?.unit ?? "").trim().toLowerCase();
    const factor = WEIGHT_TO_KG[unit];
    const q = normalizeText(extracted.weight?.quote ?? "");
    if (!factor || !new RegExp(`\\d\\s*${unit}\\b`).test(q)) return null;
    return Math.round(n * factor * 1000) / 1000;
  });

  const seen = new Set<string>();
  for (const spec of extracted.specs ?? []) {
    const key = (spec?.key ?? "").trim();
    const value = (spec?.value ?? "").toString().trim();
    const id = key.toLowerCase();
    if (!key || !value || key.length > 120 || value.length > 500 || seen.has(id)) continue;
    const q = checkQuote(spec.quote, page);
    if (!q) { rejected.push({ field: `spec.${key}`, reason: "citação não encontrada na página" }); continue; }
    if (!q.includes(normalizeText(value))) { rejected.push({ field: `spec.${key}`, reason: "valor não está na citação" }); continue; }
    const unit = (spec.unit ?? "").trim();
    if (unit && !q.includes(normalizeText(unit))) { rejected.push({ field: `spec.${key}`, reason: "unidade não está na citação" }); continue; }
    seen.add(id);
    proposals.push({ ...base, scope: "spec", key, value, unit: unit || null, group: (spec.group ?? "").trim() || null, quote: spec.quote.trim() });
  }

  return { proposals, rejected };
}

/** Normas e classificações (EN 50131, IP65, Grade 3…) presentes num texto. */
function claimTokens(text: string): string[] {
  const out = new Set<string>();
  for (const m of (text ?? "").toUpperCase().matchAll(/\b(?:EN|IEC|ISO|IP|IK|UL)\s?-?\d[\d-]*\b|\b(?:GRAU|GRADE|GRADO|CLASSE|CLASS)\s?\d\b/g)) {
    out.add(m[0].replace(/[\s-]/g, "").replace(/^(GRAU|GRADO)/, "GRADE").replace(/^CLASSE/, "CLASS"));
  }
  return [...out];
}

/**
 * Um texto redigido a partir dos factos não pode trazer números nem normas
 * que não existam nesses factos. Devolve a lista do que é novo (vazia = aceite).
 */
export function unsupportedClaims(text: string, facts: string): string[] {
  const factNumbers = new Set(numbersIn(facts));
  const factTokens = new Set(claimTokens(facts));
  const extra: string[] = [];
  for (const n of numbersIn(text)) if (!factNumbers.has(n)) extra.push(n);
  for (const t of claimTokens(text)) if (!factTokens.has(t)) extra.push(t);
  return [...new Set(extra)];
}
