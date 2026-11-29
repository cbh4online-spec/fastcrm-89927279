import { useState, type ReactNode } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOutreachValidation, useSaveOutreachValidation } from "@/modules/outreach/hooks/useOutreach";
import { OUTREACH_CHANNEL_LABELS } from "@/modules/outreach/types";

interface Props {
  leadId: string;
  /** O «Contacto 1:1» completo, mostrado quando se abre ou quando não é uma lead que pediu contacto */
  children: ReactNode;
}

/**
 * Leads que pediram contacto (base legal preenchida automaticamente na entrada): o «Contacto 1:1»
 * fica numa linha, com Validar e Abrir. Na prospeção a frio aparece completo, como sempre.
 */
export function LeadOutreachCompact({ leadId, children }: Props) {
  const { data: validation, isLoading } = useOutreachValidation("lead", leadId);
  const save = useSaveOutreachValidation("lead", leadId);
  const [open, setOpen] = useState(false);

  const inbound =
    validation?.legal_basis === "consent" && (validation.consent_source ?? "").startsWith("Pediu contacto");

  if (isLoading || !inbound || open) return <>{children}</>;

  const channels = (validation!.allowed_channels ?? [])
    .map((c) => OUTREACH_CHANNEL_LABELS[c as keyof typeof OUTREACH_CHANNEL_LABELS] ?? c)
    .join(", ");

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/20 px-4 py-3">
      <div className="flex min-w-0 items-start gap-2">
        {validation!.is_validated ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        )}
        <div className="min-w-0 text-sm">
          <p className="font-medium">
            Contacto 1:1 · Consentimento{validation!.is_validated ? " · validado" : ""}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {validation!.consent_source}
            {channels ? ` · ${channels}` : ""}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {!validation!.is_validated && (
          <Button size="sm" variant="outline" disabled={save.isPending} onClick={() => save.mutate({ is_validated: true })}>
            Validar
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
          Abrir
        </Button>
      </div>
    </div>
  );
}
