import { useSyncExternalStore } from "react";
import { safeStorageGet, safeStorageSet } from "@/lib/browser/safeBrowser";
import { currentStorePathname } from "@/lib/store/storeShortPath";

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
export function storeConsentKey(pathname = currentStorePathname()): string {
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

/** Sem consentimento (recusado ou retirado), apaga o que as estatísticas e o marketing já tinham guardado. */
function clearRefusedIdentifiers(consent: StoreConsent): void {
  try {
    if (!consent.analytics) {
      for (const key of ["store_view_session_id", "ai_commerce_first_touch"])
        window.localStorage.removeItem(key);
      window.sessionStorage.removeItem("ai_commerce_attribution");
    }
    const refused = [
      ...(consent.analytics ? [] : ["_ga"]),
      ...(consent.marketing ? [] : ["_fbp", "_fbc"]),
    ];
    // Estes cookies são criados no domínio principal (ex.: .vigiatotal.com), por isso apaga-se em cada nível.
    const labels = window.location.hostname.split(".");
    const domains = labels.map((_, i) => labels.slice(i).join("."));
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.split("=")[0]!.trim();
      if (
        !refused.some(
          (r) => name === r || (r === "_ga" && name.startsWith("_ga_")),
        )
      )
        continue;
      const expired = `${name}=; Max-Age=0; path=/`;
      document.cookie = expired;
      for (const domain of domains)
        document.cookie = `${expired}; domain=${domain}`;
    }
  } catch {
    /* armazenamento indisponível */
  }
}

/** Guarda a escolha e avisa quem depende dela, sem ser preciso recarregar a página. */
export function writeStoreConsent(consent: StoreConsent): void {
  safeStorageSet("local", storeConsentKey(), JSON.stringify(consent));
  clearRefusedIdentifiers(consent);
  window.dispatchEvent(
    new CustomEvent<StoreConsent>(CONSENT_EVENT, { detail: consent }),
  );
}

export function onStoreConsentChange(
  listener: (consent: StoreConsent) => void,
): () => void {
  const handler = (e: Event) =>
    listener((e as CustomEvent<StoreConsent>).detail);
  // Resposta dada noutro separador da mesma loja: o browser só avisa por `storage`.
  const fromOtherTab = (e: StorageEvent) => {
    if (e.key !== null && e.key !== storeConsentKey()) return;
    listener(
      readStoreConsent() ?? {
        value: "rejected",
        analytics: false,
        marketing: false,
      },
    );
  };
  window.addEventListener(CONSENT_EVENT, handler);
  window.addEventListener("storage", fromOtherTab);
  return () => {
    window.removeEventListener(CONSENT_EVENT, handler);
    window.removeEventListener("storage", fromOtherTab);
  };
}

/** As estatísticas da loja só arrancam depois de aceites; recusar ou não responder = não medir. */
export function storeAnalyticsAllowed(): boolean {
  return readStoreConsent()?.analytics === true;
}

/** Muda na hora quando o visitante aceita ou retira o consentimento. */
export function useStoreAnalyticsAllowed(): boolean {
  return useSyncExternalStore(
    onStoreConsentChange,
    storeAnalyticsAllowed,
    () => false,
  );
}

const OPEN_EVENT = "store-cookie-preferences-open";

/** «Gerir cookies»: reabre o aviso para mudar ou retirar a escolha. */
export function openStoreCookiePreferences(): void {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenStoreCookiePreferences(open: () => void): () => void {
  window.addEventListener(OPEN_EVENT, open);
  return () => window.removeEventListener(OPEN_EVENT, open);
}
