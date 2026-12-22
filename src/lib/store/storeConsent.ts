import { safeStorageGet, safeStorageSet } from "@/lib/browser/safeBrowser";

const CONSENT_KEY = "store_cookie_consent";
const CONSENT_EVENT = "store-cookie-consent-change";

/** Escolha do visitante no aviso de cookies da loja. */
export interface StoreConsent {
  value: "accepted" | "rejected" | "custom";
  analytics: boolean;
  marketing: boolean;
}

/** null = o visitante ainda não respondeu. */
export function readStoreConsent(): StoreConsent | null {
  try {
    const parsed = JSON.parse(safeStorageGet("local", CONSENT_KEY) ?? "null");
    return parsed && typeof parsed === "object"
      ? (parsed as StoreConsent)
      : null;
  } catch {
    return null;
  }
}

/** Guarda a escolha e avisa quem depende dela, sem ser preciso recarregar a página. */
export function writeStoreConsent(consent: StoreConsent): void {
  safeStorageSet("local", CONSENT_KEY, JSON.stringify(consent));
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
