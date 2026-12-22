import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { shortStoreRewrite } from "@/lib/store/storeShortPath";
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
