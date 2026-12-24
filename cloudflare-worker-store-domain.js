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
 * 5) Endereços curtos (opcional): com a variável STORE_SLUG, a loja vive na raiz do domínio
 *    (/categoria/x, /product/x) e /store/<loja>/… passa para lá com 301.
 * 6) Um só endereço (opcional): com a variável STORE_HOST, as páginas pedidas com ou sem «www» ao
 *    contrário dela, ou por http, passam com um só 301 para https://<STORE_HOST>/….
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
 *    Endereços curtos, para o ponto 5: além da rota *vigiatotal.com/*, criar em Settings →
 *    Variables and Secrets a variável de texto STORE_SLUG com o slug da loja (ex.: ajax). Tem de ser
 *    igual ao das Definições da Loja: se o slug mudar, muda-se aqui também. Sem a variável, os
 *    endereços ficam /store/<loja>/…. Ligar só depois de publicar a aplicação e as funções.
 *
 *    Um só endereço, para o ponto 6: variável de texto STORE_HOST com o domínio tal como está nas
 *    Definições da Loja, sem https:// (ex.: vigiatotal.com). O registo do «www» no Cloudflare
 *    continua a ser preciso. Sem a variável, nada é encaminhado por causa do domínio.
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

// Páginas de /store/<loja>/… — igual a STORE_SHORT_SECTIONS (supabase/functions/_shared/storeShortPath.ts).
const STORE_SECTIONS = [
  "cancel",
  "catalog",
  "categoria",
  "checkout",
  "cookies",
  "downloads",
  "empresas",
  "gift-cards",
  "loyalty",
  "order",
  "orders",
  "privacy",
  "product",
  "recover",
  "referrals",
  "seller",
  "success",
  "terms",
  "wishlist",
];

const isSection = (path) => STORE_SECTIONS.includes(path.split("/")[1]);

/** /categoria/x → /store/<loja>/categoria/x; null = não é página da loja. */
function internalPath(path, base) {
  if (path === "/") return base;
  return isSection(path) ? base + path : null;
}

/** /store/<loja>/categoria/x → /categoria/x; null = não tem endereço curto. */
function shortPath(path, base) {
  if (path === base || path === `${base}/`) return "/";
  if (!path.startsWith(`${base}/`)) return null;
  const rest = path.slice(base.length);
  return isSection(rest) ? rest : null;
}

async function storeFile(request, url, file, slug) {
  try {
    const target = `${FUNCTIONS_URL}/store-public-files?host=${encodeURIComponent(url.hostname)}&file=${file}${slug ? "&short=1" : ""}`;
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

async function pageMeta(url, slug) {
  try {
    const category = url.searchParams.get("category") || "";
    const page = url.searchParams.get("page") || "";
    const target =
      `${FUNCTIONS_URL}/store-page-meta?host=${encodeURIComponent(url.hostname)}&path=${encodeURIComponent(url.pathname)}` +
      (UUID_RE.test(category) ? `&category=${category}` : "") +
      (/^[1-9]\d{0,2}$/.test(page) ? `&page=${page}` : "") +
      (slug ? "&short=1" : "");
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

const storeBase = (slug) => `/store/${encodeURIComponent(slug)}`;

/** Diz à aplicação que loja está na raiz deste domínio (src/lib/store/storeShortPath.ts). */
function markStoreRoot(rewriter, slug) {
  if (!slug) return rewriter;
  const content = slug.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return rewriter.on("head", {
    element: (el) =>
      el.prepend(`<meta name="store-root" content="${content}">`, {
        html: true,
      }),
  });
}

/** O conteúdo mudou: os validadores do alojamento já não o descrevem. */
function withoutValidators(res, status = 200) {
  const headers = new Headers(res.headers);
  headers.delete("etag");
  headers.delete("last-modified");
  headers.delete("content-length");
  return new Response(res.body, { status, headers });
}

function categoryRedirect(url, path) {
  const target = new URL(url);
  target.searchParams.delete("category");
  return movedTo(target, path);
}

/** O mesmo endereço em https e no domínio de STORE_HOST; `url` tal como está se não houver nada a mudar. */
function homeUrl(url, host) {
  const bare = (name) => name.toLowerCase().replace(/^www\./, "");
  if (!host || bare(url.hostname) !== bare(host)) return url;
  if (url.protocol === "https:" && url.hostname === host.toLowerCase())
    return url;
  const target = new URL(url);
  target.protocol = "https:";
  target.hostname = host;
  target.port = "";
  return target;
}

function movedTo(url, path) {
  const target = new URL(url);
  target.pathname = path;
  return new Response(null, {
    status: 301,
    headers: {
      Location: target.toString(),
      "Cache-Control": "public, max-age=600",
    },
  });
}

/** `url` = endereço pedido; `inner` = o mesmo com o caminho interno da loja. */
async function storePage(request, url, inner, slug) {
  const [origin, found] = await Promise.all([
    fetch(inner === url ? request : new Request(inner, request)),
    pageMeta(inner, slug),
  ]);
  if (
    found &&
    typeof found.redirect === "string" &&
    found.redirect.startsWith("/store/")
  )
    return categoryRedirect(
      url,
      (slug && shortPath(found.redirect, storeBase(slug))) || found.redirect,
    );
  const type = origin.headers.get("content-type") || "";
  if (origin.status !== 200 || !type.includes("text/html")) return origin;
  if (!found) {
    // Sem os dados da loja serve-se a página do alojamento, mas a aplicação tem de saber que loja abrir.
    return slug
      ? withoutValidators(
          markStoreRoot(new HTMLRewriter(), slug).transform(origin),
        )
      : origin;
  }

  // Endereço que não é da loja: 404, sem o título nem o texto da plataforma.
  const meta = found.notStorePage
    ? {
        status: 404,
        head: '<title>Página não encontrada</title>\n<meta name="robots" content="noindex,nofollow">',
        body: "<h1>Página não encontrada</h1>",
      }
    : found;
  const hasOwnIcon = meta.head.includes('<link rel="icon"');
  const rewritten = markStoreRoot(new HTMLRewriter(), slug)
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

  return withoutValidators(rewritten, meta.status === 404 ? 404 : 200);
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
  async fetch(request, env) {
    const url = new URL(request.url);
    const isRead = request.method === "GET" || request.method === "HEAD";
    const file = FILES[url.pathname];
    const slug = String((env && env.STORE_SLUG) || "").trim();
    if (file && isRead) return storeFile(request, url, file, slug);
    const home = homeUrl(url, String((env && env.STORE_HOST) || "").trim());
    let inner = url;
    if (slug && isRead) {
      const base = storeBase(slug);
      const visible = shortPath(url.pathname, base);
      // O endereço antigo de uma categoria (?category=<id>) segue para baixo: um só 301 até ao nome.
      const isOldCategory =
        visible === "/" && UUID_RE.test(url.searchParams.get("category") || "");
      if (visible && !isOldCategory) return movedTo(home, visible);
      const path = internalPath(url.pathname, base);
      if (path) {
        inner = new URL(url);
        inner.pathname = path;
      }
    }
    // Só páginas: ficheiros, API, formulários e webhooks respondem onde foram pedidos.
    if (home !== url && isRead && isPageRequest(request, inner))
      return movedTo(home, url.pathname);
    if (request.method === "GET" && isPageRequest(request, inner)) {
      return storePage(request, url, inner, slug);
    }
    if (inner !== url) return fetch(new Request(inner, request));
    return fetch(request);
  },
};
