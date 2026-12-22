import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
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

  // Nas lojas, os dados seguem ao mesmo tempo que o código da página.
  if (typeof window !== "undefined")
    void prefetchStorefront(queryClient, window.location);

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
