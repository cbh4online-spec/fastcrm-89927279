import { Button } from "@/components/ui/button";
import { Merge, X } from "lucide-react";

interface EntitySelectionBarProps {
  count: number;
  onMerge: () => void;
  onClear: () => void;
  entityLabel: string;
  children?: React.ReactNode | undefined;
  fixedOnMobile?: boolean | undefined;
}

export function EntitySelectionBar({ count, onMerge, onClear, entityLabel, children, fixedOnMobile }: EntitySelectionBarProps) {
  if (count === 0) return null;

  return (
    <div className={`mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-primary/30 px-4 py-2 ${fixedOnMobile ? "bg-background max-md:fixed max-md:bottom-0 max-md:left-0 max-md:right-0 max-md:z-40 max-md:mb-0 max-md:pb-[calc(env(safe-area-inset-bottom)+0.5rem)]" : "bg-primary/5"}`}>
      <span className="text-sm font-medium text-foreground">
        {count} {entityLabel}{count === 1 ? "" : "s"} selecionado{count === 1 ? "" : "s"}
      </span>
      <Button
        size="sm"
        className={fixedOnMobile ? "min-h-11" : undefined}
        onClick={onMerge}
        disabled={count < 2}
        title={count < 2 ? "Selecione pelo menos 2 registos para fundir" : undefined}
      >
        <Merge className="mr-2 h-4 w-4" />
        Fundir
      </Button>
      {children}
      <Button size="sm" variant="ghost" className={fixedOnMobile ? "min-h-11" : undefined} onClick={onClear}>
        <X className="mr-2 h-4 w-4" />
        Limpar seleção
      </Button>
    </div>
  );
}
