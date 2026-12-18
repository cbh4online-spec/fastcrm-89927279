import { lazy, useEffect, useState } from "react";
import { Navigate } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { customDomainCandidates, isPlatformHost } from "@/lib/store/storeHost";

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
  const [storeSlug, setStoreSlug] = useState<string | null | undefined>(platform ? null : undefined);

  useEffect(() => {
    if (platform) return;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase
          .from("public_store_settings")
          .select("store_slug")
          .in("custom_domain", customDomainCandidates(hostname))
          .not("store_slug", "is", null)
          .limit(1)
          .maybeSingle();
        if (!cancelled) setStoreSlug((data as { store_slug?: string | null | undefined } | null)?.store_slug || null);
      } catch {
        if (!cancelled) setStoreSlug(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hostname, platform]);

  if (storeSlug === undefined) return null;
  if (storeSlug) return <Navigate to={`/store/${storeSlug}`} replace />;
  return <StaticLandingRedirect />;
}
