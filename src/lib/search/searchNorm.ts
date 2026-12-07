import { normalizeSearchTerm } from "./normalize";
import { phoneQueryDigits } from "./phoneSearch";

/**
 * Pesquisa no servidor sem acentos nem maiúsculas, através do campo calculado
 * `search_norm` (contactos, empresas e produtos). Enquanto a base de dados não
 * tiver esse campo, as pesquisas continuam pelo filtro antigo.
 */
export type SearchNormTable = "contacts" | "companies" | "products";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = any;

const probes = new WeakMap<object, Map<SearchNormTable, Promise<boolean>>>();

/** true se a tabela aceita filtros por `search_norm` neste servidor (verificado uma vez por sessão). */
export function supportsSearchNorm(client: AnyClient, table: SearchNormTable): Promise<boolean> {
  if (!client || typeof client.from !== "function") return Promise.resolve(false);
  let byTable = probes.get(client);
  if (!byTable) {
    byTable = new Map();
    probes.set(client, byTable);
  }
  let probe = byTable.get(table);
  if (!probe) {
    probe = (async () => {
      try {
        const { error } = await client.from(table).select("id").ilike("search_norm", "%\\_\\_sonda\\_\\_%").limit(1);
        return !error;
      } catch {
        return false;
      }
    })();
    byTable.set(table, probe);
  }
  return probe;
}

/** Palavras do termo, sem acentos, já escapadas para ilike (no máximo 8). */
export function searchNormWords(raw: unknown): string[] {
  return normalizeSearchTerm(raw)
    .replace(/[,()*\\]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8)
    .map((w) => w.replace(/[%_]/g, (m) => `\\${m}`));
}

/**
 * Palavras a procurar em `search_norm`, ou null quando deve ser usado o filtro
 * antigo: termo vazio, número de telefone (tem filtro próprio) ou servidor sem o campo.
 */
export async function resolveSearchNormWords(
  client: AnyClient,
  table: SearchNormTable,
  raw: unknown,
): Promise<string[] | null> {
  const words = searchNormWords(raw);
  if (!words.length || phoneQueryDigits(raw)) return null;
  return (await supportsSearchNorm(client, table)) ? words : null;
}

/** Aplica "todas as palavras, por qualquer ordem" sobre `search_norm`. */
export function applySearchNormWords<Q>(query: Q, words: string[]): Q {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any = query;
  for (const w of words) q = q.ilike("search_norm", `%${w}%`);
  return q as Q;
}
