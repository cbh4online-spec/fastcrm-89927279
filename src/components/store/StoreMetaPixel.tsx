import { useEffect } from "react";
import { useLocation } from "@/lib/router-compat";
import { usePublicStoreSettings } from "@/hooks/useStoreSettings";
import {
  setStoreMetaTarget,
  trackStorePageView,
  watchStoreMetaConsent,
} from "@/lib/store/storeMetaPixel";

/** Mede a loja com o pixel dela. Sem pixel nas definições, a loja não carrega nada da Meta. */
export function StoreMetaPixel({ workspaceId }: { workspaceId: string }) {
  const { pathname } = useLocation();
  const { data, isSuccess, isError } = usePublicStoreSettings(workspaceId);
  const pixelId = data?.facebook_pixel_id?.trim() ?? "";
  const resolved = !!workspaceId && (isSuccess || isError);

  useEffect(() => watchStoreMetaConsent(), []);
  // Ao sair da loja, ou ao mudar de loja, deixa de medir com este pixel.
  useEffect(() => () => setStoreMetaTarget(undefined), [workspaceId]);
  useEffect(() => {
    if (resolved) setStoreMetaTarget(pixelId ? { workspaceId, pixelId } : null);
  }, [resolved, pixelId, workspaceId]);
  useEffect(() => trackStorePageView(), [pathname]);

  return null;
}
