import { useMemo } from "react";
import { Link, useParams } from "@/lib/router-compat";
import { ArrowLeft, Loader2 } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { R360Card } from "@/components/r360/R360Card";
import { cn } from "@/lib/utils";
import { STATE_TONE, compareForBoard, entityHref, isPerson, stateLabel, type R360EntityType } from "@/lib/r360/model";
import { useR360Name, useR360Portfolio } from "@/hooks/useR360";

/** Avaliação 360º de uma pessoa (vendedor ou gestor de conta) e a sua carteira, piores contas primeiro. */
export default function R360PersonPage() {
  const { type: rawType, id } = useParams<{ type: string; id: string }>();
  const type = (rawType === "manager" ? "manager" : "seller") as R360EntityType;
  const { data: name = "" } = useR360Name(type, id);
  const { data: portfolio = [], isLoading } = useR360Portfolio(type, id);
  const sorted = useMemo(() => [...portfolio].sort(compareForBoard), [portfolio]);

  if (!id || !isPerson(type)) return null;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/dashboard/360"><ArrowLeft className="mr-1 h-4 w-4" /> Cliente 360º</Link>
        </Button>
        <h1 className="text-xl font-semibold">{name || "…"}</h1>

        <R360Card entityType={type} entityId={id} entityName={name} />

        <section aria-labelledby="r360-portfolio" className="space-y-2">
          <h2 id="r360-portfolio" className="text-sm font-semibold">
            {type === "manager" ? "Carteira de clientes" : "Clientes atribuídos"}
            <span className="ml-1 font-normal text-muted-foreground">· piores primeiro</span>
          </h2>
          {isLoading ? (
            <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> A carregar…</div>
          ) : sorted.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Sem contas avaliadas.</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {sorted.slice(0, 200).map((r) => {
                const tone = STATE_TONE[r.state];
                return (
                  <li key={r.entity_id} className="flex items-center gap-3 p-3">
                    <span className={cn("w-10 shrink-0 text-center text-lg font-semibold tabular-nums", tone.text)}>{r.state === "sem_dados" ? "—" : r.score ?? "—"}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={entityHref(r.entity_type, r.entity_id)} className="truncate font-medium hover:underline">{r.name}</Link>
                        <Badge variant="outline" className={cn("border-current text-[11px]", tone.text)}>{stateLabel(r.entity_type, r.state)}</Badge>
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{r.verdict}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
