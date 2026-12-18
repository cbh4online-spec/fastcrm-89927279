import { BellOff, MessageCircleReply } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import {
  contactPauseLiftedNote, contactPauseState, contactPauseTitle, formatPauseDate,
  type LeadContactPauseFields,
} from "@/lib/leads/contactPauseDisplay";

interface Props {
  pause: LeadContactPauseFields | null | undefined;
  /** Mostrar a nota «Pausa levantada» (só na ficha). */
  showLifted?: boolean | undefined;
  className?: string | undefined;
}

export function ContactPauseBanner({ pause, showLifted = false, className }: Props) {
  const state = contactPauseState(pause);
  if (state === "lifted") {
    const note = showLifted ? contactPauseLiftedNote(pause) : null;
    if (!note) return null;
    return (
      <p role="status" className={cn("flex items-start gap-2 text-sm text-muted-foreground", className)}>
        <MessageCircleReply className="h-4 w-4 mt-0.5 shrink-0" aria-hidden />
        <span>{note}</span>
      </p>
    );
  }
  const title = contactPauseTitle(state);
  if (!title) return null;
  const date = formatPauseDate(pause?.contact_paused_at);
  return (
    <Alert role="status" className={cn("border-amber-500/60 bg-amber-50 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100 [&>svg]:text-amber-700", className)}>
      <BellOff className="h-4 w-4" aria-hidden />
      <AlertTitle className="font-semibold leading-snug break-words">{title}</AlertTitle>
      <AlertDescription className="text-sm break-words">
        {pause?.contact_paused_reason ? <>Motivo: {pause.contact_paused_reason}</> : "Motivo não indicado"}
        {date && <> · Desde {date}</>}
      </AlertDescription>
    </Alert>
  );
}
