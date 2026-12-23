import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { RenewalContract } from "@/types/renewal";

export type RenewalConfirmAction = "renew" | "paused" | "cancelled";

interface Props {
  action: RenewalConfirmAction | null;
  contract: Pick<
    RenewalContract,
    "renewal_interval" | "stripe_subscription_id" | "next_renewal_date"
  >;
  onClose: () => void;
  onConfirm: (action: RenewalConfirmAction, nextRenewalDate?: string) => void;
}

/** Confirmação das ações que criam uma fatura ou mudam o estado do contrato. */
export function RenewalConfirmDialogs({
  action,
  contract,
  onClose,
  onConfirm,
}: Props) {
  const [nextDate, setNextDate] = useState("");
  useEffect(() => {
    if (action) setNextDate("");
  }, [action]);

  const stripeNote = contract.stripe_subscription_id
    ? " A subscrição no Stripe não é alterada: o cliente continua a ser cobrado até a cancelar ou pausar também no Stripe, e a próxima sincronização volta a pôr o contrato ativo."
    : "";
  const text = {
    renew: {
      title: "Confirmar a renovação?",
      body: "É criada uma fatura por pagar com os itens deste período, com o IVA de 23 % já incluído nos preços, e a data de renovação avança.",
      button: "Confirmar renovação",
    },
    paused: {
      title: "Pausar este contrato?",
      body: `Deixa de contar para os indicadores e de gerar alertas. Pode retomá-lo mais tarde.${stripeNote}`,
      button: "Pausar contrato",
    },
    cancelled: {
      title: "Cancelar este contrato?",
      body: `Deixa de contar para os indicadores e de gerar alertas.${stripeNote}`,
      button: "Cancelar contrato",
    },
  }[action ?? "renew"];
  const needsDate =
    action === "renew" && contract.renewal_interval === "custom";

  return (
    <AlertDialog open={!!action} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{text.title}</AlertDialogTitle>
          <AlertDialogDescription>{text.body}</AlertDialogDescription>
        </AlertDialogHeader>
        {needsDate && (
          <div className="space-y-1.5">
            <Label htmlFor="next-renewal-date">Data da próxima renovação</Label>
            <Input
              id="next-renewal-date"
              type="date"
              value={nextDate}
              onChange={(e) => setNextDate(e.target.value)}
            />
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Voltar</AlertDialogCancel>
          <AlertDialogAction
            disabled={needsDate && !nextDate}
            onClick={() => action && onConfirm(action, nextDate || undefined)}
          >
            {text.button}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
