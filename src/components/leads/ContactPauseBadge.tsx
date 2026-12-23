import { BellOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { contactPauseBadgeLabel, contactPauseState, type LeadContactPauseFields } from "@/lib/leads/contactPauseDisplay";

export function ContactPauseBadge({ pause, className }: { pause: LeadContactPauseFields | null | undefined; className?: string | undefined }) {
  const label = contactPauseBadgeLabel(contactPauseState(pause));
  if (!label) return null;
  return (
    <Badge variant="outline" title={pause?.contact_paused_reason ?? label}
      className={cn("gap-1 shrink-0 border-amber-500/60 text-amber-800 dark:text-amber-200 px-1.5 py-0 text-[11px] font-medium", className)}>
      <BellOff className="h-3 w-3" aria-hidden />
      {label}
    </Badge>
  );
}
