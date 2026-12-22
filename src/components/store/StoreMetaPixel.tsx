import { useEffect } from "react";
import { useLocation } from "@/lib/router-compat";
import { usePublicStoreSettings } from "@/hooks/useStoreSettings";
import {
  onStoreConsentChange,
  readStoreConsent,
  storeConsentKey,
} from "@/lib/store/storeConsent";
import {
  setStoreMetaTarget,
  trackStorePageView,
  watchStoreMetaConsent,
} from "@/lib/store/storeMetaPixel";

/** Põe o GA4 de acordo com a resposta desta loja, mesmo que já tenha sido carregado antes. */
function syncAnalyticsConsent(): void {
  const w = window as unknown as {
    __fcLoadGA?: () => void;
    gtag?: (...args: unknown[]) => void;
  };
  const allowed = readStoreConsent()?.analytics === true;
  if (allowed) w.__fcLoadGA?.();
  w.gtag?.("consent", "update", {
    analytics_storage: allowed ? "granted" : "denied",
  });
}

/** Mede a loja com o pixel dela. Sem pixel nas definições, a loja não carrega nada da Meta. */
export function StoreMetaPixel({ workspaceId }: { workspaceId: string }) {
  const { pathname } = useLocation();
  const { data, isSuccess, isError } = usePublicStoreSettings(workspaceId);
  const pixelId = data?.facebook_pixel_id?.trim() ?? "";
  const resolved = !!workspaceId && (isSuccess || isError);

  useEffect(() => watchStoreMetaConsent(), []);
  // No domínio próprio entra-se por «/», onde o script do GA4 ainda não sabe de que loja é a resposta.
  const consentKey = storeConsentKey(pathname);
  useEffect(() => {
    syncAnalyticsConsent();
    return onStoreConsentChange(syncAnalyticsConsent);
  }, [consentKey]);
  // Ao sair da loja, ou ao mudar de loja, deixa de medir com este pixel.
  useEffect(() => () => setStoreMetaTarget(undefined), [workspaceId]);
  useEffect(() => {
    if (resolved) setStoreMetaTarget(pixelId ? { workspaceId, pixelId } : null);
  }, [resolved, pixelId, workspaceId]);
  useEffect(() => trackStorePageView(), [pathname]);

  return null;
}
