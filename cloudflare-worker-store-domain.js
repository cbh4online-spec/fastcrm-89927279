/**
 * Cloudflare Worker — loja com domínio próprio (ex.: vigiatotal.com)
 *
 * 1) /llms.txt, /robots.txt e /sitemap.xml passam a ser os dessa loja (função store-public-files).
 * 2) Nas páginas da loja (raiz e /store/...), o HTML que chega antes do JavaScript leva o título,
 *    a descrição, og:*, canonical e JSON-LD da loja ou da ficha (função store-page-meta), em vez dos
 *    da plataforma. Vale para todos os pedidos (robôs e visitantes): a página é a mesma, só o <head>
 *    e o resumo para quem não corre JavaScript mudam.
 * 3) Uma ficha ou categoria que não existe responde 404; o endereço antigo de uma categoria
 *    (?category=<id>) passa com 301 para o novo (/store/<loja>/categoria/<nome>).
 * 4) Com as rotas opcionais, um endereço que não é da loja responde 404 sem indexar, em vez da
 *    página da plataforma.
 *
 * Se uma função falhar ou o domínio não for de nenhuma loja, serve-se a resposta do alojamento sem alterações.
 *
 * NÃO associar a fastcrm.metodopare.ai: esse domínio continua como está.
 *
 * CONFIGURAÇÃO (uma vez por domínio de loja):
 * 1. O domínio tem de estar no Cloudflare com o registo em modo «Proxied» (nuvem laranja)
 *    e ligado ao projeto no Lovable com a opção «Uses Cloudflare or similar proxy».
 * 2. Workers & Pages → criar Worker → colar este código → Deploy.
 * 3. Settings → Domains & Routes → adicionar as rotas (o «*» inicial cobre o domínio e o www):
 *      *vigiatotal.com/
 *      *vigiatotal.com/store/*
 *      *vigiatotal.com/llms.txt
 *      *vigiatotal.com/robots.txt
 *      *vigiatotal.com/sitemap.xml
 *    Opcional, para o ponto 4 (o plano gratuito conta cada pedido que passa pelo Worker, por isso
 *    os ficheiros da aplicação ficam de fora):
 *      *vigiatotal.com/assets/*   → Worker: None
 *      *vigiatotal.com/*          → este Worker
 *
 * VERIFICAR:
 *   curl -s https://vigiatotal.com/llms.txt | head -1        → "# Vigia Total"
 *   curl -s https://vigiatotal.com/robots.txt | grep Sitemap → "Sitemap: https://vigiatotal.com/sitemap.xml"
 *   curl -s https://vigiatotal.com/store/ajax | grep -o "<title>[^<]*"   → "<title>Vigia Total"
 *   curl -s -A "facebookexternalhit/1.1" https://vigiatotal.com/store/ajax/product/<slug> | grep -o 'og:title" content="[^"]*'
 */

const FUNCTIONS_URL = "https://eumnfkccyvlyoyjchiwe.supabase.co/functions/v1";
const FILES = {
  "/llms.txt": "llms.txt",
  "/robots.txt": "robots.txt",
  "/sitemap.xml": "sitemap.xml",
};
const TYPES = {
  "llms.txt": "text/plain; charset=utf-8",
  "robots.txt": "text/plain; charset=utf-8",
  "sitemap.xml": "application/xml; charset=utf-8",
};
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Etiquetas da plataforma retiradas do <head> antes de entrarem as da loja.
const PLATFORM_HEAD_TAGS = [
  "title",
  'meta[name="description"]',
  'meta[name="keywords"]',
  'meta[name="author"]',
  'meta[name="robots"]',
  'meta[property^="og:"]',
  'meta[name^="twitter:"]',
  'link[rel="canonical"]',
  'script[type="application/ld+json"]',
].join(", ");
// Só saem quando a loja tem ícone próprio (vem em meta.head); senão ficam os da plataforma.
const PLATFORM_ICON_TAGS = 'link[rel="icon"], link[rel="apple-touch-icon"]';

async function storeFile(request, url, file) {
  try {
    const target = `${FUNCTIONS_URL}/store-public-files?host=${encodeURIComponent(url.hostname)}&file=${file}`;
    const res = await fetch(target, {
      cf: {
        cacheTtlByStatus: { "200-299": 3600, 404: 600, "500-599": 0 },
        cacheEverything: true,
      },
    });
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
}

async function pageMeta(url) {
  try {
    const category = url.searchParams.get("category") || "";
    const target =
      `${FUNCTIONS_URL}/store-page-meta?host=${encodeURIComponent(url.hostname)}&path=${encodeURIComponent(url.pathname)}` +
      (UUID_RE.test(category) ? `&category=${category}` : "");
    const res = await fetch(target, {
      cf: {
        cacheTtlByStatus: { "200-299": 600, 404: 600, "500-599": 0 },
        cacheEverything: true,
      },
    });
    if (res.status === 404) {
      // «not a store page» = o domínio é da loja mas o caminho não; os outros 404 não dizem nada da página.
      const reason = await res.json();
      return reason && reason.error === "not a store page"
        ? { notStorePage: true }
        : null;
    }
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data.head === "string" && data.head ? data : null;
  } catch (_) {
    return null;
  }
}

function categoryRedirect(url, path) {
  const target = new URL(url);
  target.pathname = path;
  target.searchParams.delete("category");
  return new Response(null, {
    status: 301,
    headers: {
      Location: target.toString(),
      "Cache-Control": "public, max-age=600",
    },
  });
}

async function storePage(request, url) {
  const [origin, found] = await Promise.all([fetch(request), pageMeta(url)]);
  if (
    found &&
    typeof found.redirect === "string" &&
    found.redirect.startsWith("/store/")
  )
    return categoryRedirect(url, found.redirect);
  const type = origin.headers.get("content-type") || "";
  if (!found || origin.status !== 200 || !type.includes("text/html"))
    return origin;

  // Endereço que não é da loja: 404, sem o título nem o texto da plataforma.
  const meta = found.notStorePage
    ? {
        status: 404,
        head: '<title>Página não encontrada</title>\n<meta name="robots" content="noindex,nofollow">',
        body: "<h1>Página não encontrada</h1>",
      }
    : found;
  const hasOwnIcon = meta.head.includes('<link rel="icon"');
  const rewritten = new HTMLRewriter()
    .on(PLATFORM_HEAD_TAGS, { element: (el) => el.remove() })
    .on(PLATFORM_ICON_TAGS, {
      element: (el) => {
        if (hasOwnIcon) el.remove();
      },
    })
    .on('meta[name="apple-mobile-web-app-title"]', {
      element: (el) => {
        if (meta.siteName) el.setAttribute("content", String(meta.siteName));
      },
    })
    .on("head", {
      element: (el) => el.append(`\n${meta.head}\n`, { html: true }),
    })
    // Resumo para quem não corre JavaScript (o React substitui-o ao arrancar).
    .on('div#root > div[aria-hidden="true"]', {
      element: (el) => {
        if (typeof meta.body === "string")
          el.setInnerContent(meta.body, { html: true });
      },
    })
    .transform(origin);

  const headers = new Headers(rewritten.headers);
  // O conteúdo mudou: os validadores do alojamento já não o descrevem.
  headers.delete("etag");
  headers.delete("last-modified");
  headers.delete("content-length");
  return new Response(rewritten.body, {
    status: meta.status === 404 ? 404 : 200,
    headers,
  });
}

/** Página pedida por um browser ou robô: não é ficheiro, API nem caminho interno do alojamento. */
function isPageRequest(request, url) {
  if (url.pathname === "/" || url.pathname.startsWith("/store/")) return true;
  if (
    /^\/(api|assets|_|~)/.test(url.pathname) ||
    /\.[a-z0-9]{2,5}$/i.test(url.pathname)
  )
    return false;
  return (request.headers.get("accept") || "").includes("text/html");
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const isRead = request.method === "GET" || request.method === "HEAD";
    const file = FILES[url.pathname];
    if (file && isRead) return storeFile(request, url, file);
    if (request.method === "GET" && isPageRequest(request, url)) {
      return storePage(request, url);
    }
    return fetch(request);
  },
};
