import { Badge } from "@/components/ui/badge";
import { GraduationCap } from "lucide-react";
import type { LeadArrivalInfo } from "@/hooks/useLeadArrival";

/** Etiqueta «Nova» (ainda ninguém abriu a lead). */
export function LeadNewBadge({ info }: { info?: LeadArrivalInfo | null | undefined }) {
  if (!info?.awaiting_open) return null;
  return (
    <Badge className="h-4 shrink-0 bg-red-500 px-1.5 py-0 text-[9px] font-semibold uppercase text-white hover:bg-red-500">
      Nova
    </Badge>
  );
}

/** Formação (ou campanha/formulário) de onde veio a lead, por baixo do nome. */
export function LeadCourseLine({ info }: { info?: LeadArrivalInfo | null | undefined }) {
  const label = info?.origin_course || info?.origin_campaign || info?.origin_form;
  if (!label) return null;
  return (
    <div className="flex items-center gap-1 text-xs text-primary/90" title={info?.origin_ad ? `Anúncio: ${info.origin_ad}` : undefined}>
      <GraduationCap className="h-3 w-3 shrink-0" />
      <span className="truncate">{label}</span>
    </div>
  );
}
