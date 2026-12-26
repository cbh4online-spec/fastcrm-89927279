import type { ReactNode } from "react";
import { useParams, useNavigate } from "@/lib/router-compat";
import { formatStoreOptions, type SelectedStoreOption } from "@/lib/store/productOptions";
import { orderLineLeadTimeText } from "@/lib/store/storeAvailability";
import { Helmet } from "react-helmet-async";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useStoreOrderDetail } from "@/hooks/useStoreOrderDetail";
import { useUpdateStoreOrderStatus } from "@/hooks/useStoreOrders";
import { StoreOrderTimeline } from "@/components/store-orders/StoreOrderTimeline";
import { StoreOrderAssociations } from "@/components/store-orders/StoreOrderAssociations";
import { StoreOrderTracking } from "@/components/store-orders/StoreOrderTracking";
import { ReturnRequestManager } from "@/components/store-orders/ReturnRequestManager";
import { StoreOrderCopilot } from "@/components/store-orders/StoreOrderCopilot";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Package, CheckCircle2, Truck, XCircle, Clock, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { ORDER_STATUS_CONFIG } from "@/types/store-order";

export default function StoreOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: order, isLoading, isError, refetch } = useStoreOrderDetail(id);
  const updateStatus = useUpdateStoreOrderStatus();

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      </DashboardLayout>
    );
  }

  if (!order) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button variant="ghost" onClick={() => navigate("/dashboard/store-orders")} className="gap-2 mb-4">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Button>
          {isError ? (
            <div className="space-y-3">
              <p className="text-muted-foreground">
                Não foi possível abrir a encomenda.
              </p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Tentar novamente
              </Button>
            </div>
          ) : (
            <p className="text-muted-foreground">Encomenda não encontrada.</p>
          )}
        </div>
      </DashboardLayout>
    );
  }

  const status = order["status"] as string;
  const statusConf = ORDER_STATUS_CONFIG[status] || { label: status, color: "bg-muted" };
  const items = Array.isArray(order["items"]) ? (order["items"] as Array<{ name: string; quantity: number; unit_price: number; sku?: string | undefined; options?: SelectedStoreOption[] | undefined; fulfilment?: string | undefined; lead_time?: string | undefined; lead_time_missing?: boolean | undefined; base_unit_price?: number | undefined; options_price_delta?: number | undefined }>) : [];
  // Montagem escolhida no checkout: linhas à parte em pricing_breakdown (calculadas no servidor)
  const breakdown = (order["pricing_breakdown"] ?? null) as { assembly_lines?: Array<{ product_id: string; name: string; quantity: number; unit_price: number; total: number }> | undefined } | null;
  const assemblyLines = Array.isArray(breakdown?.assembly_lines) ? breakdown!.assembly_lines : [];
  const handleStatus = (s: string) => updateStatus.mutate({ id: id!, status: s, oldStatus: status });

  return (
    <>
      <Helmet><title>Encomenda {(order["order_number"] as string) || (order["id"] as string).slice(0, 8)} | FastCRM</title></Helmet>
      <DashboardLayout>
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard/store-orders")}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-xl font-bold font-mono">
                  Encomenda {(order["order_number"] as string) || (order["id"] as string).slice(0, 8)}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(order["created_at"] as string), "dd MMM yyyy, HH:mm", { locale: pt })}
                </p>
              </div>
              <Badge variant="outline" className={statusConf.color}>{statusConf.label}</Badge>
            </div>
            <div className="flex gap-2 flex-wrap">
              {status === "pending" && <Button size="sm" onClick={() => handleStatus("paid")}><CheckCircle2 className="h-4 w-4 mr-1" />Pago</Button>}
              {status === "paid" && <Button size="sm" onClick={() => handleStatus("processing")}><Package className="h-4 w-4 mr-1" />Preparar</Button>}
              {status === "processing" && <Button size="sm" onClick={() => handleStatus("shipped")}><Truck className="h-4 w-4 mr-1" />Enviar</Button>}
              {status === "shipped" && <Button size="sm" onClick={() => handleStatus("delivered")}><CheckCircle2 className="h-4 w-4 mr-1" />Entregue</Button>}
              {!["cancelled", "refunded", "delivered"].includes(status) && (
                <Button size="sm" variant="destructive" onClick={() => handleStatus("cancelled")}><XCircle className="h-4 w-4 mr-1" />Cancelar</Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Customer */}
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-base">Cliente</CardTitle></CardHeader>
                <CardContent className="text-sm space-y-1">
                  <p className="font-medium">{order["customer_name"] as string}</p>
                  <p className="text-muted-foreground">{order["customer_email"] as string}</p>
                  {order["customer_phone"] ? <p className="text-muted-foreground">{order["customer_phone"] as string}</p> : null}
                </CardContent>
              </Card>

              {/* Items */}
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-base">Itens ({items.length})</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {items.map((item, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span>
                          {item.name} × {item.quantity}
                          {item.sku && <span className="text-muted-foreground ml-1">({item.sku})</span>}
                          {Array.isArray(item.options) && item.options.length > 0 && (
                            <span className="block text-xs text-muted-foreground">{formatStoreOptions(item.options)}</span>
                          )}
                          {typeof item.base_unit_price === "number" && typeof item.options_price_delta === "number" && (
                            <span className="block text-xs text-muted-foreground" data-testid="order-line-price-breakdown">
                              Preço base €{item.base_unit_price.toFixed(2)} {item.options_price_delta >= 0 ? "+" : "−"} opções €
                              {Math.abs(item.options_price_delta).toFixed(2)} (por unidade)
                            </span>
                          )}
                          {orderLineLeadTimeText(item) && (
                            <Badge variant="outline" className="mt-1 block w-fit text-[11px] border-primary/30 text-primary">
                              {orderLineLeadTimeText(item)}
                            </Badge>
                          )}
                          {item.lead_time_missing && (
                            <span className="mt-1 block text-[11px] font-medium text-warning" role="status">
                              Vendido sem prazo configurado: indique o prazo ao cliente.
                            </span>
                          )}
                        </span>
                        <span className="font-medium">€{(item.unit_price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <Separator className="my-3" />
                  <div className="space-y-1 text-sm">
                    {order["subtotal"] != null && (
                      <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>€{(order["subtotal"] as number).toFixed(2)}</span></div>
                    )}
                    {(order["shipping_cost"] as number) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Envio{order["shipping_method_name"] ? ` (${order["shipping_method_name"]})` : ""}</span>
                        <span>€{(order["shipping_cost"] as number).toFixed(2)}</span>
                      </div>
                    )}
                    {assemblyLines.map((a) => (
                      <div key={a.product_id} className="flex justify-between" data-testid="order-assembly-line">
                        <span className="text-muted-foreground">
                          Montagem — {a.name}{a.quantity > 1 ? ` (${a.quantity} × €${Number(a.unit_price).toFixed(2)})` : ""}
                        </span>
                        <span>€{Number(a.total).toFixed(2)}</span>
                      </div>
                    ))}
                    {order["tax_total"] != null && (
                      <div className="flex justify-between"><span className="text-muted-foreground">IVA</span><span>€{(order["tax_total"] as number).toFixed(2)}</span></div>
                    )}
                    <div className="flex justify-between font-semibold text-base pt-1">
                      <span>Total</span>
                      <span>€{(order["total"] as number)?.toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Addresses */}
              {!!(order["billing_address"] || order["shipping_address"]) && (
                <Card>
                  <CardHeader className="pb-3"><CardTitle className="text-base">Moradas</CardTitle></CardHeader>
                  <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    {(order["billing_address"] && (
                      <div>
                        <p className="font-medium mb-1">Faturação</p>
                        <p className="text-muted-foreground">{Object.values(order["billing_address"] as Record<string, string>).filter(Boolean).join(", ")}</p>
                      </div>
                    )) as ReactNode}
                    {(order["shipping_address"] && (
                      <div>
                        <p className="font-medium mb-1">Envio</p>
                        <p className="text-muted-foreground">{Object.values(order["shipping_address"] as Record<string, string>).filter(Boolean).join(", ")}</p>
                      </div>
                    )) as ReactNode}
                  </CardContent>
                </Card>
              )}

              {/* Dates */}
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><Clock className="h-4 w-4" />Datas</CardTitle></CardHeader>
                <CardContent className="text-sm space-y-1 text-muted-foreground">
                  <p>Criada: {format(new Date(order["created_at"] as string), "dd/MM/yyyy HH:mm", { locale: pt })}</p>
                  {(order["paid_at"] && <p>Paga: {format(new Date(order["paid_at"] as string), "dd/MM/yyyy HH:mm", { locale: pt })}</p>) as ReactNode}
                  {(order["shipped_at"] && <p>Enviada: {format(new Date(order["shipped_at"] as string), "dd/MM/yyyy HH:mm", { locale: pt })}</p>) as ReactNode}
                  {(order["completed_at"] && <p>Concluída: {format(new Date(order["completed_at"] as string), "dd/MM/yyyy HH:mm", { locale: pt })}</p>) as ReactNode}
                  {(order["refunded_at"] && <p>Reembolsada: {format(new Date(order["refunded_at"] as string), "dd/MM/yyyy HH:mm", { locale: pt })}</p>) as ReactNode}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              <StoreOrderTracking
                orderId={id!}
                trackingNumber={order["tracking_number"] as string | null}
                trackingCarrier={order["tracking_carrier"] as string | null}
                trackingUrl={order["tracking_url"] as string | null}
                trackingAddedAt={order["tracking_added_at"] as string | null}
              />
              <ReturnRequestManager
                orderId={id!}
                orderItems={items}
                orderTotal={order["total"] as number}
                orderStatus={status}
              />
              <StoreOrderCopilot order={order} />
              <StoreOrderTimeline orderId={id!} />
              <StoreOrderAssociations order={order} />
            </div>
          </div>
        </div>
      </DashboardLayout>
    </>
  );
}
