import { Euro, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { KPICard, KPIGrid } from '@/components/design-system/KPICard';
import { useFinancialKPIs } from '@/hooks/useFinancialKPIs';
import { formatCurrency } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface FinancialKPIStripProps {
  entityType: 'contact' | 'company';
  entityId: string;
  /** 'cards' = grelha completa; 'header' = faixa compacta para o cabeçalho da ficha */
  variant?: 'cards' | 'header' | undefined;
  className?: string | undefined;
  /** Contacto ligado a empresa: valores financeiros pertencem à empresa */
  belongsToCompany?: boolean | undefined;
  /** Torna cada KPI clicável (abre o detalhe das faturas) */
  onItemClick?: ((key: 'totalInvoiced' | 'paid' | 'pending' | 'overdue') => void) | undefined;
}

const HEADER_ITEMS = [
  { key: 'totalInvoiced', label: 'Total Faturado', icon: Euro, tone: 'text-foreground' },
  { key: 'paid', label: 'Pago', icon: CheckCircle, tone: 'text-emerald-600 dark:text-emerald-400' },
  { key: 'pending', label: 'Pendente', icon: Clock, tone: 'text-amber-600 dark:text-amber-400' },
  { key: 'overdue', label: 'Vencido', icon: AlertTriangle, tone: 'text-destructive' },
] as const;

export function FinancialKPIStrip({ entityType, entityId, variant = 'cards', className, belongsToCompany = false, onItemClick }: FinancialKPIStripProps) {
  const { data, isLoading } = useFinancialKPIs(entityType, entityId);
  const kpis = data ?? { totalInvoiced: 0, paid: 0, pending: 0, overdue: 0 };

  const orderView = entityType === 'contact' && belongsToCompany;
  const items = orderView
    ? [
        { key: 'totalInvoiced', label: 'Total Encomendado', icon: Euro, tone: 'text-foreground' },
        HEADER_ITEMS[1],
      ] as const
    : HEADER_ITEMS;

  if (variant === 'header') {
    const allZero = !isLoading && items.every(({ key }) => !kpis[key]);
    if (allZero) {
      return (
        <div
          className={cn('flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-sm text-muted-foreground', className)}
          aria-label="Resumo financeiro"
        >
          <Euro className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Sem movimentos financeiros</span>
        </div>
      );
    }
    return (
      <div
        className={cn(
          'grid grid-cols-2 gap-2 rounded-lg border bg-muted/30 p-1.5 lg:grid-cols-4',
          className,
        )}
        aria-label="Resumo financeiro"
      >
        {items.map(({ key, label, icon: Icon, tone }) => {
          const Tag = onItemClick ? 'button' : 'div';
          return (
          <Tag
            key={key}
            {...(onItemClick ? { type: 'button' as const, onClick: () => onItemClick(key), 'aria-label': `${label}: ver detalhe das faturas` } : {})}
            className={cn(
              'flex min-w-0 flex-col justify-center rounded-md bg-background px-3 py-2 text-left shadow-xs',
              onItemClick && 'cursor-pointer transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
            )}
          >
            <span className="flex min-w-0 items-center gap-1.5 truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              <Icon className={cn('h-3.5 w-3.5', tone)} aria-hidden="true" />
              {label}
            </span>
            {isLoading ? (
              <Skeleton className="mt-1 h-5 w-20" />
            ) : (
              <span className={cn('text-base font-semibold tabular-nums', tone)}>
                {formatCurrency(kpis[key])}
              </span>
            )}
          </Tag>
          );
        })}
        {orderView && (
          <p className="col-span-2 px-2 py-1 text-xs text-muted-foreground lg:col-span-2 lg:self-center">
            Dívida e cobrança são geridas na ficha da empresa.
          </p>
        )}
      </div>
    );
  }

  if (isLoading) {
    return (
      <KPIGrid columns={4}>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[100px] rounded-lg" />
        ))}
      </KPIGrid>
    );
  }

  return (
    <KPIGrid columns={4}>
      <KPICard
        title="Total Faturado"
        value={formatCurrency(kpis.totalInvoiced)}
        icon={<Euro className="h-4 w-4" />}
        variant="primary"
      />
      <KPICard
        title="Pago"
        value={formatCurrency(kpis.paid)}
        icon={<CheckCircle className="h-4 w-4" />}
        variant="success"
      />
      <KPICard
        title="Pendente"
        value={formatCurrency(kpis.pending)}
        icon={<Clock className="h-4 w-4" />}
        variant="warning"
      />
      <KPICard
        title="Vencido"
        value={formatCurrency(kpis.overdue)}
        icon={<AlertTriangle className="h-4 w-4" />}
        variant="destructive"
      />
    </KPIGrid>
  );
}
