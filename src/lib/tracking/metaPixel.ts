/**
 * Carregamento do Meta Pixel. Pode haver mais do que um pixel na mesma página (site do FastCRM
 * e loja de um cliente), por isso cada evento vai sempre para um pixel concreto (`trackSingle`).
 */
type Fbq = NonNullable<Window["fbq"]> & { disablePushState?: boolean };

const initialised = new Set<string>();
let revoked = false;

function ensureFbq(): Fbq {
  if (window.fbq) return window.fbq as Fbq;
  const n = function (...args: unknown[]) {
    if (n.callMethod) n.callMethod(...args);
    else n.queue.push(args);
  } as Fbq;
  n.push = n;
  n.loaded = true;
  n.version = "2.0";
  n.queue = [];
  // O PageView de cada página é enviado por nós; sem isto o script enviaria outro por navegação.
  n.disablePushState = true;
  window.fbq = n;
  if (!window._fbq) window._fbq = n;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
  return n;
}

/** Chamar só com consentimento de marketing. */
export function initMetaPixel(pixelId: string): void {
  const fbq = ensureFbq();
  if (revoked) {
    revoked = false;
    fbq("consent", "grant");
  }
  if (initialised.has(pixelId)) return;
  initialised.add(pixelId);
  // Só os eventos que enviamos: nada de cliques nem de textos da página recolhidos sozinhos.
  fbq("set", "autoConfig", false, pixelId);
  fbq("init", pixelId);
}

/** O consentimento foi retirado: apaga o que o script ainda não enviou e suspende o pixel. */
export function revokeMetaPixel(): void {
  const fbq = window.fbq;
  if (!initialised.size || typeof fbq !== "function") return;
  if (Array.isArray(fbq.queue))
    fbq.queue = (fbq.queue as unknown[][]).filter(
      ([command]) => command !== "trackSingle",
    );
  if (revoked) return;
  revoked = true;
  fbq("consent", "revoke");
}

/** Não faz nada enquanto este pixel não tiver sido iniciado. */
export function trackMetaPixel(
  pixelId: string,
  eventName: string,
  params: Record<string, unknown> = {},
  eventId?: string,
): void {
  if (!initialised.has(pixelId) || typeof window.fbq !== "function") return;
  window.fbq(
    "trackSingle",
    pixelId,
    eventName,
    params,
    ...(eventId ? [{ eventID: eventId }] : []),
  );
}

/** Pixel do site do FastCRM (nunca o das lojas dos clientes). */
export const PLATFORM_META_PIXEL_ID = "1751152942391229";
