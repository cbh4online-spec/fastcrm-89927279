import { supabase } from "@/integrations/supabase/client";

export type OrderEmailOutcome = "sent" | "already_sent" | "no_email" | "failed";

/** Pede o email ao cliente sobre o estado atual da encomenda. Nunca lança: a encomenda já está gravada. */
export async function notifyCustomerOfOrderStatus(
  orderId: string,
  status: string,
): Promise<OrderEmailOutcome> {
  try {
    const { data, error } = await supabase.functions.invoke(
      "send-order-status-notification",
      {
        body: { orderId, newStatus: status },
      },
    );
    if (error) return "failed";
    if (data?.sent === true) return "sent";
    return data?.reason === "already_sent" || data?.reason === "no_email"
      ? data.reason
      : "failed";
  } catch {
    return "failed";
  }
}
