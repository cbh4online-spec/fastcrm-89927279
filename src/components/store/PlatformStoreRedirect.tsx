import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { customDomainUrl, storeParamToRedirect } from "@/lib/store/customDomainRedirect";

const MAX_WAIT_MS = 3000;

/** Separado para os testes poderem trocar a navegação do browser. */
export const browserNavigation = {
  hostname: () => window.location.hostname,
  embedded: () => window.self !== window.top,
  replace: (url: string) => window.location.replace(url),
};

/**
 * Uma loja com domínio próprio só se navega nesse domínio: quem a abre pelo domínio da
 * plataforma passa para a mesma página no domínio da loja. Se a procura falhar ou demorar,
 * a loja abre onde está (fail soft).
 */
export function PlatformStoreRedirect({ children }: { children: ReactNode }) {
  const { pathname, search, hash } = useLocation();
  // O router-compat devolve «??a=b» e a âncora sem «#»: normaliza-se antes de montar o endereço.
  const query = search.replace(/^\?+/, "");
  const anchor = hash.replace(/^#+/, "");
  const address = {
    hostname: browserNavigation.hostname(),
    pathname,
    search: query && `?${query}`,
    hash: anchor && `#${anchor}`,
  };
  const param = browserNavigation.embedded() ? null : storeParamToRedirect(address);

  const { workspaceId, isLoading: resolving } = useResolveStoreWorkspace(param ?? undefined);
  const { data: store, isLoading: loadingDomain } = useQuery({
    queryKey: ["store-custom-domain", workspaceId],
    enabled: !!param && !!workspaceId,
    staleTime: 5 * 60 * 1000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("public_store_settings")
        .select("store_slug, custom_domain")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (error) throw error;
      const row = data as { store_slug?: string | null | undefined; custom_domain?: string | null | undefined } | null;
      return { storeSlug: row?.store_slug ?? null, customDomain: row?.custom_domain ?? null };
    },
  });

  const target = param && store ? customDomainUrl(address, store) : null;
  useEffect(() => {
    if (target) browserNavigation.replace(target);
  }, [target]);

  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    setTimedOut(false);
    if (!param) return;
    const timer = setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, [param]);

  if (target) return null;
  if (param && !timedOut && (resolving || loadingDomain)) return null;
  return <>{children}</>;
}
