import { useEffect } from "react";
import { useLocation } from "@/lib/router-compat";
import { isStoreLocation } from "@/lib/store/storeMetaPixel";
import {
  PLATFORM_META_PIXEL_ID,
  initMetaPixel,
  trackMetaPixel,
} from "@/lib/tracking/metaPixel";
import { useConsent } from "../../hooks/useConsent";

/**
 * Pixel do site do FastCRM: só com consentimento de marketing e nunca nas lojas dos clientes,
 * que têm o seu próprio pixel (StoreMetaPixel). Envia um PageView por página.
 */
export function MetaPixelLoader() {
  const { consent, hasConsented } = useConsent();
  const { pathname } = useLocation();
  const enabled =
    hasConsented &&
    consent.marketing &&
    !isStoreLocation(window.location.hostname, pathname);

  useEffect(() => {
    if (!enabled) return;
    initMetaPixel(PLATFORM_META_PIXEL_ID);
    trackMetaPixel(PLATFORM_META_PIXEL_ID, "PageView");
  }, [enabled, pathname]);

  return null;
}
