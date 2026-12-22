import { useStoreVisitorTracking } from "@/hooks/useStoreVisitorTracking";
import { useStoreAnalyticsAllowed } from "@/lib/store/storeConsent";

interface StoreVisitorTrackerProps {
  workspaceId: string | undefined;
  currentPage: string;
  productId?: string | undefined;
}

/** Mede a visita só depois de o visitante aceitar as estatísticas no aviso de cookies. */
export function StoreVisitorTracker(props: StoreVisitorTrackerProps) {
  return useStoreAnalyticsAllowed() ? (
    <ActiveVisitorTracker {...props} />
  ) : null;
}

function ActiveVisitorTracker({ workspaceId, currentPage, productId }: StoreVisitorTrackerProps) {
  const { trackEvent, getScore } = useStoreVisitorTracking({ workspaceId, currentPage, productId });

  // Expose trackEvent and getScore on window for cross-component access (e.g. ChatWidget proactive triggers)
  if (typeof window !== "undefined") {
    (window as any).__fastcrm_visitor = { trackEvent, getScore };
  }

  return null;
}
