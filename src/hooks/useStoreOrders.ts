import { sanitizeIlikeTerm } from "@/lib/contacts/searchFilter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";
import { emitKernelEvent } from "@/lib/kernelEmitter";
import { notifyCustomerOfOrderStatus } from "@/lib/store/orderStatusEmail";

/** Estados que avisam o cliente por email quando a loja os muda. */
const CUSTOMER_EMAIL_STATUSES = new Set(["shipped", "delivered"]);

export interface StoreOrder {
  id: string;
  workspace_id: string;
  order_number: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  contact_id: string | null;
  company_id: string | null;
  opportunity_id: string | null;
  campaign_id: string | null;
  status: string;
  items: Array<{
    product_id: string;
    name: string;
    quantity: number;
    unit_price: number;
    sku?: string | undefined;
  }>;
  subtotal: number | null;
  tax_total: number | null;
  total: number;
  currency: string;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  billing_address: Record<string, string> | null;
  shipping_address: Record<string, string> | null;
  notes: string | null;
  paid_at: string | null;
  shipped_at: string | null;
  completed_at: string | null;
  refunded_at: string | null;
  created_at: string;
  updated_at: string;
}

export function useStoreOrders(filters?: { status?: string | undefined; search?: string | undefined }) {
  const { currentWorkspace } = useWorkspace();

  return useQuery({
    queryKey: ["store-orders", currentWorkspace?.id, filters],
    queryFn: async () => {
      if (!currentWorkspace?.id) return [];

      let query = supabase
        .from("store_orders")
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .order("created_at", { ascending: false });

      if (filters?.status && filters.status !== "all") {
        query = query.eq("status", filters.status);
      }

      if (filters?.search) {
        query = query.or(
          `customer_name.ilike.%${sanitizeIlikeTerm(filters.search)}%,customer_email.ilike.%${sanitizeIlikeTerm(filters.search)}%,order_number.ilike.%${sanitizeIlikeTerm(filters.search)}%`
        );
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as unknown as StoreOrder[];
    },
    enabled: !!currentWorkspace?.id,
  });
}

export function useUpdateStoreOrderStatus() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();

  return useMutation({
    mutationFn: async ({ id, status, notes, oldStatus }: { id: string; status: string; notes?: string | undefined; oldStatus?: string | undefined }) => {
      const updates: Record<string, unknown> = { status, updated_at: new Date().toISOString() };
      if (notes !== undefined) updates["notes"] = notes;
      if (status === "paid") updates["paid_at"] = new Date().toISOString();

      const { error } = await supabase
        .from("store_orders")
        .update(updates as never)
        .eq("id", id);

      if (error) throw error;

      // Emit ORDER.FULFILLED for terminal states
      if ((status === "delivered" || status === "completed") && currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: "ORDER.FULFILLED",
          entity_kind: "store_order",
          entity_id: id,
          source_module: "sales-orders",
          payload: { order_id: id, status, old_status: oldStatus },
        });
      }

      return CUSTOMER_EMAIL_STATUSES.has(status)
        ? notifyCustomerOfOrderStatus(id, status)
        : null;
    },
    onSuccess: (emailOutcome, vars) => {
      queryClient.invalidateQueries({ queryKey: ["store-orders"] });
      queryClient.invalidateQueries({
        queryKey: ["store-order-detail", vars.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["store-order-events", vars.id],
      });
      console.log(`[ORDERS] Store order status updated: ${vars.id} → ${vars.status}`);
      if (emailOutcome === "failed") {
        toast.warning(
          "Estado atualizado, mas o email ao cliente não foi enviado. Avise o cliente.",
        );
      } else if (emailOutcome === "sent") {
        toast.success("Estado atualizado e cliente avisado por email");
      } else {
        toast.success("Estado da encomenda atualizado");
      }
    },
    onError: (error) => {
      console.warn("[ORDERS] STORE_ORDER_STATUS_FAILED", error.message);
      toast.error("Erro ao atualizar encomenda: " + error.message);
    },
  });
}
