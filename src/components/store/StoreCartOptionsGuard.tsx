import { Link } from "@/lib/router-compat";
import { AlertTriangle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStoreCart } from "@/contexts/StoreCartContext";
import type { CartOptionIssue } from "@/hooks/useStoreCartOffers";

interface StoreCartOptionsGuardProps {
  issues: CartOptionIssue[];
  workspaceSlug: string;
  onNavigate?: (() => void) | undefined;
}

/** Linhas sem as escolhas obrigatórias (Material, Tecido, Tamanho): bloqueiam o checkout até serem resolvidas. */
export function StoreCartOptionsGuard({ issues, workspaceSlug, onNavigate }: StoreCartOptionsGuardProps) {
  const { removeItem } = useStoreCart();
  if (!issues || issues.length === 0) return null;

  return (
    <div role="alert" className="space-y-3 rounded-xl border border-destructive/40 bg-destructive/5 p-3">
      {issues.map((issue) => (
        <div key={issue.lineId} className="space-y-2">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
            <p className="min-w-0 flex-1 text-xs text-foreground">{issue.message}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild type="button" size="sm" variant="outline">
              <Link
                to={`/store/${workspaceSlug}/product/${issue.slug || issue.productId}`}
                onClick={() => {
                  removeItem(issue.lineId);
                  onNavigate?.();
                }}
              >
                Escolher na ficha do produto
              </Link>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="gap-1 text-muted-foreground"
              onClick={() => removeItem(issue.lineId)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Retirar do carrinho
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
