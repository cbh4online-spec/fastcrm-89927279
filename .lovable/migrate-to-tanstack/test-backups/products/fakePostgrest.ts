/**
 * Cliente falso, em memória, com o comportamento do PostgREST que importa para a
 * paginação de produtos: corte de `max-rows` (1.000), `.range()`, `count: "exact"`,
 * filtros (`eq`, `gt`, `gte`, `lt`, `is`, `in`, `ilike`, `or` com `and()/or()`
 * aninhados), `search_norm`, joins `product_images(...)` e `product_tags!inner(...)`.
 */

export interface FakeProduct {
  id: string;
  workspace_id: string;
  name: string;
  sku: string | null;
  barcode?: string | null;
  gtin?: string | null;
  mpn?: string | null;
  brand?: string | null;
  category: string | null;
  status: string;
  product_type?: string;
  billing_type?: string;
  base_price: number | null;
  direct_cost: number | null;
  tax_included?: boolean | null;
  tax_rate_estimate_pct?: number | null;
  images: string[] | null;
  short_description?: string | null;
  commercial_description?: string | null;
  store_published?: boolean | null;
  ai_commerce_gate_blocked?: boolean;
  updated_at: string;
  [k: string]: unknown;
}

export interface FakeDb {
  products: FakeProduct[];
  product_images: Array<{ product_id: string; url: string }>;
  product_tags: Array<{ product_id: string; workspace_id: string; tag: string }>;
}

export interface FakeRequest {
  table: string;
  method: "select" | "update" | "delete";
  range?: [number, number];
  count?: boolean;
  head?: boolean;
  inSize?: number;
}

type Row = Record<string, unknown>;
type Pred = (row: Row) => boolean;

function norm(v: unknown): string {
  return String(v ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

function ilikeToRegex(pattern: string): RegExp {
  let re = "";
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === "\\" && i + 1 < pattern.length) {
      re += pattern[++i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    } else if (c === "%") re += ".*";
    else if (c === "_") re += ".";
    else re += c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`, "is");
}

function splitTopLevel(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const c of s) {
    if (c === "(") depth++;
    if (c === ")") depth--;
    if (c === "," && depth === 0) {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  if (cur) out.push(cur);
  return out;
}

function getField(row: Row, col: string): unknown {
  return row[col];
}

function condition(col: string, op: string, value: string): Pred {
  switch (op) {
    case "is":
      return (r) => (value === "null" ? getField(r, col) == null : getField(r, col) === (value === "true"));
    case "eq":
      if (value === "{}") return (r) => Array.isArray(getField(r, col)) && (getField(r, col) as unknown[]).length === 0;
      return (r) => {
        const v = getField(r, col);
        return v != null && String(v) === value;
      };
    case "lt":
      return (r) => getField(r, col) != null && Number(getField(r, col)) < Number(value);
    case "gt":
      return (r) => getField(r, col) != null && Number(getField(r, col)) > Number(value);
    case "ilike": {
      const re = ilikeToRegex(value);
      return (r) => getField(r, col) != null && re.test(String(getField(r, col)));
    }
    case "match": {
      const re = new RegExp(value.replace(/\[\[:space:\]\]/g, "\\s"));
      return (r) => getField(r, col) != null && re.test(String(getField(r, col)));
    }
    default:
      throw new Error(`operador não suportado no falso PostgREST: ${op}`);
  }
}

function parseLogic(expr: string): Pred {
  const m = /^(and|or)\((.*)\)$/s.exec(expr);
  if (m) {
    const parts = splitTopLevel(m[2]).map(parseLogic);
    return m[1] === "and" ? (r) => parts.every((p) => p(r)) : (r) => parts.some((p) => p(r));
  }
  const first = expr.indexOf(".");
  const second = expr.indexOf(".", first + 1);
  return condition(expr.slice(0, first), expr.slice(first + 1, second), expr.slice(second + 1));
}

export function createFakeSupabase(db: FakeDb, opts: { maxRows?: number; searchNorm?: boolean } = {}) {
  const maxRows = opts.maxRows ?? 1000;
  const hasSearchNorm = opts.searchNorm !== false;
  const requests: FakeRequest[] = [];

  const withComputed = (p: FakeProduct): Row => ({
    ...p,
    search_norm: norm([p.name, p.sku, p.category, p.brand, p.barcode].filter(Boolean).join(" ")),
  });

  function from(table: keyof FakeDb | string) {
    const preds: Pred[] = [];
    const orders: Array<{ col: string; asc: boolean; nullsFirst: boolean }> = [];
    let select = "*";
    let countExact = false;
    let head = false;
    let range: [number, number] | null = null;
    let limit: number | null = null;
    let method: FakeRequest["method"] = "select";
    let patch: Row | null = null;
    let inSize: number | undefined;
    let tagFilter: string | null = null;
    let noImagesFilter = false;
    let missingColumn: string | null = null;

    const builder = {
      select(cols = "*", o?: { count?: string; head?: boolean }) {
        select = cols;
        countExact = o?.count === "exact";
        head = !!o?.head;
        return builder;
      },
      update(p: Row) {
        method = "update";
        patch = p;
        return builder;
      },
      delete() {
        method = "delete";
        return builder;
      },
      eq(col: string, v: unknown) {
        if (col === "product_tags.tag") {
          tagFilter = String(v);
          return builder;
        }
        preds.push((r) => r[col] === v);
        return builder;
      },
      gt(col: string, v: number) {
        preds.push((r) => r[col] != null && Number(r[col]) > v);
        return builder;
      },
      gte(col: string, v: string | number) {
        preds.push((r) => r[col] != null && String(r[col]) >= String(v));
        return builder;
      },
      lt(col: string, v: number) {
        preds.push((r) => r[col] != null && Number(r[col]) < v);
        return builder;
      },
      is(col: string, v: null) {
        if (col === "product_images") {
          noImagesFilter = true;
          return builder;
        }
        preds.push((r) => (v === null ? r[col] == null : r[col] === v));
        return builder;
      },
      in(col: string, values: unknown[]) {
        inSize = values.length;
        const set = new Set(values);
        preds.push((r) => set.has(r[col]));
        return builder;
      },
      ilike(col: string, pattern: string) {
        if (col === "search_norm" && !hasSearchNorm) missingColumn = col;
        const re = ilikeToRegex(pattern);
        preds.push((r) => r[col] != null && re.test(String(r[col])));
        return builder;
      },
      or(expr: string) {
        preds.push(parseLogic(`or(${expr})`));
        return builder;
      },
      order(col: string, o?: { ascending?: boolean; nullsFirst?: boolean }) {
        orders.push({ col, asc: o?.ascending !== false, nullsFirst: o?.nullsFirst ?? !(o?.ascending !== false) });
        return builder;
      },
      range(a: number, b: number) {
        range = [a, b];
        return builder;
      },
      limit(n: number) {
        limit = n;
        return builder;
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      then(resolve: (v: any) => unknown, reject?: (e: unknown) => unknown) {
        try {
          return Promise.resolve(run()).then(resolve, reject);
        } catch (e) {
          return Promise.reject(e).then(resolve, reject);
        }
      },
    };

    function run() {
      requests.push({ table: String(table), method, range: range ?? undefined, count: countExact, head, inSize });
      if (missingColumn) return { data: null, error: { code: "42703", message: `column ${missingColumn} does not exist` }, count: null };
      const source = (db as unknown as Record<string, Row[]>)[table as string] ?? [];
      let rows: Row[] = table === "products" ? (source as unknown as FakeProduct[]).map(withComputed) : source.slice();

      const imagesBy = new Map<string, Array<{ url: string }>>();
      if (table === "products") {
        for (const im of db.product_images) {
          const list = imagesBy.get(im.product_id) ?? [];
          list.push({ url: im.url });
          imagesBy.set(im.product_id, list);
        }
        if (select.includes("product_tags!inner")) {
          const tagged = new Set(
            db.product_tags.filter((t) => tagFilter == null || t.tag === tagFilter).map((t) => t.product_id),
          );
          rows = rows.filter((r) => tagged.has(r.id as string));
        }
        if (noImagesFilter) rows = rows.filter((r) => !imagesBy.has(r.id as string));
      }

      rows = rows.filter((r) => preds.every((p) => p(r)));

      if (method === "update") {
        const ids = new Set(rows.map((r) => r.id));
        for (const p of (db as unknown as Record<string, Row[]>)[table as string]) {
          if (ids.has(p.id)) Object.assign(p, patch);
        }
        return { data: null, error: null };
      }
      if (method === "delete") {
        const ids = new Set(rows.map((r) => r.id));
        const list = (db as unknown as Record<string, Row[]>)[table as string];
        for (let i = list.length - 1; i >= 0; i--) if (ids.has(list[i].id)) list.splice(i, 1);
        return { data: null, error: null };
      }

      if (orders.length) {
        rows.sort((a, b) => {
          for (const o of orders) {
            const va = a[o.col];
            const vb = b[o.col];
            const an = va == null;
            const bn = vb == null;
            if (an !== bn) return an === o.nullsFirst ? -1 : 1;
            if (an && bn) continue;
            let c = 0;
            if (typeof va === "number" && typeof vb === "number") c = va - vb;
            else c = String(va) < String(vb) ? -1 : String(va) > String(vb) ? 1 : 0;
            if (c !== 0) return o.asc ? c : -c;
          }
          return 0;
        });
      }

      const total = rows.length;
      if (head) return { data: null, error: null, count: countExact ? total : null };

      let from = 0;
      let to = rows.length - 1;
      if (range) {
        [from, to] = range;
        if (from > 0 && from >= total) {
          return { data: null, error: { code: "PGRST103", message: "Requested range not satisfiable" }, count: null };
        }
      }
      if (limit != null) to = Math.min(to, from + limit - 1);
      to = Math.min(to, from + maxRows - 1); // corte max-rows do servidor
      const pageRows = rows.slice(from, to + 1).map((r) => {
        const out: Row = { ...r };
        delete out.search_norm;
        if (table === "products" && select.includes("product_images")) out.product_images = imagesBy.get(r.id as string) ?? [];
        return out;
      });
      return { data: pageRows, error: null, count: countExact ? total : null };
    }

    return builder;
  }

  return { from, requests };
}

/** Gera um catálogo determinístico de `n` produtos para um workspace. */
export function makeCatalog(workspaceId: string, n: number, startAt = 0): FakeProduct[] {
  const out: FakeProduct[] = [];
  for (let i = startAt; i < startAt + n; i++) {
    const num = String(i).padStart(6, "0");
    out.push({
      id: `${workspaceId.slice(0, 4)}-0000-0000-0000-${num.padStart(12, "0")}`,
      workspace_id: workspaceId,
      name: `Produto ${num}`,
      sku: `SKU-${num}`,
      barcode: `560${num.padStart(10, "0")}`,
      category: i % 3 === 0 ? "Alarmes" : i % 3 === 1 ? "Câmaras" : null,
      status: i % 10 === 9 ? "archived" : "active",
      product_type: "product",
      billing_type: "one_time",
      // Muitos preços iguais, para testar o desempate por id entre páginas.
      base_price: i % 7 === 0 ? 0 : (i % 50) * 10,
      direct_cost: i % 4 === 0 ? null : (i % 50) * 9,
      tax_included: false,
      tax_rate_estimate_pct: 23,
      images: i % 5 === 0 ? [`https://img/${num}.jpg`] : [],
      short_description: i % 2 === 0 ? "desc" : null,
      commercial_description: null,
      store_published: i % 2 === 0,
      ai_commerce_gate_blocked: false,
      // Muitas datas iguais (blocos de 100), como numa importação em massa.
      updated_at: new Date(Date.UTC(2026, 11, 1) + Math.floor(i / 100) * 60_000).toISOString(),
    });
  }
  return out;
}
