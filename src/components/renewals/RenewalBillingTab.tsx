import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@/lib/router-compat";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import {
  describeContractSync,
  invalidateRenewals,
  syncStripeRenewals,
} from "@/lib/renewals/stripeSync";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreditCard, Copy, ExternalLink, CheckCircle, XCircle, AlertTriangle, Clock, FileText, Ban, RefreshCw, Banknote } from "lucide-react";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { RegisterManualPaymentDialog } from "@/components/renewals/RegisterManualPaymentDialog";
import { manualPaymentMethodLabel } from "@/lib/renewals/manualPaymentRegistration";
import {
  RENEWAL_INTERVAL_LABELS,
  type RenewalIntervalType,
  type RenewalStripeState,
} from "@/types/renewal";
import { format } from "date-fns";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const STRIPE_STATUS: Record<
  string,
  {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
  }
> = {
  active: { label: "Ativa", variant: "default" },
  trialing: { label: "Em período de teste", variant: "secondary" },
  past_due: { label: "Pagamento em atraso", variant: "destructive" },
  unpaid: { label: "Por pagar", variant: "destructive" },
  paused: { label: "Pausada", variant: "secondary" },
  canceled: { label: "Cancelada", variant: "destructive" },
  incomplete: { label: "Primeiro pagamento por concluir", variant: "outline" },
  incomplete_expired: {
    label: "Expirada sem pagamento",
    variant: "destructive",
  },
};

interface RenewalBillingTabProps {
  contractId: string;
  workspaceId: string;
  onGeneratePaymentLink: () => void;
  stripeSubscriptionId?: string | null | undefined;
  stripeState?: RenewalStripeState | null | undefined;
  dunningAttempts?: number | undefined;
  contractStatus?: string | undefined;
  /** Dados da renovação para o registo de pagamentos manuais. */
  currency?: string | undefined;
  periodAmount?: number | undefined;
  renewalInterval?: RenewalIntervalType | undefined;
  startDate?: string | null | undefined;
  nextRenewalDate?: string | null | undefined;
}

export function RenewalBillingTab({
  contractId,
  workspaceId,
  onGeneratePaymentLink,
  stripeSubscriptionId,
  stripeState = null,
  dunningAttempts = 0,
  contractStatus,
  currency = "EUR", periodAmount = 0, renewalInterval = "monthly", startDate = null, nextRenewalDate = null,
}: RenewalBillingTabProps) {
  const { currentWorkspace, isSuperAdmin } = useWorkspace();
  // Só gestores registam pagamentos manuais (o servidor volta a verificar).
  const canRegisterManual = isSuperAdmin || ["owner", "admin", "agency"].includes(String(currentWorkspace?.role ?? ""));
  const openInvoice = stripeState?.open_invoice;
  const stripeStatus = stripeState
    ? (STRIPE_STATUS[stripeState.status] ?? {
        label: stripeState.status,
        variant: "outline" as const,
      })
    : null;
  const [manualOpen, setManualOpen] = useState(false);
  const { workspaceClient } = useWorkspaceInstance();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);
  const [subInput, setSubInput] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const m = describeContractSync(
        await syncStripeRenewals(workspaceId, {
          contractId,
          ...(!stripeSubscriptionId && subInput
            ? { stripeSubscriptionId: subInput }
            : {}),
        }),
      );
      toast[m.tone](m.title, { description: m.description });
      if (m.tone !== "error") setSubInput("");
      invalidateRenewals(queryClient);
    } catch (e: any) {
      toast.error(e.message || "Erro ao sincronizar com Stripe");
    } finally {
      setSyncing(false);
    }
  };

  const { data: paymentLinks = [], isLoading } = useQuery({
    queryKey: ["renewal-payment-links", contractId],
    queryFn: async () => {
      if (!workspaceClient) return [];
      const { data, error } = await workspaceClient
        .from("renewal_payment_links")
        .select("*")
        .eq("contract_id", contractId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!workspaceClient && !!contractId,
  });

  const { data: paymentEvents = [] } = useQuery({
    queryKey: ["renewal-payment-events", contractId],
    queryFn: async () => {
      if (!workspaceClient) return [];
      const { data, error } = await workspaceClient
        .from("renewal_payment_events")
        .select("*")
        .eq("contract_id", contractId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!workspaceClient && !!contractId,
  });

  const linkedInvoice = (evt: any): any =>
    evt.metadata?.manual
      ? (evt.metadata?.invoice_id ? (invoices as any[]).find((i) => i.id === evt.metadata.invoice_id) : null)
      : evt.stripe_invoice_id ? (invoices as any[]).find((i) => i.external_id === evt.stripe_invoice_id) : null;

  const { data: invoices = [] } = useQuery({
    queryKey: ["renewal-invoices", contractId],
    queryFn: async () => {
      if (!workspaceClient) return [];
      const { data, error } = await workspaceClient
        .from("invoices")
        .select("id, invoice_number, total, currency, status, issue_date, paid_at, pdf_url, external_url, external_id")
        .eq("renewal_contract_id", contractId)
        .neq("status", "cancelled")
        .order("issue_date", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!workspaceClient && !!contractId,
  });  const missingCount = (paymentEvents as any[]).filter((e) => e.event_type === "payment_succeeded" && !e.metadata?.manual && !linkedInvoice(e)).length;


  const formatCurrency = (val: number, currency = "EUR") =>
    new Intl.NumberFormat("pt-PT", { style: "currency", currency }).format(val);

  const statusBadge = (status: string) => {
    const map: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
      pending: { label: "Pendente", variant: "outline" },
      paid: { label: "Pago", variant: "default" },
      expired: { label: "Expirado", variant: "secondary" },
      cancelled: { label: "Cancelado", variant: "destructive" },
    };
    const cfg = map[status] || { label: status, variant: "outline" as const };
    return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
  };

  const eventIcon = (eventType: string) => {
    switch (eventType) {
      case "payment_succeeded": return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "payment_failed": return <XCircle className="h-4 w-4 text-destructive" />;
      case "subscription_created": return <CreditCard className="h-4 w-4 text-primary" />;
      case "subscription_cancelled": return <Ban className="h-4 w-4 text-destructive" />;
      default: return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const eventLabel = (eventType: string) => {
    const labels: Record<string, string> = {
      payment_succeeded: "Pagamento recebido",
      payment_failed: "Pagamento falhado",
      subscription_created: "Subscrição criada",
      subscription_cancelled: "Subscrição cancelada",
    };
    return labels[eventType] || eventType;
  };

  return (
    <div className="space-y-6">
      {/* Pagamento em falta. O FastCRM nunca cancela a subscrição sozinho: quem decide é o gestor. */}
      {(openInvoice || dunningAttempts > 0) && contractStatus !== "cancelled" && (
          <Card className="border-destructive bg-destructive/5">
            <CardContent className="flex flex-wrap items-center gap-3 py-4">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-destructive">
                  {openInvoice
                    ? `Fatura por pagar: ${formatCurrency(openInvoice.amount, openInvoice.currency)}`
                    : "Pagamento falhado"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {dunningAttempts > 0
                    ? `${dunningAttempts} ${dunningAttempts === 1 ? "tentativa falhada" : "tentativas falhadas"}. `
                    : ""}
                  A subscrição mantém-se até ser cancelada por si ou pelas
                  regras da sua conta Stripe.
                </p>
            </div>
              {openInvoice?.url && (
                <Button asChild size="sm" variant="outline">
                  <a
                    href={openInvoice.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Ver fatura <ExternalLink className="ml-1 h-3.5 w-3.5" />
                  </a>
                </Button>
              )}
          </CardContent>
        </Card>
      )}

      {/* Estado da subscrição no Stripe */}
      {stripeSubscriptionId && (
        <Card>
          <CardContent className="space-y-2 py-4">
            <div className="flex items-center gap-3">
              <CreditCard className="h-5 w-5 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="text-sm font-medium">Subscrição Stripe</p>
                <p className="truncate font-mono text-xs text-muted-foreground">{stripeSubscriptionId}</p>
              </div>
              <Badge
                className="ml-auto shrink-0"
                variant={stripeStatus?.variant ?? "outline"}
              >
                {stripeStatus?.label ?? "Por sincronizar"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {stripeState
                ? `Última sincronização: ${format(new Date(stripeState.last_sync_at), "dd/MM/yyyy HH:mm")}`
                : "Ainda sem dados do Stripe. Sincronize para confirmar o estado."}
              {stripeState?.cancel_at
                ? ` · Termina a ${format(new Date(stripeState.cancel_at), "dd/MM/yyyy")}`
                : ""}
            </p>
            {stripeState?.price_mismatch && (
              <p className="text-xs text-destructive">
                O preço não é igual:{" "}
                {formatCurrency(stripeState.price_mismatch.stripe, currency)} no
                Stripe e{" "}
                {formatCurrency(stripeState.price_mismatch.crm, currency)} nos
                itens. Corrija os itens ou a subscrição.
              </p>
            )}
            {stripeState?.interval_mismatch && (
              <p className="text-xs text-destructive">
                A periodicidade não é igual:{" "}
                {RENEWAL_INTERVAL_LABELS[stripeState.interval_mismatch.stripe]}{" "}
                no Stripe e{" "}
                {RENEWAL_INTERVAL_LABELS[stripeState.interval_mismatch.crm]} no
                contrato.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Sincronização Stripe */}
      <Card>
        <CardContent className="py-4 flex flex-col sm:flex-row gap-2 sm:items-center">
          {!stripeSubscriptionId && (
            <Input
              placeholder="ID da subscrição Stripe (sub_...)"
              value={subInput}
              onChange={(e) => setSubInput(e.target.value.trim())}
              className="sm:max-w-xs"
              maxLength={100}
              aria-label="ID da subscrição Stripe"
            />
          )}
          <Button size="sm" variant="outline" onClick={handleSync} disabled={syncing || (!stripeSubscriptionId && !/^sub_[A-Za-z0-9]+$/.test(subInput))}>
            <RefreshCw className={`mr-1 h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "A sincronizar..." : stripeSubscriptionId ? "Sincronizar com Stripe" : "Ligar e sincronizar"}
          </Button>
          <p className="text-xs text-muted-foreground">Atualiza estado, próxima data de renovação e pagamentos a partir do Stripe.</p>
        </CardContent>
      </Card>

      {/* Pagamentos manuais */}
      {canRegisterManual && (
        <Card>
          <CardContent className="py-4 flex flex-col sm:flex-row gap-2 sm:items-center">
            <Button size="sm" variant="outline" onClick={() => setManualOpen(true)}>
              <Banknote className="mr-1 h-3.5 w-3.5" /> Registar pagamento manual
            </Button>
            <p className="text-xs text-muted-foreground">
              Para clientes que pagam diretamente (transferência, MB WAY, Revolut ou numerário). Fica no histórico abaixo.
            </p>
          </CardContent>
        </Card>
      )}
      <RegisterManualPaymentDialog
        open={manualOpen}
        onOpenChange={setManualOpen}
        contractId={contractId}
        currency={currency}
        defaultAmount={periodAmount}
        renewalInterval={renewalInterval}
        startDate={startDate}
        nextRenewalDate={nextRenewalDate}
      />

      {/* Payment Links */}
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-semibold">Links de Pagamento</h3>
        <Button
          size="sm"
          onClick={onGeneratePaymentLink}
          disabled={contractStatus === "cancelled"}
        >
          <CreditCard className="mr-1 h-3.5 w-3.5" /> Gerar Link
        </Button>
      </div>

      {paymentLinks.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-center text-muted-foreground">
            {stripeSubscriptionId ? (
              <>
                <p className="text-sm">
                  Subscrição Stripe ligada: não é preciso link de pagamento.
                </p>
                <p className="text-xs mt-1">
                  Total recebido: {formatCurrency(paymentEvents.filter((e: any) => e.event_type === "payment_succeeded").reduce((s: number, e: any) => s + Number(e.amount || 0), 0), "EUR")}
                  {" · "}{paymentEvents.filter((e: any) => e.event_type === "payment_succeeded").length} pagamento(s)
                </p>
              </>
            ) : (
              <>
                <CreditCard className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>Nenhum link de pagamento gerado</p>
                <p className="text-xs mt-1">Clique em "Gerar Link" para criar uma subscrição recorrente Stripe</p>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paymentLinks.map((link: any) => (
                  <TableRow key={link.id}>
                    <TableCell className="text-sm">
                      {format(new Date(link.created_at), "dd/MM/yyyy HH:mm")}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(Number(link.amount), link.currency)}
                    </TableCell>
                    <TableCell>{statusBadge(link.status)}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            navigator.clipboard.writeText(link.stripe_url);
                            toast.success("Link copiado!");
                          }}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => window.open(link.stripe_url, "_blank")}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Payment Events / Movements */}
      {paymentEvents.length > 0 && (
        <>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Movimentos</h3>
            {missingCount > 0 && (
              <Button size="sm" variant="outline" onClick={() => setConfirmOpen(true)} disabled={syncing}>
                <FileText className="mr-1 h-3.5 w-3.5" /> Criar {missingCount} fatura(s) em falta
              </Button>
            )}
          </div>
          <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmar faturas em falta</AlertDialogTitle>
                <AlertDialogDescription>
                  Vão ser ligadas ou criadas {missingCount} fatura(s) com a data e o valor reais do Stripe. As que já existem não são duplicadas.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => { setConfirmOpen(false); handleSync(); }}>Confirmar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Evento</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Fatura</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paymentEvents.map((evt: any) => (
                    <TableRow key={evt.id} className={evt.event_type === "payment_failed" ? "bg-destructive/5" : ""}>
                      <TableCell className="text-sm">
                        {format(new Date(evt.metadata?.paid_at || evt.created_at), evt.metadata?.manual ? "dd/MM/yyyy" : "dd/MM/yyyy HH:mm")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {eventIcon(evt.event_type)}
                          <span className="text-sm">{eventLabel(evt.event_type)}</span>
                          {evt.metadata?.manual && (
                            <Badge variant="outline" className="text-[10px] ml-1" title={evt.metadata?.notes || undefined}>
                              Manual · {evt.metadata?.method_label || manualPaymentMethodLabel(evt.metadata?.method)}
                            </Badge>
                          )}
                          {evt.event_type === "payment_failed" &&
                            (evt.metadata?.attempt_count ||
                              evt.metadata?.dunning_step) && (
                            <Badge variant="destructive" className="text-[10px] ml-1">
                                Tentativa{" "}
                                {evt.metadata.attempt_count ||
                                  evt.metadata.dunning_step}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {evt.amount > 0 ? formatCurrency(Number(evt.amount), evt.currency) : "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {evt.metadata?.hosted_invoice_url ? (
                          <a href={evt.metadata.hosted_invoice_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                            {evt.metadata?.invoice_number || "Recibo"} <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="font-mono">{evt.metadata?.invoice_number || evt.stripe_invoice_id || evt.metadata?.reference || "—"}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {evt.event_type !== "payment_succeeded" ? null : linkedInvoice(evt) ? (
                          <button type="button" onClick={() => navigate(`/dashboard/invoices/${linkedInvoice(evt).id}`)} className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary hover:underline">
                            <CheckCircle className="h-3 w-3" /> {linkedInvoice(evt).invoice_number}
                          </button>
                        ) : evt.metadata?.manual ? (
                          <span className="text-xs text-muted-foreground">Sem fatura no FastCRM</span>
                        ) : (
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setConfirmOpen(true)} disabled={syncing}>
                            Confirmar fatura
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {/* Invoices linked to this contract */}
      {invoices.length > 0 && (
        <>
          <h3 className="text-sm font-semibold">Faturas</h3>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nº Fatura</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv: any) => (
                    <TableRow key={inv.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/dashboard/invoices/${inv.id}`)}>
                      <TableCell className="text-sm font-medium">{inv.invoice_number}</TableCell>
                      <TableCell className="text-sm">
                        {format(new Date(inv.issue_date), "dd/MM/yyyy")}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(Number(inv.total), inv.currency)}
                      </TableCell>
                      <TableCell>{statusBadge(inv.status)}</TableCell>
                      <TableCell>
                        {inv.pdf_url || inv.external_url ? (
                          <a href={inv.pdf_url || inv.external_url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} aria-label="Abrir documento Stripe">
                            <FileText className="h-4 w-4 text-primary" />
                          </a>
                        ) : (
                          <FileText className="h-4 w-4 text-muted-foreground" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
