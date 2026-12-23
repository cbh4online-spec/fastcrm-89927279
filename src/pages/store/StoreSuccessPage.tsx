import { useEffect } from "react";
import { useParams, Link, useSearchParams } from "@/lib/router-compat";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreCommunityInvite } from "@/components/store/StoreCommunity";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Package, Truck } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { useStorePurchaseTracking } from "@/hooks/store/useStorePurchaseTracking";
import { trackCommerceEvent } from "@/lib/ai-commerce/tracking";

export default function StoreSuccessPage() {
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();
  const [searchParams] = useSearchParams();
  const wsSlug = workspaceSlug || "";
  const { workspaceId } = useResolveStoreWorkspace(wsSlug);
  const orderId = searchParams.get("order_id") || undefined;
  useStorePurchaseTracking(orderId);

  useEffect(() => {
    trackEvent("purchase_success_page_view", { workspaceSlug: wsSlug, orderId });
  }, [wsSlug, orderId]);

  const { data: order } = useQuery({
    queryKey: ["success-order", orderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_orders")
        .select("id, order_number, status, total, currency, workspace_id")
        .eq("id", orderId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!orderId,
  });

  useEffect(() => {
    const ws = (order as any)?.workspace_id;
    if (!ws || !order) return;
    void trackCommerceEvent({
      workspaceId: ws,
      eventType: "purchase",
      orderId: order.id,
      value: Number((order as any).total || 0),
      currency: (order as any).currency || "EUR",
    });
  }, [order]);

  return (
    <>
      <Helmet>
        <title>Compra Confirmada | Loja</title>
      </Helmet>
      <div className="min-h-screen bg-background">
        <StoreHeader workspaceSlug={wsSlug} />
        <div className="container mx-auto px-4 py-20 text-center max-w-lg">
          <div className="mx-auto mb-6 h-20 w-20 rounded-full bg-green-100 dark:bg-green-950/40 flex items-center justify-center">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold mb-3">Compra Confirmada!</h1>
          <p className="text-muted-foreground mb-2">
            Obrigado pela sua compra. Receberá um email com os detalhes da encomenda.
          </p>

          {order && (
            <div className="my-6 rounded-lg border bg-card p-4 text-left space-y-2">
              <p className="text-sm text-muted-foreground">
                Encomenda nº <span className="font-semibold text-foreground">{order.order_number}</span>
              </p>
            </div>
          )}

          <p className="text-sm text-muted-foreground mb-8">
            Se tiver alguma dúvida, entre em contacto connosco.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {order && (
              <Link to={`/store/${wsSlug}/order/${order.id}`}>
                <Button className="gap-2 w-full sm:w-auto">
                  <Truck className="h-4 w-4" />
                  Acompanhar Encomenda
                </Button>
              </Link>
            )}
            <Link to={`/store/${wsSlug}`}>
              <Button variant="outline" className="gap-2 w-full sm:w-auto">
                <Package className="h-4 w-4" />
                Continuar a Comprar
              </Button>
            </Link>
          </div>
          <StoreCommunityInvite
            workspaceId={workspaceId}
            location="order_confirmation"
            className="mx-auto mt-12 max-w-2xl"
          />
        </div>
      </div>
    </>
  );
}
