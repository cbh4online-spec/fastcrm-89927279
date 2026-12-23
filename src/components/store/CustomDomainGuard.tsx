import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "@/lib/router-compat";
import { PlatformStoreRedirect } from "@/components/store/PlatformStoreRedirect";
import { usePublicStorePolicies } from "@/hooks/useStorePolicies";
import { storeLegalLinks } from "@/lib/store/storePolicies";
import { customDomainStoreQuery } from "@/lib/store/storefrontReads";
import {
  isCustomDomainPathAllowed,
  isPlatformHost,
} from "@/lib/store/storeHost";

type CustomDomainStore = { slug: string; workspaceId: string } | null;

/**
 * No domínio próprio de uma loja (store_settings.custom_domain) só a loja desse
 * workspace fica acessível: qualquer outro caminho (dashboard, login do CRM,
 * lojas de outros workspaces, marketplace…) volta à página inicial da loja.
 * No domínio da plataforma, uma loja com domínio próprio passa para lá (PlatformStoreRedirect). Se a procura falhar, não bloqueia (fail soft).
 */
export function CustomDomainGuard({ children }: { children: ReactNode }) {
  const hostname =
    typeof window !== "undefined" ? window.location.hostname : "";
  const platform = isPlatformHost(hostname);
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  const [store, setStore] = useState<CustomDomainStore | undefined>(platform ? null : undefined);

  useEffect(() => {
    if (platform) return;
    let cancelled = false;
    (async () => {
      try {
        // A leitura já começou no arranque (prefetchStorefront): aqui espera-se por ela.
        const row = await queryClient.fetchQuery(
          customDomainStoreQuery(hostname),
        );
        if (!cancelled) setStore(row);
      } catch {
        if (!cancelled) setStore(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hostname, platform, queryClient]);

  if (platform)
    return <PlatformStoreRedirect>{children}</PlatformStoreRedirect>;
  if (store === undefined) return null;
  if (store && !isCustomDomainPathAllowed(pathname, store.slug, store.workspaceId)) {
    return <Navigate to={`/store/${store.slug}`} replace />;
  }
  if (store && LEGAL_PATHS.has(pathname.replace(/\/+$/, ""))) {
    return <StoreLegalRedirect store={store}>{children}</StoreLegalRedirect>;
  }
  return <>{children}</>;
}

const LEGAL_PATHS = new Set(["/privacy", "/cookies", "/gdpr"]);

/** No domínio da loja, /privacy, /cookies e /gdpr abrem as páginas da loja, quando ela as tem. */
function StoreLegalRedirect({
  store,
  children,
}: {
  store: NonNullable<CustomDomainStore>;
  children: ReactNode;
}) {
  const { pathname } = useLocation();
  const { data } = usePublicStorePolicies(store.workspaceId);
  if (!data) return null;
  const links = storeLegalLinks(store.slug, data.policies);
  const target = pathname.startsWith("/cookies")
    ? links.cookies
    : links.privacy;
  return target.startsWith("/store/") ? (
    <Navigate to={target} replace />
  ) : (
    <>{children}</>
  );
}
