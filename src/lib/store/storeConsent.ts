import { useSyncExternalStore } from "react";
import { safeStorageGet, safeStorageSet } from "@/lib/browser/safeBrowser";

/**
 * Escolha de cookies do visitante na loja pública (aviso `StoreCookieConsent`): fonte única.
 * As estatísticas da loja só arrancam depois de aceites; recusar ou não responder = não medir.
 */
export const STORE_CONSENT_KEY = "store_cookie_consent";
const CHANGE_EVENT = "store-consent-change";
const OPEN_EVENT = "store-consent-open";

export interface StoreConsentState {
  value: "accepted" | "rejected" | "custom";
  analytics: boolean;
  marketing: boolean;
}

export function readStoreConsent(): StoreConsentState | null {
  try {
    const raw = safeStorageGet("local", STORE_CONSENT_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<StoreConsentState> | null) : null;
    if (!parsed || typeof parsed !== "object") return null;
    return { value: parsed.value ?? "custom", analytics: parsed.analytics === true, marketing: parsed.marketing === true };
  } catch {
    return null;
  }
}

export function writeStoreConsent(state: StoreConsentState): void {
  safeStorageSet("local", STORE_CONSENT_KEY, JSON.stringify(state));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function storeAnalyticsAllowed(): boolean {
  return readStoreConsent()?.analytics === true;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Muda na hora quando o visitante aceita ou retira o consentimento. */
export function useStoreAnalyticsAllowed(): boolean {
  return useSyncExternalStore(subscribe, storeAnalyticsAllowed, () => false);
}

export function openStoreCookiePreferences(): void {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenStoreCookiePreferences(open: () => void): () => void {
  window.addEventListener(OPEN_EVENT, open);
  return () => window.removeEventListener(OPEN_EVENT, open);
}
