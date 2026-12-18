import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { MarketSourceCheck } from "@/hooks/useProductPricingIntelligence";

const STATUS: Record<MarketSourceCheck["status"], { label: string; variant: "secondary" | "outline" | "destructive" }> = {
  accepted: { label: "Aceite", variant: "secondary" },
  unverified: { label: "Não validado", variant: "outline" },
  rejected: { label: "Rejeitado", variant: "destructive" },
};

const ORDER: Record<MarketSourceCheck["status"], number> = { accepted: 0, unverified: 1, rejected: 2 };

/** Lista as páginas analisadas pelo servidor e o motivo de cada decisão, para revisão humana. */
export function MarketSourceChecks({ checks }: { checks?: MarketSourceCheck[] | undefined }) {
  if (!checks?.length) {
    return <p className="text-[11px] text-muted-foreground">Nenhuma página analisada.</p>;
  }
  const sorted = [...checks].sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  return (
    <ul className="space-y-1">
      {sorted.map((c, i) => (
        <li key={`${c.url}-${i}`} className="flex items-start gap-2 text-[11px] rounded-xs bg-muted/30 px-2 py-1">
          <Badge variant={STATUS[c.status].variant} className="text-[9px] px-1 shrink-0">
            {STATUS[c.status].label}
          </Badge>
          <div className="min-w-0 flex-1">
            <a
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              {c.host || c.url}
              <ExternalLink className="h-3 w-3" />
            </a>
            {c.product_name && <span className="text-muted-foreground"> · {c.product_name}</span>}
            <p className="text-muted-foreground">{c.reason}</p>
          </div>
          {c.price != null && (
            <span className="shrink-0 font-medium">
              {c.price.toFixed(2)} €{c.status !== "accepted" && <span className="text-muted-foreground"> (não usado)</span>}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
