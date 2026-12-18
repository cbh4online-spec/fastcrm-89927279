import { AlertTriangle, CheckCircle2, Info, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ShippingSetupWarning } from "@/lib/store/storeShipping";

const ORDER = { error: 0, warning: 1, info: 2 } as const;

/** O que falta ou deve ser confirmado nos envios desta loja (só leitura, não corrige nada). */
export function ShippingSetupWarningsCard({
  warnings,
  isLoading,
  isError,
  productCount,
}: {
  warnings: ShippingSetupWarning[];
  isLoading?: boolean | undefined;
  isError?: boolean | undefined;
  productCount?: number | undefined;
}) {
  const sorted = [...warnings].sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);
  return (
    <Card data-testid="shipping-setup-warnings">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Verificação dos envios</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-muted-foreground">Não foi possível ler os produtos publicados para verificar os envios.</p>
        ) : sorted.length === 0 ? (
          <p className="flex items-center gap-2 text-green-700">
            <CheckCircle2 className="h-4 w-4" /> Nada em falta nos {productCount ?? 0} produtos publicados.
          </p>
        ) : (
          <ul className="space-y-2">
            {sorted.map((w, i) => (
              <li
                key={`${w.code}-${w.methodId ?? ""}-${i}`}
                data-severity={w.severity}
                className={
                  w.severity === "error"
                    ? "flex gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-2 text-destructive"
                    : w.severity === "warning"
                      ? "flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-amber-800 dark:bg-amber-950/30"
                      : "flex gap-2 rounded-md border p-2 text-muted-foreground"
                }
              >
                {w.severity === "info" ? <Info className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
                <span>{w.message}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
