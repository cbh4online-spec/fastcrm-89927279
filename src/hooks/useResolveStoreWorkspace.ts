import { useQuery } from "@tanstack/react-query";
import { isWorkspaceId, resolveStoreQuery } from "@/lib/store/storefrontReads";

/**
 * Resolves a URL parameter (UUID or custom slug) to a workspace_id.
 *
 * Resolution order (see `resolveStoreQuery`):
 * 1. If the param looks like a UUID → use it directly
 * 2. Otherwise → look up store_settings.store_slug
 * 3. Fallback → look up workspaces.slug (newsletters table pattern)
 */
export function useResolveStoreWorkspace(param: string | undefined) {
  const isUUID = param ? isWorkspaceId(param) : false;

  const { data, isLoading, error } = useQuery({
    ...resolveStoreQuery(param),
    enabled: !!param,
  });

  return {
    workspaceId: isUUID && param ? param : data?.workspaceId || "",
    slug: param || "",
    isLoading: isUUID ? false : isLoading,
    notFound: !isUUID && !isLoading && !data,
    error,
  };
}
