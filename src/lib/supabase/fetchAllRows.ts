/**
 * Leitura completa de uma consulta Supabase/PostgREST em blocos com `.range()`.
 *
 * O PostgREST corta cada resposta no `max-rows` do projeto (1.000 por omissão),
 * por isso `.limit(5000)` devolve, em silêncio, só 1.000 linhas. Esta função pede
 * o primeiro bloco com contagem exata e lê os restantes blocos até ter todas as
 * linhas, sem depender do valor de `max-rows`.
 *
 * A consulta tem de ter uma ordenação estável (terminar em `.order("id")`), caso
 * contrário o mesmo registo pode aparecer em dois blocos. Ainda assim, as linhas
 * repetidas são descartadas pela chave (`id` por omissão).
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyQuery = any;

export interface FetchAllRowsOptions<T> {
  /** Linhas por pedido. Por omissão 1.000 (o `max-rows` habitual do Supabase). */
  chunkSize?: number | undefined;
  /** Pedidos em paralelo depois de se saber o total. */
  concurrency?: number | undefined;
  /** Chave para descartar repetidos. Por omissão `id`. `null` desliga. */
  key?: ((row: T) => string) | null | undefined;
  /**
   * `false` dispensa o pedido final que procura linhas acrescentadas durante a leitura.
   * Para leituras públicas da loja, onde esse pedido só atrasa a resposta.
   */
  tail?: boolean | undefined;
}

export interface FetchAllRowsResult<T> {
  rows: T[];
  /** Total exato devolvido pelo servidor (count=exact). */
  total: number;
}

/**
 * @param build cria uma consulta nova (com filtros e ordenação, sem `.range()`).
 *   Para pedir a contagem, a função recebe `withCount = true` no primeiro pedido
 *   e deve usar `.select(colunas, { count: "exact" })` nesse caso.
 */
export async function fetchAllRows<T = Record<string, unknown>>(
  build: (withCount: boolean) => AnyQuery,
  options: FetchAllRowsOptions<T> = {},
): Promise<FetchAllRowsResult<T>> {
  const chunkSize = Math.max(1, options.chunkSize ?? 1000);
  const concurrency = Math.max(1, options.concurrency ?? 4);
  const keyOf =
    options.key === null ? null : options.key ?? ((row: T) => String((row as { id?: unknown }).id ?? ""));

  const first = await build(true).range(0, chunkSize - 1);
  if (first.error) throw first.error;
  const firstRows = (first.data ?? []) as T[];
  const total: number = typeof first.count === "number" ? first.count : firstRows.length;

  const all: T[] = [...firstRows];
  // O servidor pode devolver menos linhas do que as pedidas (max-rows inferior):
  // o passo real é o tamanho do primeiro bloco.
  const step = firstRows.length > 0 ? firstRows.length : chunkSize;
  let offset = firstRows.length;

  if (typeof first.count === "number") {
    // Total conhecido: blocos restantes em paralelo, por ordem.
    const offsets: number[] = [];
    for (let o = offset; o < total; o += step) offsets.push(o);
    for (let i = 0; i < offsets.length; i += concurrency) {
      const batch = offsets.slice(i, i + concurrency);
      const results = await Promise.all(batch.map((o) => build(false).range(o, o + step - 1)));
      for (const r of results) {
        if (r.error) throw r.error;
        all.push(...((r.data ?? []) as T[]));
      }
    }
    offset = all.length;
    // Linhas acrescentadas entre o primeiro pedido e os seguintes.
    while (options.tail !== false && offset >= total && firstRows.length > 0) {
      const rows = await readTail<T>(build, offset, step);
      if (rows.length === 0) break;
      all.push(...rows);
      offset += rows.length;
      if (rows.length < step) break;
    }
  } else {
    // Sem contagem: ler até vir um bloco vazio.
    while (firstRows.length > 0) {
      const rows = await readTail<T>(build, offset, step);
      if (rows.length === 0) break;
      all.push(...rows);
      offset += rows.length;
    }
  }

  if (!keyOf) return { rows: all, total: Math.max(total, all.length) };
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const row of all) {
    const k = keyOf(row);
    if (k && seen.has(k)) continue;
    if (k) seen.add(k);
    unique.push(row);
  }
  return { rows: unique, total: Math.max(total, unique.length) };
}

/**
 * Lê um bloco depois do fim conhecido. O PostgREST responde 416 (PGRST103)
 * quando o início do intervalo passa o total: isso significa "não há mais".
 */
async function readTail<T>(build: (withCount: boolean) => AnyQuery, offset: number, step: number): Promise<T[]> {
  const r = await build(false).range(offset, offset + step - 1);
  if (r.error) {
    if (r.error.code === "PGRST103") return [];
    throw r.error;
  }
  return (r.data ?? []) as T[];
}

/** Divide uma lista em blocos (para `.in("id", …)` sem URLs demasiado longos). */
export function chunk<T>(list: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}
