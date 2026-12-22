import { safeStorageGet, safeStorageSet } from "@/lib/browser/safeBrowser";

const CONSENT_KEY = "store_cookie_consent";
const CONSENT_EVENT = "store-cookie-consent-change";

/** Escolha do visitante no aviso de cookies da loja. */
export interface StoreConsent {
  value: "accepted" | "rejected" | "custom";
  analytics: boolean;
  marketing: boolean;
}

/**
 * Cada loja guarda a sua resposta: no domínio do FastCRM há várias lojas e aceitar numa não vale
 * para outra. Fora de /store/* é a resposta do site do FastCRM. O script do GA4 em `__root.tsx`
 * lê a mesma chave.
 */
export function storeConsentKey(pathname = window.location.pathname): string {
  const slug = /^\/store\/([^/]+)/.exec(pathname)?.[1];
  return slug ? `${CONSENT_KEY}:${slug}` : CONSENT_KEY;
}

/** null = o visitante ainda não respondeu. */
export function readStoreConsent(): StoreConsent | null {
  try {
    const parsed = JSON.parse(
      safeStorageGet("local", storeConsentKey()) ?? "null",
    );
    return parsed && typeof parsed === "object"
      ? (parsed as StoreConsent)
      : null;
  } catch {
    return null;
  }
}

/** Guarda a escolha e avisa quem depende dela, sem ser preciso recarregar a página. */
export function writeStoreConsent(consent: StoreConsent): void {
  safeStorageSet("local", storeConsentKey(), JSON.stringify(consent));
  window.dispatchEvent(
    new CustomEvent<StoreConsent>(CONSENT_EVENT, { detail: consent }),
  );
}

export function onStoreConsentChange(
  listener: (consent: StoreConsent) => void,
): () => void {
  const handler = (e: Event) =>
    listener((e as CustomEvent<StoreConsent>).detail);
  window.addEventListener(CONSENT_EVENT, handler);
  return () => window.removeEventListener(CONSENT_EVENT, handler);
}
