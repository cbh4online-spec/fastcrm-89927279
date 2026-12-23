import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Banknote, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import { safeRandomId } from "@/lib/browser/safeBrowser";
import {
  MANUAL_PAYMENT_METHODS,
  suggestNextRenewalDate,
  validateManualPayment,
  type ManualPaymentMethod,
} from "@/lib/renewals/manualPaymentRegistration";
import type { RenewalIntervalType } from "@/types/renewal";

interface RegisterManualPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contractId: string;
  currency: string;
  /** Valor sugerido: o valor do período da renovação. */
  defaultAmount: number;
  renewalInterval: RenewalIntervalType;
  startDate: string | null;
  nextRenewalDate: string | null;
}

const formatDate = (ymd: string | null) => (ymd ? ymd.slice(0, 10).split("-").reverse().join("/") : "sem data");

export function RegisterManualPaymentDialog({
  open, onOpenChange, contractId, currency, defaultAmount, renewalInterval, startDate, nextRenewalDate,
}: RegisterManualPaymentDialogProps) {
  const queryClient = useQueryClient();
  // A mesma base de dados de onde a renovação é lida (organizações com instância própria).
  const { workspaceClient } = useWorkspaceInstance();
  const today = lisbonTodayYmd();
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(today);
  const [method, setMethod] = useState<ManualPaymentMethod>("bank_transfer");
  const [advance, setAdvance] = useState(true);
  const [nextDate, setNextDate] = useState("");
  const [nextDateEdited, setNextDateEdited] = useState(false);
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [createInvoice, setCreateInvoice] = useState(false);
  const [saving, setSaving] = useState(false);
  // O mesmo identificador em todas as tentativas deste registo: o servidor nunca grava duas vezes.
  const requestId = useRef<string>("");

  const suggested = useMemo(
    () => suggestNextRenewalDate({ interval: renewalInterval, startDate, currentRenewalDate: nextRenewalDate, paidOn }) ?? "",
    [renewalInterval, startDate, nextRenewalDate, paidOn],
  );

  useEffect(() => {
    if (!open) return;
    requestId.current = safeRandomId();
    setAmount(defaultAmount > 0 ? defaultAmount.toFixed(2) : "");
    setPaidOn(lisbonTodayYmd());
    setMethod("bank_transfer");
    setAdvance(true);
    setNextDateEdited(false);
    setReference("");
    setNotes("");
    setCreateInvoice(false);
    // Só ao abrir: os valores iniciais não devem repor o que o utilizador já escreveu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!nextDateEdited) setNextDate(suggested);
  }, [suggested, nextDateEdited]);

  const parsedAmount = Number(amount.replace(",", "."));
  const draft = { amount: parsedAmount, paidOn, method, advance, nextRenewalDate: nextDate, reference, notes };
  const problem = validateManualPayment(draft, today);
  const amountLabel = Number.isFinite(parsedAmount) && parsedAmount > 0
    ? new Intl.NumberFormat("pt-PT", { style: "currency", currency: currency || "EUR" }).format(parsedAmount)
    : null;

  const submit = async () => {
    if (problem || saving || !workspaceClient) return;
    setSaving(true);
    try {
      // A função ainda não está nos tipos gerados.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (workspaceClient.rpc as any)("renewal_register_manual_payment", {
        p_contract_id: contractId,
        p_amount: Math.round(parsedAmount * 100) / 100,
        p_paid_on: paidOn,
        p_method: method,
        p_request_id: requestId.current,
        p_next_renewal_date: advance ? nextDate : null,
        p_reference: reference.trim() || null,
        p_notes: notes.trim() || null,
        p_create_invoice: createInvoice,
      });
      if (error) throw new Error(error.message || "Não foi possível registar o pagamento.");
      const result = (data ?? {}) as { invoice_number?: string | null | undefined; duplicate?: boolean | undefined };
      ["renewal-contract", "renewal-contracts", "renewal-payment-events", "renewal-invoices", "renewal-events", "renewal-items"]
        .forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      toast.success(result.duplicate ? "Este pagamento já estava registado." : "Pagamento registado.", {
        description: [
          advance ? `Próxima renovação: ${formatDate(nextDate)}.` : null,
          result.invoice_number ? `Fatura ${result.invoice_number} criada.` : null,
        ].filter(Boolean).join(" ") || undefined,
      });
      onOpenChange(false);
    } catch (err) {
      toast.error((err as Error).message || "Não foi possível registar o pagamento.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!saving) onOpenChange(next); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5" /> Registar pagamento manual
          </DialogTitle>
          <DialogDescription>
            Para clientes que pagam diretamente, fora do Stripe. O pagamento fica no histórico da renovação, com o seu nome.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mp-amount">Valor recebido ({currency || "EUR"})</Label>
              <Input id="mp-amount" inputMode="decimal" maxLength={12} placeholder="0,00" value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ""))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mp-date">Data do pagamento</Label>
              <Input id="mp-date" type="date" max={today} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mp-method">Meio de pagamento</Label>
              <Select value={method} onValueChange={(value) => setMethod(value as ManualPaymentMethod)}>
                <SelectTrigger id="mp-method"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MANUAL_PAYMENT_METHODS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mp-reference">Referência (opcional)</Label>
              <Input id="mp-reference" maxLength={120} placeholder="N.º da transferência, talão..." value={reference}
                onChange={(e) => setReference(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mp-notes">{method === "other" ? "Nota (indique o meio de pagamento)" : "Nota (opcional)"}</Label>
            <Textarea id="mp-notes" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="space-y-2 rounded-lg border p-3">
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <Checkbox checked={advance} onCheckedChange={(value) => setAdvance(value === true)} className="mt-0.5" />
              <span>
                <span className="font-medium">Avançar a próxima renovação</span>
                <span className="block text-xs text-muted-foreground">Data atual: {formatDate(nextRenewalDate)}.</span>
              </span>
            </label>
            {advance && (
              <div className="space-y-1.5 pl-6">
                <Label htmlFor="mp-next">Nova data de renovação</Label>
                <Input id="mp-next" type="date" value={nextDate} className="sm:max-w-[12rem]"
                  onChange={(e) => { setNextDateEdited(true); setNextDate(e.target.value); }} />
                {nextDateEdited && suggested && nextDate !== suggested && (
                  <button type="button" className="text-xs text-primary hover:underline"
                    onClick={() => { setNextDateEdited(false); setNextDate(suggested); }}>
                    Repor a data sugerida ({formatDate(suggested)})
                  </button>
                )}
              </div>
            )}
          </div>

          <label className="flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm">
            <Checkbox checked={createInvoice} onCheckedChange={(value) => setCreateInvoice(value === true)} className="mt-0.5" />
            <span>
              <span className="font-medium">Criar fatura paga no FastCRM</span>
              <span className="block text-xs text-muted-foreground">
                Deixe desligado se a fatura já foi emitida noutro sistema, para não ficar em duplicado. A fatura é criada pelo valor recebido, sem discriminar IVA.
              </span>
            </span>
          </label>

          {problem && amount !== "" && <p className="text-sm text-destructive" role="alert">{problem}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button onClick={submit} disabled={!!problem || saving || !workspaceClient}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Banknote className="mr-2 h-4 w-4" />}
            {amountLabel ? `Registar ${amountLabel}` : "Registar pagamento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
