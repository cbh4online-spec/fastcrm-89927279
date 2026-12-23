import { PauseCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { useWhatsAppSendStatus } from "@/hooks/useWhatsAppSendControl";
import { pauseSummary } from "@/lib/whatsapp/sendControl";

/** Faixa mostrada enquanto os envios do número estão em pausa (Caixa de entrada, Tarefas, «Enviar WhatsApp»). */
export function WhatsAppSendPauseBanner({ className }: { className?: string | undefined }) {
  const { data } = useWhatsAppSendStatus();
  const summary = data?.state === "ok" ? pauseSummary(data) : null;
  if (!summary) return null;
  return (
    <Alert role="status" className={cn("border-amber-500/60 bg-amber-50 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100 [&>svg]:text-amber-700", className)}>
      <PauseCircle className="h-4 w-4" aria-hidden />
      <AlertTitle className="font-semibold leading-snug break-words">{summary.title}</AlertTitle>
      <AlertDescription className="text-sm break-words">{summary.detail}</AlertDescription>
    </Alert>
  );
}
