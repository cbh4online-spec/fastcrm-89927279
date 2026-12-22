/* eslint-disable @typescript-eslint/no-explicit-any -- dados de teste sem tipos gerados */
/** Supabase em memória, só com o que as funções partilhadas das renovações usam. */
type Row = Record<string, any>;
interface Options {
  /** Colunas que não se podem repetir, por tabela (como os índices únicos da base de dados). */
  unique?: Record<string, string[][]>;
  rpc?: (
    name: string,
    args: Row,
    tables: Record<string, Row[]>,
  ) => { data?: unknown; error?: { message: string } | null };
}

export function fakeSupabase(
  tables: Record<string, Row[]>,
  { unique = {}, rpc }: Options = {},
) {
  let seq = 0;
  /** Tabelas onde a próxima escrita falha, para testar erros. */
  const failWrites = new Set<string>();

  const from = (table: string) => {
    const rows = (tables[table] ??= []);
    const filters: ((r: Row) => boolean)[] = [];
    let op: "select" | "insert" | "update" | "delete" = "select";
    let payload: Row[] = [];
    let max = Infinity;
    let single = false;
    let head = false;
    const run = () => {
      const error = (message: string, code = "XX000") => ({
        data: null,
        error: { message, code },
        count: null,
      });
      if (op !== "select" && failWrites.has(table))
        return error(`escrita recusada em ${table}`);
      if (op === "insert") {
        for (const row of payload) {
          const clash = (unique[table] ?? []).some((cols) =>
            rows.some((r) =>
              cols.every((c) => row[c] != null && r[c] === row[c]),
            ),
          );
          if (clash) return error("duplicate key value", "23505");
        }
        const added = payload.map((r) => ({ id: `${table}-${++seq}`, ...r }));
        rows.push(...added);
        return {
          data: single ? added[0] : added,
          error: null,
          count: added.length,
        };
      }
      const hit = rows.filter((r) => filters.every((f) => f(r))).slice(0, max);
      if (op === "update") hit.forEach((r) => Object.assign(r, payload[0]));
      if (op === "delete") hit.forEach((r) => rows.splice(rows.indexOf(r), 1));
      const copy = structuredClone(hit); // como na rede: quem lê não fica ligado à tabela
      return {
        data: head ? null : single ? (copy[0] ?? null) : copy,
        error: null,
        count: hit.length,
      };
    };
    const q: any = {
      select: (_c?: string, o?: { head?: boolean }) => {
        head = !!o?.head;
        return q;
      },
      insert: (r: Row | Row[]) => {
        op = "insert";
        payload = Array.isArray(r) ? r : [r];
        return q;
      },
      update: (r: Row) => {
        op = "update";
        payload = [r];
        return q;
      },
      delete: () => {
        op = "delete";
        return q;
      },
      eq: (c: string, v: any) => {
        filters.push((r) => r[c] === v);
        return q;
      },
      neq: (c: string, v: any) => {
        filters.push((r) => r[c] !== v);
        return q;
      },
      is: (c: string, v: any) => {
        filters.push((r) => (r[c] ?? null) === v);
        return q;
      },
      in: (c: string, v: any[]) => {
        filters.push((r) => v.includes(r[c]));
        return q;
      },
      gte: (c: string, v: any) => {
        filters.push((r) => r[c] >= v);
        return q;
      },
      lte: (c: string, v: any) => {
        filters.push((r) => r[c] <= v);
        return q;
      },
      ilike: (c: string, v: string) => {
        filters.push((r) =>
          String(r[c] ?? "")
            .toLowerCase()
            .includes(v.replace(/%/g, "").toLowerCase()),
        );
        return q;
      },
      order: () => q,
      limit: (n: number) => {
        max = n;
        return q;
      },
      maybeSingle: () => {
        single = true;
        return q;
      },
      then: (ok: any, ko: any) => Promise.resolve().then(run).then(ok, ko),
    };
    return q;
  };
  return {
    from,
    tables,
    failWrites,
    rpc: async (name: string, args: Row) => ({
      data: null,
      error: null,
      ...rpc?.(name, args, tables),
    }),
  };
}
