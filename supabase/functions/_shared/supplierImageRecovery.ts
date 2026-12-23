// Recuperação de imagens a partir do catálogo de um fornecedor.
// Partilhado pela edge function `supplier-image-snapshot` e pelo browser (carregamento de ficheiro).
// Só lê texto: nunca descarrega imagens nem segue links durante a leitura do catálogo.
import { parseProductImages, suggestImageField } from "./productImportImages.ts";

/** Campos do produto que podem identificar o artigo do fornecedor. */
export const PRODUCT_KEY_FIELDS = ["sku", "mpn", "supplier_sku"] as const;
export type ProductKeyField = typeof PRODUCT_KEY_FIELDS[number];

/** Mapeamento de imagens configurável por fornecedor (guardado em `supplier_feeds.image_mapping`). */
export interface ImageMapping {
  /** Coluna com a imagem principal (ex.: Visiotech `image_path`). */
  cover_column: string;
  /** Coluna com as imagens adicionais: lista, JSON `{"details": [...]}` ou links separados. */
  gallery_column: string;
  /** Colunas com a referência do fornecedor (ex.: Visiotech `name`, que traz o código do produto). */
  reference_columns: string[];
  /** Também aproveita códigos com formato de SKU que apareçam dentro do texto da referência. */
  extract_codes: boolean;
  /** Campos do produto comparados com a referência, por ordem de prioridade. */
  product_fields: ProductKeyField[];
  /** Base para caminhos relativos (ex.: `/images/x.png`). Vazio quando o feed já traz URL completos. */
  base_url: string;
}

export const DEFAULT_IMAGE_MAPPING: ImageMapping = {
  cover_column: "",
  gallery_column: "",
  reference_columns: [],
  extract_codes: true,
  product_fields: ["sku", "mpn", "supplier_sku"],
  base_url: "",
};

export function normalizeImageMapping(value: unknown): ImageMapping {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const list = (v: unknown) => (Array.isArray(v) ? v.map(text).filter(Boolean) : []);
  const fields = list(raw["product_fields"]).filter((f): f is ProductKeyField =>
    (PRODUCT_KEY_FIELDS as readonly string[]).includes(f));
  const base = text(raw["base_url"]);
  return {
    cover_column: text(raw["cover_column"]),
    gallery_column: text(raw["gallery_column"]),
    reference_columns: [...new Set(list(raw["reference_columns"]))].slice(0, 5),
    extract_codes: raw["extract_codes"] !== false,
    product_fields: fields.length ? [...new Set(fields)] : [...DEFAULT_IMAGE_MAPPING.product_fields],
    base_url: /^https?:\/\//i.test(base) ? base : "",
  };
}

/** Problemas que impedem a leitura do catálogo com este mapeamento. */
export function mappingProblems(mapping: ImageMapping, headers?: readonly string[]): string[] {
  const problems: string[] = [];
  if (!mapping.cover_column && !mapping.gallery_column) problems.push("Escolha a coluna da imagem principal ou da galeria.");
  if (!mapping.reference_columns.length) problems.push("Escolha pelo menos uma coluna com a referência do fornecedor.");
  if (headers) {
    const known = new Set(headers);
    for (const column of [mapping.cover_column, mapping.gallery_column, ...mapping.reference_columns]) {
      if (column && !known.has(column)) problems.push(`A coluna «${column}» não existe no ficheiro.`);
    }
  }
  return problems;
}

function headerKey(header: string): string {
  return header.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[\s._-]+/g, "");
}

/** Sugere o mapeamento a partir dos cabeçalhos e de algumas linhas, reaproveitando as regras do importador. */
export function suggestImageMapping(
  headers: readonly string[],
  samples: readonly Record<string, string>[],
  current?: Partial<ImageMapping>,
): ImageMapping {
  const valuesOf = (h: string) => samples.map(row => row[h] ?? "").filter(Boolean).slice(0, 20);
  let cover = "";
  let gallery = "";
  for (const header of headers) {
    const key = headerKey(header);
    if (!cover && /^(imagepath|mainimage|imagemprincipal|imagenprincipal)$/.test(key)) cover = header;
    if (!gallery && /^(extraimagespaths?|extraimages|additionalimages|imagensadicionais|imagenesadicionales)$/.test(key)) gallery = header;
  }
  for (const header of headers) {
    if (cover && gallery) break;
    const kind = suggestImageField(header, valuesOf(header));
    if (kind === "image_url" && !cover && header !== gallery) cover = header;
    if (kind === "image_details" && !gallery && header !== cover) gallery = header;
  }
  const references = headers.filter(header =>
    /^(sku|ref|referencia|reference|refproveedor|referenciaproveedor|codigo|code|productcode|partnumber|mpn|model|modelo)$/
      .test(headerKey(header)));
  // Visiotech: «name» traz o código do produto (ex.: AJ-HUB2-W).
  const name = headers.find(header => headerKey(header) === "name");
  if (!references.length && name && samples.some(row => looksLikeCode(row[name] ?? ""))) references.push(name);
  const suggestion = normalizeImageMapping({
    ...DEFAULT_IMAGE_MAPPING,
    cover_column: cover,
    gallery_column: gallery,
    reference_columns: references,
  });
  return current ? normalizeImageMapping({ ...suggestion, ...stripEmpty(current) }) : suggestion;
}

function stripEmpty(value: Partial<ImageMapping>): Partial<ImageMapping> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) =>
    v !== undefined && v !== "" && !(Array.isArray(v) && !v.length))) as Partial<ImageMapping>;
}

const CODE_TOKEN = /[A-Za-z0-9][A-Za-z0-9._/+-]*[A-Za-z0-9]/g;

function looksLikeCode(value: string): boolean {
  const token = value.trim();
  return token.length >= 3 && token.length <= 60 && !/\s/.test(token) && /\d|-/.test(token) && /[A-Za-z]/.test(token);
}

/**
 * Chaves de correspondência de uma linha do catálogo.
 * O valor completo conta sempre; com `extractCodes`, também os códigos com letras e algarismos
 * ou hífen (ex.: «Hub 2 AJ-HUB2-W branco» → AJ-HUB2-W). A normalização final é feita na base de dados.
 */
export function referenceKeys(values: readonly string[], extractCodes: boolean): string[] {
  const keys: string[] = [];
  for (const raw of values) {
    const value = (raw ?? "").trim();
    if (!value) continue;
    if (value.length <= 80) keys.push(value);
    if (!extractCodes) continue;
    for (const token of value.match(CODE_TOKEN) ?? []) {
      if (token !== value && token.length >= 4 && looksLikeCode(token)) keys.push(token);
    }
  }
  return [...new Set(keys)].slice(0, 12);
}

function absolute(value: unknown, base: string): unknown {
  if (!base || typeof value !== "string") return value;
  const text = value.trim();
  if (!text || /^https?:\/\//i.test(text) || /^[[{]/.test(text)) return value;
  try {
    return new URL(text, base).href;
  } catch {
    return value;
  }
}

function galleryValue(value: string, base: string): unknown {
  if (!base) return value;
  const text = value.trim();
  if (/^[[{]/.test(text)) {
    try {
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.details) ? parsed.details : null;
      if (items) return items.map((item: unknown) => absolute(item, base));
    } catch {
      // Texto inválido: segue para a leitura normal, que o ignora em segurança.
    }
    return value;
  }
  return text.split(/[\r\n]+|[,;|]\s*/).map(part => absolute(part, base)).filter(Boolean);
}

export interface CatalogueImageRow {
  /** Referência legível (para o relatório). */
  ref: string;
  /** Chaves de correspondência, ainda por normalizar. */
  keys: string[];
  cover: string | null;
  gallery: string[];
}

/** Prepara um leitor de linhas para um cabeçalho e um mapeamento. */
export function compileImageRowReader(headers: readonly string[], mapping: ImageMapping) {
  const index = (column: string) => (column ? headers.indexOf(column) : -1);
  const cover = index(mapping.cover_column);
  const gallery = index(mapping.gallery_column);
  const references = mapping.reference_columns.map(index).filter(i => i >= 0);
  return (cells: readonly string[]): CatalogueImageRow | null => {
    const refValues = references.map(i => cells[i] ?? "");
    const keys = referenceKeys(refValues, mapping.extract_codes);
    if (!keys.length) return null;
    const main = cover >= 0 ? absolute(cells[cover] ?? "", mapping.base_url) : "";
    const extra = gallery >= 0 ? galleryValue(cells[gallery] ?? "", mapping.base_url) : "";
    // Mesmas regras do importador (PR 119): capa primeiro, sem _thumb, sem repetidos.
    const coverOnly = parseProductImages([main]);
    const all = parseProductImages([main], [extra]);
    if (!all.length) return null;
    const first = coverOnly[0] ?? all[0];
    return {
      ref: (refValues.find(Boolean)?.trim().slice(0, 120) ?? keys[0])!,
      keys,
      cover: first!,
      gallery: all.filter(url => url !== first).slice(0, 30),
    };
  };
}

/** Escolhe o separador mais frequente fora de aspas na primeira linha. */
export function detectDelimiter(firstLine: string): string {
  const counts: Record<string, number> = { ";": 0, ",": 0, "\t": 0, "|": 0 };
  let quoted = false;
  for (const char of firstLine) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && char in counts) counts[char]!++;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]![1] > 0
    ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0]![0]
    : ",";
}

/**
 * Leitor de CSV incremental: recebe o texto aos pedaços, por isso um catálogo de 50 MB
 * nunca fica inteiro em memória. Respeita aspas, aspas duplicadas, separadores e mudanças
 * de linha dentro de campos, e linhas terminadas em CRLF, mesmo quando partidas entre pedaços.
 * `onRow` pode devolver `false` para parar a leitura.
 */
export class CsvStreamParser {
  private field = "";
  private row: string[] = [];
  private quoted = false;
  private quotePending = false;
  private skipLf = false;
  private fieldStarted = false;
  private stopped = false;
  rows = 0;

  constructor(private delimiter: string, private onRow: (cells: string[]) => void | boolean) {
    if (delimiter.length !== 1) throw new Error("O separador tem de ter um carácter.");
  }

  get done(): boolean {
    return this.stopped;
  }

  private endField() {
    this.row.push(this.field);
    this.field = "";
    this.fieldStarted = false;
  }

  private endRow() {
    this.endField();
    const row = this.row;
    this.row = [];
    if (row.length === 1 && row[0] === "") return;
    this.rows++;
    if (this.onRow(row) === false) this.stopped = true;
  }

  push(chunk: string) {
    if (this.stopped || !chunk) return;
    const d = this.delimiter.charCodeAt(0);
    const n = chunk.length;
    let i = 0;
    if (this.skipLf) {
      this.skipLf = false;
      if (chunk.charCodeAt(0) === 10) i = 1;
    }
    if (this.quotePending) {
      this.quotePending = false;
      if (chunk.charCodeAt(i) === 34) {
        this.field += '"';
        i++;
      } else {
        this.quoted = false;
      }
    }
    while (i < n && !this.stopped) {
      if (this.quoted) {
        const close = chunk.indexOf('"', i);
        if (close < 0) {
          this.field += chunk.slice(i);
          return;
        }
        this.field += chunk.slice(i, close);
        if (close + 1 >= n) {
          this.quotePending = true;
          return;
        }
        if (chunk.charCodeAt(close + 1) === 34) {
          this.field += '"';
          i = close + 2;
        } else {
          this.quoted = false;
          i = close + 1;
        }
        continue;
      }
      let j = i;
      let c = 0;
      while (j < n) {
        c = chunk.charCodeAt(j);
        if (c === d || c === 10 || c === 13 || c === 34) break;
        j++;
      }
      if (j > i) {
        this.field += chunk.slice(i, j);
        this.fieldStarted = true;
      }
      if (j >= n) return;
      if (c === 34) {
        if (!this.fieldStarted && this.field === "") this.quoted = true;
        else this.field += '"';
        this.fieldStarted = true;
        i = j + 1;
      } else if (c === d) {
        this.endField();
        i = j + 1;
      } else {
        this.endRow();
        i = j + 1;
        if (c === 13) {
          if (i >= n) this.skipLf = true;
          else if (chunk.charCodeAt(i) === 10) i++;
        }
      }
    }
  }

  end() {
    if (this.stopped) return;
    this.quotePending = false;
    this.quoted = false;
    if (this.field !== "" || this.row.length) this.endRow();
  }
}

/** Uma linha por produto do catálogo, pronta para `supplier_image_snapshot_add_rows`. */
export interface SnapshotRowPayload {
  n: number;
  ref: string;
  keys: string[];
  cover: string | null;
  gallery: string[];
}

export interface CatalogueReadStats {
  rows: number;
  with_images: number;
  without_reference: number;
  without_images: number;
  gallery_images: number;
  thumbs_or_duplicates_skipped: number;
}

/**
 * Lê um catálogo (texto aos pedaços) e entrega linhas em lotes.
 * Usado pela edge function (stream da rede) e pelo browser (ficheiro local).
 */
export function createCatalogueReader(options: {
  mapping: ImageMapping;
  delimiter?: string | undefined;
  batchSize?: number | undefined;
  onHeaders?: ((headers: string[]) => void) | undefined;
  onBatch: (rows: SnapshotRowPayload[]) => void;
}) {
  const batchSize = options.batchSize ?? 1000;
  const stats: CatalogueReadStats = {
    rows: 0, with_images: 0, without_reference: 0, without_images: 0, gallery_images: 0,
    thumbs_or_duplicates_skipped: 0,
  };
  let headers: string[] | null = null;
  let read: ReturnType<typeof compileImageRowReader> | null = null;
  let parser: CsvStreamParser | null = null;
  let pending: SnapshotRowPayload[] = [];
  let buffered = "";
  const refIndexes: number[] = [];
  const galleryIndex = () => (headers ? headers.indexOf(options.mapping.gallery_column) : -1);
  const coverIndex = () => (headers ? headers.indexOf(options.mapping.cover_column) : -1);

  const flush = () => {
    if (!pending.length) return;
    const batch = pending;
    pending = [];
    options.onBatch(batch);
  };

  const onRow = (cells: string[]) => {
    if (!headers) {
      headers = cells.map((h, i) => (i === 0 ? h.replace(/^﻿/, "") : h).trim());
      const problems = mappingProblems(options.mapping, headers);
      if (problems.length) throw new Error(problems.join(" "));
      options.mapping.reference_columns.forEach(c => refIndexes.push(headers!.indexOf(c)));
      read = compileImageRowReader(headers, options.mapping);
      options.onHeaders?.(headers);
      return;
    }
    stats.rows++;
    const row = read!(cells);
    if (!row) {
      if (refIndexes.every(i => !(cells[i] ?? "").trim())) stats.without_reference++;
      else stats.without_images++;
      return;
    }
    stats.with_images++;
    stats.gallery_images += row.gallery.length;
    const rawCount = countRawLinks(cells[coverIndex()] ?? "") + countRawLinks(cells[galleryIndex()] ?? "");
    stats.thumbs_or_duplicates_skipped += Math.max(0, rawCount - row.gallery.length - (row.cover ? 1 : 0));
    pending.push({ n: stats.rows, ...row });
    if (pending.length >= batchSize) flush();
  };

  return {
    stats,
    get headers() {
      return headers;
    },
    push(text: string) {
      if (!parser) {
        buffered += text;
        const newline = buffered.search(/[\r\n]/);
        if (newline < 0 && buffered.length < 65536) return;
        const delimiter = options.delimiter || detectDelimiter(newline < 0 ? buffered : buffered.slice(0, newline));
        parser = new CsvStreamParser(delimiter, onRow);
        text = buffered;
        buffered = "";
      }
      parser.push(text);
    },
    end() {
      if (!parser && buffered) {
        parser = new CsvStreamParser(options.delimiter || detectDelimiter(buffered), onRow);
        parser.push(buffered);
        buffered = "";
      }
      parser?.end();
      if (!headers) throw new Error("O ficheiro do fornecedor está vazio.");
      flush();
      return stats;
    },
  };
}

function countRawLinks(value: string): number {
  return value ? (value.match(/https?:\/\/|(?:^|["\s,;|[])\/[^\s",;|\]]+\.(?:png|jpe?g|webp|gif|avif)/gi) ?? []).length : 0;
}

/** Lê o cabeçalho e algumas linhas para sugerir o mapeamento. */
export function previewCatalogue(text: string, delimiter?: string, limit = 5) {
  const firstBreak = text.search(/[\r\n]/);
  const used = delimiter || detectDelimiter(firstBreak < 0 ? text : text.slice(0, firstBreak));
  const rows: string[][] = [];
  const parser = new CsvStreamParser(used, cells => {
    rows.push(cells);
    return rows.length <= limit;
  });
  parser.push(text);
  if (!parser.done) parser.end();
  const headers = (rows.shift() ?? []).map((h, i) => (i === 0 ? h.replace(/^﻿/, "") : h).trim());
  const samples = rows.slice(0, limit).map(cells =>
    Object.fromEntries(headers.map((h, i) => [h, cells[i] ?? ""])) as Record<string, string>);
  return { delimiter: used, headers, samples };
}
