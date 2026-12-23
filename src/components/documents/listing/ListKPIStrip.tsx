import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type KPITone = "neutral" | "success" | "warning" | "danger" | "primary";

export interface ListKPI {
  key: string;
  label: string;
  value: string;
  hint?: string | undefined;
  icon?: LucideIcon | undefined;
  tone?: KPITone | undefined;
  onClick?: (() => void) | undefined;
  active?: boolean | undefined;
}

const VALUE_TONE: Record<KPITone, string> = {
  neutral: "text-foreground",
  primary: "text-primary",
  success: "text-success",
  warning: "text-warning-foreground dark:text-warning",
  danger: "text-destructive",
};

const ICON_TONE: Record<KPITone, string> = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-primary/10 text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/15 text-warning-foreground dark:text-warning",
  danger: "bg-destructive/10 text-destructive",
};

interface ListKPIStripProps {
  items: ListKPI[];
  isLoading?: boolean | undefined;
  /** Nota curta apresentada por baixo (ex.: reflete os filtros ativos). */
  note?: string | undefined;
  className?: string | undefined;
}

/**
 * Faixa de KPIs para listagens IX: cards planos, sem gradientes,
 * com scroll horizontal em ecrãs estreitos.
 */
export function ListKPIStrip({ items, isLoading, note, className }: ListKPIStripProps) {
  if (isLoading) {
    return (
      <div className={cn("mb-4 flex gap-3 overflow-x-auto pb-1", className)}>
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-[76px] min-w-[168px] flex-1 animate-pulse rounded-2xl border border-border bg-muted/40"
          />
        ))}
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <div className={cn("mb-2 md:mb-4", className)}>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3 xl:grid-cols-5">
        {items.map((kpi) => {
          const tone = kpi.tone ?? "neutral";
          const Icon = kpi.icon;
          const interactive = typeof kpi.onClick === "function";
          const Tag = interactive ? "button" : "div";
          return (
            <Tag
              key={kpi.key}
              {...(interactive
                ? {
                    type: "button" as const,
                    onClick: () => {
                      const wasActive = !!kpi.active;
                      kpi.onClick?.();
                      if (!wasActive && typeof window !== "undefined" && window.innerWidth < 768) {
                        setTimeout(() => {
                          document.getElementById("lista-resultados")?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }, 120);
                      }
                    },
                  }
                : {})}
              className={cn(
                "flex min-w-0 md:shrink-0 md:min-w-[168px] md:flex-1 items-center gap-2 md:gap-3 max-md:rounded-xl rounded-2xl border bg-card max-md:px-3 max-md:py-2 md:px-4 md:py-3 text-left md:shadow-xs transition-colors",
                kpi.active ? "border-primary ring-1 ring-primary/30" : "border-border",
                interactive && "hover:border-primary/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
              )}
              aria-pressed={interactive ? !!kpi.active : undefined}
            >
              {Icon && (
                <span className={cn("hidden md:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", ICON_TONE[tone])}>
                  <Icon className="h-4 w-4" />
                </span>
              )}
              <span className="min-w-0 max-md:flex max-md:flex-col">
                <span className={cn("md:hidden text-base font-bold leading-tight break-words", VALUE_TONE[tone])}>{kpi.value}</span>
                <span className="block text-[11px] font-medium leading-tight md:truncate max-md:normal-case md:uppercase md:tracking-wider text-muted-foreground">
                  {kpi.label}
                </span>
                <span className={cn("hidden md:block truncate text-xl font-bold leading-tight", VALUE_TONE[tone])}>
                  {kpi.value}
                </span>
                {kpi.hint && (
                  <span className="block break-words text-[11px] text-muted-foreground">{kpi.hint}</span>
                )}
              </span>
            </Tag>
          );
        })}
      </div>
      {(() => {
        const act = items.find((k) => k.active);
        if (!act) return null;
        return (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs">
            <span className="min-w-0 truncate text-foreground">
              A filtrar por: <strong>{act.label}</strong>
            </span>
            <button
              type="button"
              onClick={act.onClick}
              className="shrink-0 font-semibold text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-xs"
            >
              Limpar ×
            </button>
          </div>
        );
      })()}
      {note && <p className="mt-1.5 hidden md:block text-[11px] text-muted-foreground">{note}</p>}
    </div>
  );
}
