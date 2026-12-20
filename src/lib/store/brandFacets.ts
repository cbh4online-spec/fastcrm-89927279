/**
 * Marcas no filtro da loja: junta grafias da mesma marca vindas de fornecedores
 * diferentes («AJAX», «Ajax», «Ajax Systems») numa só opção, sem alterar os dados.
 * O filtro guarda o nome mostrado e, ao consultar, envia todas as grafias reais.
 */

const CORPORATE_SUFFIX =
  /\s+(systems?|technology|technologies|inc|ltd|lda|sa|gmbh|co)$/;

/** Chave de comparação: sem acentos, minúsculas, sem pontuação nem sufixos societários. */
export function brandKey(raw: string | null | undefined): string {
  if (!raw) return "";
  let k = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  // Retira sufixos repetidos («Dahua Technology Co» → «dahua»), mas nunca a marca inteira.
  for (let i = 0; i < 3; i++) {
    const next = k.replace(CORPORATE_SUFFIX, "");
    if (next === k || !next) break;
    k = next;
  }
  return k;
}

/** Marcas genéricas não ajudam a escolher: ficam fora do filtro (os produtos continuam visíveis). */
const NO_BRAND = new Set([
  "marca branca",
  "branded",
  "generic",
  "generico",
  "sem marca",
  "no brand",
  "oem",
  "generic multi vendor",
]);

function isAllCaps(s: string) {
  return s === s.toUpperCase() && /[A-Z]{3}/.test(s);
}

function titleCase(s: string) {
  return s
    .toLowerCase()
    .replace(
      /(^|[\s\-/])(\p{L})/gu,
      (_, sep: string, ch: string) => sep + ch.toUpperCase(),
    );
}

export interface BrandFacet {
  /** Nome mostrado (e guardado no filtro). */
  value: string;
  count: number;
  /** Grafias reais na coluna `brand`, enviadas à consulta. */
  variants: string[];
}

/** Agrupa as marcas (coluna brand) por chave; o nome é a grafia mais usada que não esteja toda em maiúsculas. */
export function groupBrandFacets(
  rows: { brand: string | null | undefined }[],
): BrandFacet[] {
  const groups = new Map<string, Map<string, number>>();
  for (const r of rows) {
    const raw = (r.brand || "").trim();
    const key = brandKey(raw);
    if (!key || NO_BRAND.has(key)) continue;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = new Map()));
    g.set(raw, (g.get(raw) || 0) + 1);
  }
  const out: BrandFacet[] = [];
  for (const g of groups.values()) {
    const variants = Array.from(g.entries()).sort((a, b) => b[1] - a[1]);
    const count = variants.reduce((n, [, c]) => n + c, 0);
    // A grafia mais usada que não esteja toda em maiúsculas; se todas estiverem, «AKUVOX» → «Akuvox».
    const mixed = variants.find(([v]) => !isAllCaps(v));
    const pick = mixed ? mixed[0] : titleCase(variants[0]![0]);
    out.push({ value: pick, count, variants: variants.map(([v]) => v) });
  }
  return out.sort((a, b) =>
    a.value.localeCompare(b.value, "pt", { sensitivity: "base" }),
  );
}

/** Grafias reais a enviar para a consulta a partir das marcas escolhidas (nomes mostrados). */
export function expandBrandVariants(
  selected: string[] | undefined,
  facets: BrandFacet[],
): string[] | undefined {
  if (!selected?.length) return undefined;
  const byKey = new Map(facets.map((f) => [brandKey(f.value), f.variants]));
  const out = new Set<string>();
  for (const s of selected) {
    out.add(s);
    for (const v of byKey.get(brandKey(s)) || []) out.add(v);
  }
  return Array.from(out);
}
