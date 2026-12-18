/**
 * Cloudflare Worker — ficheiros públicos de uma loja com domínio próprio
 *
 * Em domínios de loja (ex.: vigiatotal.com), /llms.txt, /robots.txt e /sitemap.xml
 * passam a ser os dessa loja, gerados pela função store-public-files a partir das
 * definições da loja. Todos os outros pedidos seguem para o alojamento sem alteração.
 * Se a função falhar ou o domínio não for de nenhuma loja, serve-se o ficheiro do alojamento.
 *
 * NÃO associar a fastcrm.metodopare.ai: esse domínio continua a servir os ficheiros de public/.
 *
 * CONFIGURAÇÃO (uma vez por domínio de loja):
 * 1. O domínio tem de estar no Cloudflare com o registo em modo «Proxied» (nuvem laranja)
 *    e ligado ao projeto no Lovable com a opção «Uses Cloudflare or similar proxy».
 * 2. Workers & Pages → criar Worker → colar este código → Deploy.
 * 3. Settings → Domains & Routes → adicionar as rotas (apex e www):
 *      vigiatotal.com/llms.txt        www.vigiatotal.com/llms.txt
 *      vigiatotal.com/robots.txt      www.vigiatotal.com/robots.txt
 *      vigiatotal.com/sitemap.xml     www.vigiatotal.com/sitemap.xml
 *
 * VERIFICAR:
 *   curl -s https://vigiatotal.com/llms.txt | head -1        → "# Vigia Total"
 *   curl -s https://vigiatotal.com/robots.txt | grep Sitemap → "Sitemap: https://vigiatotal.com/sitemap.xml"
 */

const STORE_FILES_URL = "https://eumnfkccyvlyoyjchiwe.supabase.co/functions/v1/store-public-files";
const FILES = { "/llms.txt": "llms.txt", "/robots.txt": "robots.txt", "/sitemap.xml": "sitemap.xml" };
const TYPES = { "llms.txt": "text/plain; charset=utf-8", "robots.txt": "text/plain; charset=utf-8", "sitemap.xml": "application/xml; charset=utf-8" };

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const file = FILES[url.pathname];
    if (!file || (request.method !== "GET" && request.method !== "HEAD")) return fetch(request);

    try {
      const target = `${STORE_FILES_URL}?host=${encodeURIComponent(url.hostname)}&file=${file}`;
      const res = await fetch(target, { cf: { cacheTtl: 3600, cacheEverything: true } });
      if (res.ok) {
        return new Response(request.method === "HEAD" ? null : res.body, {
          status: 200,
          headers: {
            // O tipo é fixado aqui: o endereço da função devolve sempre text/plain.
            "Content-Type": TYPES[file],
            "Cache-Control": "public, max-age=3600",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
    } catch (_) {
      // segue para o alojamento
    }
    return fetch(request);
  },
};
