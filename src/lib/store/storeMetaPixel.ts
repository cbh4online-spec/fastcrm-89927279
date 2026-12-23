/**
 * Pixel da Meta de cada loja (`store_settings.facebook_pixel_id`). Só mede com consentimento de
 * marketing dado no aviso de cookies da loja; nunca usa o pixel do FastCRM nem o de outra loja.
 */
import { safeRandomId } from "@/lib/browser/safeBrowser";
import { isPlatformHost } from "@/lib/store/storeHost";
import {
  onStoreConsentChange,
  readStoreConsent,
} from "@/lib/store/storeConsent";
import {
  initMetaPixel,
  revokeMetaPixel,
  trackMetaPixel,
} from "@/lib/tracking/metaPixel";

interface PendingEvent {
  path: string;
  send: () => void;
}
interface Target {
  workspaceId: string;
  pixelId: string;
}

/** undefined = definições da loja por carregar; null = loja sem pixel. */
let target: Target | null | undefined;
let pending: PendingEvent[] = [];
let lastPageView = "";
const MAX_PENDING = 20;

/** Página de uma loja: /store/* ou o domínio próprio de uma loja. */
export function isStoreLocation(hostname: string, pathname: string): boolean {
  return (
    pathname === "/store" ||
    pathname.startsWith("/store/") ||
    !isPlatformHost(hostname)
  );
}

export function setStoreMetaTarget(next: Target | null | undefined): void {
  target = next;
  // Saiu da loja: se voltar à mesma página, é uma visita nova.
  if (!isStoreLocation(window.location.hostname, window.location.pathname))
    lastPageView = "";
  if (next === null) pending = [];
  flush();
}

const isActive = (): boolean =>
  !!target && readStoreConsent()?.marketing === true;

function flush(): void {
  if (readStoreConsent()?.marketing === false) {
    pending = [];
    revokeMetaPixel();
  }
  if (!isActive()) return;
  initMetaPixel(target!.pixelId);
  const events = pending;
  pending = [];
  // Só a página que o visitante está a ver quando aceita, não as que viu antes de responder.
  for (const event of events)
    if (event.path === window.location.pathname) event.send();
}

/** Volta a tentar quando o visitante responde ao aviso de cookies. */
export const watchStoreMetaConsent = (): (() => void) =>
  onStoreConsentChange(flush);

function whenAllowed(send: () => void): void {
  if (isActive()) {
    flush();
    send();
    return;
  }
  if (target === null || readStoreConsent()?.marketing === false) return;
  pending = [...pending, { path: window.location.pathname, send }].slice(
    -MAX_PENDING,
  );
}

function cookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

/** Repete o evento no servidor com o mesmo id; a Meta conta-o uma só vez. */
function relayToServer(
  eventName: string,
  params: Record<string, unknown>,
  eventId: string,
): void {
  const projectId = import.meta.env["VITE_SUPABASE_PROJECT_ID"];
  if (!projectId || !target) return;
  void fetch(`https://${projectId}.supabase.co/functions/v1/store-capi-event`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      workspace_id: target.workspaceId,
      marketing_consent: true,
      event_name: eventName,
      event_id: eventId,
      event_source_url: window.location.origin + window.location.pathname,
      fbp: cookie("_fbp"),
      fbc: cookie("_fbc"),
      custom_data: params,
    }),
    keepalive: true,
  }).catch(() => undefined);
}

/** Páginas pessoais (encomenda, descarregamentos, carrinho recuperado): o endereço não sai da loja. */
const PRIVATE_PATH = /^\/store\/[^/]+\/(order|orders|downloads|recover)(\/|$)/;

export function trackStorePageView(): void {
  const { pathname } = window.location;
  // Voltar a montar a página não é uma visita nova.
  if (pathname === lastPageView) return;
  lastPageView = pathname;
  if (PRIVATE_PATH.test(pathname)) return;
  whenAllowed(() =>
    trackMetaPixel(target!.pixelId, "PageView", {}, safeRandomId()),
  );
}

export function trackStoreMetaEvent(
  eventName: string,
  params: Record<string, unknown>,
  eventId: string,
  /** Repetir no servidor (`store-capi-event`), só para os eventos que ele aceita. */
  relay: boolean,
): void {
  whenAllowed(() => {
    trackMetaPixel(target!.pixelId, eventName, params, eventId);
    if (relay) relayToServer(eventName, params, eventId);
  });
}

/** O que o checkout junta à encomenda para a compra poder ser medida; undefined sem consentimento. */
export function storeCheckoutMetaSignals() {
  if (!isActive()) return undefined;
  return {
    marketingConsent: true as const,
    fbp: cookie("_fbp"),
    fbc: cookie("_fbc"),
    sourceUrl: window.location.origin + window.location.pathname,
  };
}
