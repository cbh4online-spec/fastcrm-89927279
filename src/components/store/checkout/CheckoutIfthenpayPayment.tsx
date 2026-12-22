import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2, CheckCircle2, Clock, Copy, Loader2, Smartphone, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatMoney } from "@/lib/money";
import { useStorePurchaseTracking } from "@/hooks/store/useStorePurchaseTracking";

export interface IfthenpayPublicPayment {
  method: "multibanco" | "mbway" | string;
  status: string;
  amount: number;
  currency?: string | undefined;
  entity?: string | null | undefined;
  reference?: string | null | undefined;
  phone_hint?: string | undefined;
  expires_at?: string | null | undefined;
}

export interface IfthenpayCheckoutState {
  orderId: string;
  orderNumber: string;
  statusToken: string;
  payment: IfthenpayPublicPayment;
}

type Phase = "awaiting" | "paid" | "expired" | "failed";

/** Fase a mostrar ao cliente, decidida só pelo estado que o servidor devolve. */
export function ifthenpayPhase(orderStatus: string | undefined, paymentStatus: string | undefined): Phase {
  if (orderStatus === "paid" || paymentStatus === "paid") return "paid";
  if (orderStatus === "expired" || paymentStatus === "expired") return "expired";
  if (orderStatus === "failed" || orderStatus === "cancelled" || paymentStatus === "failed" || paymentStatus === "cancelled") {
    return "failed";
  }
  return "awaiting";
}

/** "123456789" → "123 456 789" (como aparece no multibanco). */
export function formatMbReference(ref: string | null | undefined): string {
  const d = String(ref ?? "").replace(/\s/g, "");
  return d.replace(/(\d{3})(?=\d)/g, "$1 ");
}

function formatExpiry(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("pt-PT", { timeZone: "Europe/Lisbon", dateStyle: "short", timeStyle: "short" });
}

interface Props {
  state: IfthenpayCheckoutState;
  /** Intervalo do pedido de estado (ms); 0 desliga (testes). */
  pollMs?: number | undefined;
}

export function CheckoutIfthenpayPayment({ state, pollMs }: Props) {
  const isMbway = state.payment.method === "mbway";
  const interval = pollMs ?? (isMbway ? 4_000 : 15_000);
  const [stopped, setStopped] = useState(false);

  const status = useQuery({
    queryKey: ["store-ifthenpay-status", state.orderId],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("store-ifthenpay-status", {
        body: { orderId: state.orderId, token: state.statusToken },
      });
      if (error) throw error;
      return data as { orderStatus?: string | undefined; payment?: IfthenpayPublicPayment | null | undefined };
    },
    enabled: interval > 0 && !stopped,
    refetchInterval: interval > 0 && !stopped ? interval : false,
    retry: 1,
  });

  const payment = status.data?.payment ?? state.payment;
  const phase = ifthenpayPhase(status.data?.orderStatus, payment.status);
  useStorePurchaseTracking(phase === "paid" ? state.orderId : undefined);
  useEffect(() => {
    if (phase !== "awaiting") setStopped(true);
  }, [phase]);

  const copy = (text: string, label: string) => {
    void navigator.clipboard?.writeText(text);
    toast.success(`${label} copiado`);
  };
  const amount = formatMoney(Number(payment.amount));
  const expiry = formatExpiry(payment.expires_at);

  if (phase === "paid") {
    return (
      <div className="space-y-3 text-center" role="status">
        <CheckCircle2 className="h-16 w-16 text-primary mx-auto" />
        <h2 className="text-2xl font-bold">Pagamento recebido</h2>
        <p className="text-muted-foreground">
          A encomenda {state.orderNumber} está paga. Vai receber a confirmação por email.
        </p>
      </div>
    );
  }

  if (phase === "expired" || phase === "failed") {
    return (
      <div className="space-y-3 text-center" role="status">
        <XCircle className="h-16 w-16 text-destructive mx-auto" />
        <h2 className="text-2xl font-bold">{phase === "expired" ? "Pagamento expirado" : "Pagamento não concluído"}</h2>
        <p className="text-muted-foreground">
          {phase === "expired"
            ? `O prazo para pagar a encomenda ${state.orderNumber} terminou. Pode fazer uma nova encomenda.`
            : `Não recebemos o pagamento da encomenda ${state.orderNumber}. Pode tentar de novo com outro método.`}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-center">
      <div className="space-y-2">
        <Clock className="h-14 w-14 text-primary mx-auto" />
        <h2 className="text-2xl font-bold">A aguardar pagamento</h2>
        <p className="text-muted-foreground">Encomenda {state.orderNumber}</p>
      </div>

      {isMbway ? (
        <div className="rounded-lg border p-4 space-y-2 text-left">
          <div className="flex items-center gap-2 font-semibold">
            <Smartphone className="h-5 w-5" /> MB WAY
          </div>
          <p className="text-sm">
            Enviámos um pedido de {amount} para o telemóvel {payment.phone_hint ?? "indicado"}. Abra a app MB WAY e aprove o
            pagamento nos próximos minutos.
          </p>
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" /> Esta página atualiza sozinha quando o pagamento for confirmado.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border p-4 space-y-3 text-left">
          <div className="flex items-center gap-2 font-semibold">
            <Building2 className="h-5 w-5" /> Pagamento por Multibanco
          </div>
          <dl className="grid grid-cols-[auto,1fr,auto] items-center gap-x-3 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Entidade</dt>
            <dd className="font-mono text-base" data-testid="mb-entity">{payment.entity}</dd>
            <Button type="button" variant="ghost" size="icon" aria-label="Copiar entidade" onClick={() => copy(String(payment.entity ?? ""), "Entidade")}>
              <Copy className="h-4 w-4" />
            </Button>
            <dt className="text-muted-foreground">Referência</dt>
            <dd className="font-mono text-base" data-testid="mb-reference">{formatMbReference(payment.reference)}</dd>
            <Button type="button" variant="ghost" size="icon" aria-label="Copiar referência" onClick={() => copy(String(payment.reference ?? ""), "Referência")}>
              <Copy className="h-4 w-4" />
            </Button>
            <dt className="text-muted-foreground">Valor</dt>
            <dd className="font-mono text-base">{amount}</dd>
            <span />
          </dl>
          {expiry && <p className="text-xs text-muted-foreground">Pague até {expiry}. Depois disso a referência deixa de ser válida.</p>}
          <p className="text-xs text-muted-foreground">
            Pode pagar num multibanco ou no homebanking (Pagamentos → Serviços). A encomenda é confirmada quando o pagamento chegar.
          </p>
        </div>
      )}
    </div>
  );
}
