import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";

interface DocumentRowProps {
  selected?: boolean | undefined;
  onSelectedChange?: ((checked: boolean) => void) | undefined;
  statusBadge?: ReactNode | undefined;
  /** Número do documento (ex.: FAC4/182). */
  number: string;
  /** Subtítulo curto (ex.: FATURA, NOTA DE ENCOMENDA, PROPOSTA). */
  subtitle?: string | undefined;
  /** Nome do cliente. */
  clientName: string;
  /** Linha extra opcional sob o cliente (ex.: NIF, email). */
  clientSubtitle?: string | undefined;
  /** Datas de emissão / vencimento. */
  issueDate?: string | undefined;
  dueDate?: string | undefined;
  dueDateTone?: "default" | "overdue" | undefined;
  /** Total principal e secundário (s/IVA). */
  totalPrimary: string;
  totalSecondary?: string | undefined;
  /** Ação à direita (ícone ou menu). */
  action?: ReactNode | undefined;
  onClick?: (() => void) | undefined;
  className?: string | undefined;
}

export function DocumentRow({
  selected,
  onSelectedChange,
  statusBadge,
  number,
  subtitle,
  clientName,
  clientSubtitle,
  issueDate,
  dueDate,
  dueDateTone = "default",
  totalPrimary,
  totalSecondary,
  action,
  onClick,
  className,
}: DocumentRowProps) {
  return (
    <>
    {/* Mobile: cartão de duas linhas */}
    <div
      role={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "flex flex-col gap-2 rounded-xl border border-border bg-card p-3 shadow-xs md:hidden",
        onClick && "cursor-pointer active:border-primary/40",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {onSelectedChange && (
          <Checkbox
            checked={selected}
            onCheckedChange={(c) => onSelectedChange(c === true)}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Selecionar ${number}`}
          />
        )}
        <span className="min-w-0 flex-1 truncate text-sm font-bold uppercase text-foreground">
          {clientName || "—"}
        </span>
        {statusBadge && <div className="shrink-0">{statusBadge}</div>}
        {action && (
          <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
            {action}
          </div>
        )}
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col text-xs">
          <span className="truncate font-semibold text-foreground">
            {number}
            {subtitle && (
              <span className="font-normal uppercase text-muted-foreground"> · {subtitle}</span>
            )}
          </span>
          {(issueDate || dueDate) && (
            <span className="truncate text-muted-foreground">
              {issueDate && <>Emitida {issueDate}</>}
              {issueDate && dueDate && " · "}
              {dueDate && (
                <span className={dueDateTone === "overdue" ? "text-destructive" : undefined}>
                  Vence {dueDate}
                </span>
              )}
            </span>
          )}
        </div>
        <div className="flex shrink-0 flex-col text-right">
          <span className="text-base font-bold tabular-nums text-foreground">{totalPrimary}</span>
          {totalSecondary && (
            <span className="text-[11px] text-muted-foreground">{totalSecondary}</span>
          )}
        </div>
      </div>
    </div>
    <div
      role={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "hidden md:grid grid-cols-[auto_auto_minmax(120px,160px)_minmax(0,1fr)_auto_auto_auto] items-center gap-4 rounded-xl border border-border bg-card px-4 py-3 shadow-xs transition-colors",
        onClick && "cursor-pointer hover:border-primary/40 hover:shadow-md",
        className
      )}
    >
      {onSelectedChange ? (
        <Checkbox
          checked={selected}
          onCheckedChange={(c) => onSelectedChange(c === true)}
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <span />
      )}

      <div className="flex min-w-[80px] justify-center">{statusBadge}</div>

      <div className="flex flex-col">
        <span className="text-sm font-semibold text-foreground">{number}</span>
        {subtitle && (
          <span className="text-xs uppercase tracking-wide text-muted-foreground">
            {subtitle}
          </span>
        )}
      </div>

      <div className="flex flex-col">
        <span className="truncate text-sm font-bold uppercase text-foreground">
          {clientName}
        </span>
        {clientSubtitle && (
          <span className="truncate text-xs text-muted-foreground">
            {clientSubtitle}
          </span>
        )}
      </div>

      <div className="hidden flex-col text-right text-xs sm:flex">
        {issueDate && (
          <>
            <span className="text-muted-foreground">Emitida a</span>
            <span className="font-medium text-foreground">{issueDate}</span>
          </>
        )}
      </div>

      <div className="hidden flex-col text-right text-xs md:flex">
        {dueDate && (
          <>
            <span className="text-muted-foreground">Vence a</span>
            <span
              className={cn(
                "font-medium",
                dueDateTone === "overdue" ? "text-destructive" : "text-foreground"
              )}
            >
              {dueDate}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex flex-col text-right">
          <span className="text-base font-bold text-foreground">{totalPrimary}</span>
          {totalSecondary && (
            <span className="text-xs text-muted-foreground">{totalSecondary}</span>
          )}
        </div>
        {action}
      </div>
    </div>
    </>
  );
}
