import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import {
  buildRenewalAlerts,
  type RenewalAlert,
} from "@/lib/renewals/renewalAlerts";

export type { RenewalAlert };

export function useRenewalAlerts() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useQuery({
    queryKey: ["renewal-alerts", currentWorkspace?.id],
    queryFn: async (): Promise<RenewalAlert[]> => {
      if (!workspaceClient || !currentWorkspace) return [];

      const [contracts, items] = await Promise.all([
        workspaceClient
          .from("renewal_contracts")
          .select("*, company:companies(id, name), contact:contacts(id, name)")
          .eq("workspace_id", currentWorkspace.id)
          .eq("status", "active" as any),
        workspaceClient
          .from("renewal_items")
          .select(
            "id, contract_id, name, status, next_renewal_date, item_type, meta_json",
          )
          .eq("workspace_id", currentWorkspace.id)
          .in("status", ["active", "pending_renewal", "overdue"] as any),
      ]);
      if (contracts.error) throw contracts.error;
      if (items.error) throw items.error;
      return buildRenewalAlerts(
        (contracts.data ?? []) as any,
        (items.data ?? []) as any,
      );
    },
    enabled: !!workspaceClient && !!currentWorkspace,
    refetchInterval: 5 * 60 * 1000, // 5 min
  });
}
