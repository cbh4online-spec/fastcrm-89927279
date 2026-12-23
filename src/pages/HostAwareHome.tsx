import { useQueryClient } from "@tanstack/react-query";
import { lazy, useEffect, useState } from "react";
import { Navigate } from "@/lib/router-compat";
import { customDomainStoreQuery } from "@/lib/store/storefrontReads";
import { isPlatformHost } from "@/lib/store/storeHost";

const StaticLandingRedirect = lazy(() => import("@/pages/StaticLandingRedirect"));

/**
 * Página inicial "/". No domínio da plataforma abre a landing estática
 * «A quem ligar hoje?» (public/a-quem-ligar/index.html; a apresentação antiga
 * continua em /fastcrm); no domínio próprio de uma loja
 * (store_settings.custom_domain) abre essa loja. Se a procura falhar, abre a landing (fail soft).
 */
export default function HostAwareHome() {
  const hostname = typeof window !== "undefined" ? window.location.hostname : "";
  const platform = isPlatformHost(hostname);
  const queryClient = useQueryClient();
  const [storeSlug, setStoreSlug] = useState<string | null | undefined>(platform ? null : undefined);

  useEffect(() => {
    if (platform) return;
    let cancelled = false;
    (async () => {
      try {
        const store = await queryClient.fetchQuery(
          customDomainStoreQuery(hostname),
        );
        if (!cancelled) setStoreSlug(store?.slug ?? null);
      } catch {
        if (!cancelled) setStoreSlug(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hostname, platform, queryClient]);

  if (storeSlug === undefined) return null;
  if (storeSlug) return <Navigate to={`/store/${storeSlug}`} replace />;
  return <StaticLandingRedirect />;
}
