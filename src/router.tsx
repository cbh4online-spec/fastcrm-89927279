import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import {
  currentStorePathname,
  shortStoreRewrite,
} from "@/lib/store/storeShortPath";
import { prefetchStorefront } from "@/lib/store/storefrontReads";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000, // 30s default — prevents unnecessary refetches
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  });

  // Domínio próprio de uma loja com endereços curtos (/categoria/x em vez de /store/<loja>/categoria/x).
  const rewrite = shortStoreRewrite();

  // Nas lojas, os dados seguem ao mesmo tempo que o código da página.
  if (typeof window !== "undefined")
    void prefetchStorefront(queryClient, {
      hostname: window.location.hostname,
      // Com endereços curtos, o caminho visível não traz /store/<loja>.
      pathname: currentStorePathname(),
    });

  const router = createRouter({
    routeTree,
    ...(rewrite ? { rewrite } : {}),
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
