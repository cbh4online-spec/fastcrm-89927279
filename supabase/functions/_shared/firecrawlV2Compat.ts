// Firecrawl v2: o v1 foi desligado (410 ENDPOINT_REMOVED). Este módulo traduz os pedidos
// antigos para o v2 e devolve as respostas no formato que o código existente já lê.

export const FIRECRAWL_V2_URL = "https://api.firecrawl.dev/v2";

type Json = Record<string, unknown>;

/** Converte um corpo de pedido v1 no equivalente v2 (o v2 recusa chaves desconhecidas). */
export function toV2Body(path: string, body: Json): Json {
  const out: Json = { ...body };
  if (path.startsWith("/crawl") && "maxDepth" in out) {
    if (out.maxDiscoveryDepth === undefined) out.maxDiscoveryDepth = out.maxDepth;
    delete out.maxDepth;
  }
  return out;
}

/** Repõe o formato v1 nas respostas: pesquisa como lista em `data`, mapa como lista de URLs. */
export function toLegacyShape(path: string, json: unknown): unknown {
  if (!json || typeof json !== "object") return json;
  const out = { ...(json as Json) };
  if (path.startsWith("/search")) {
    const data = out.data;
    if (data && typeof data === "object" && !Array.isArray(data)) {
      const web = (data as Json).web;
      out.data = Array.isArray(web) ? web : [];
    }
  }
  if (path.startsWith("/map") && Array.isArray(out.links)) {
    out.links = (out.links as unknown[])
      .map((l) => (typeof l === "string" ? l : (l as { url?: unknown } | null)?.url))
      .filter((u): u is string => typeof u === "string" && u.length > 0);
  }
  return out;
}

/**
 * Substituto de fetch("https://api.firecrawl.dev/v1<path>", init) para quem chama a API
 * diretamente: mesmo `init`, pedido enviado ao v2, resposta no formato antigo.
 */
export async function firecrawlFetch(path: string, init: RequestInit = {}): Promise<Response> {
  let body = init.body;
  if (typeof body === "string") {
    try {
      body = JSON.stringify(toV2Body(path, JSON.parse(body)));
    } catch { /* corpo não é JSON: segue como está */ }
  }
  const res = await fetch(`${FIRECRAWL_V2_URL}${path}`, { ...init, body });
  if (!res.ok) return res;
  const text = await res.text();
  try {
    return new Response(JSON.stringify(toLegacyShape(path, JSON.parse(text))), {
      status: res.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(text, { status: res.status });
  }
}
