import { Megaphone } from "lucide-react";
import { hasLeadOrigin, leadOriginRows, type LeadOriginFields } from "@/lib/leads/arrival";

/** «De onde veio»: formação, campanha, anúncio e formulário, logo no topo da ficha. */
export function LeadOriginStrip({ lead }: { lead: LeadOriginFields }) {
  if (!hasLeadOrigin(lead)) return null;
  const rows = leadOriginRows(lead);
  return (
    <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
      <p className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Megaphone className="h-3.5 w-3.5 text-primary" />
        De onde veio
      </p>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => (
          <div key={row.label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{row.label}</dt>
            <dd className={`truncate text-sm ${row.label === "Formação" ? "font-semibold" : "font-medium"}`} title={row.value}>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
