import { useMemo, useState, useCallback, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TrendingUp, DollarSign, Calendar, BarChart3, ShoppingCart, Calculator, FileText, Eye, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CheckCircle2, Euro, Search } from "lucide-react";
import { Company } from "@/hooks/useCompanies";
import { InlineEditableField } from "@/components/custom-fields/InlineEditableField";
import { cn } from "@/lib/utils";
import { useCompanyAggregatedInvoices } from "@/hooks/useCompanyAggregatedInvoices";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface CommercialHistorySectionProps {
  company: Company;
  onFieldChange: (field: keyof Company, value: unknown) => Promise<void>;
}

type ABCCategory = 'A' | 'B' | 'C';

const ABC_COLORS: Record<string, string> = {
  A: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",
  B: "bg-amber-500/10 text-amber-600 border-amber-500/30",
  C: "bg-slate-500/10 text-slate-600 border-slate-500/30",
};

// ABC thresholds (can be adjusted)
const ABC_THRESHOLDS = {
  A: 50000, // >= 50k = A
  B: 10000, // >= 10k = B
  // < 10k = C
};

function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return "€ 0,00";
  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
  }).format(value);
}

function calculateABCCategory(totalRevenue: number): ABCCategory {
  if (totalRevenue >= ABC_THRESHOLDS.A) return 'A';
  if (totalRevenue >= ABC_THRESHOLDS.B) return 'B';
  return 'C';
}

function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function CommercialHistorySection({ company, onFieldChange }: CommercialHistorySectionProps) {
  // Fetch invoices for this company AND for all contacts that belong to it
  const { data: companyInvoices = [] } = useCompanyAggregatedInvoices(company.id);

  const [invoicesOpen, setInvoicesOpen] = useState(false);
  const [yearFilter, setYearFilter] = useState<number | null>(null);

  // Active invoices = everything except cancelled/draft/refunded
  const countableInvoices = useMemo(() => {
    const EXCLUDED = new Set(['cancelled', 'draft', 'refunded', 'void']);
    return companyInvoices.filter(inv => !EXCLUDED.has((inv.status || '').toLowerCase()));
  }, [companyInvoices]);

  // Helper: devolve sempre o valor LÍQUIDO (s/ IVA) da fatura.
  // Após a correção global dos dados, invoices.subtotal é o líquido (s/ IVA),
  // tax_amount o IVA real e total o valor c/ IVA. Fallback: total - tax_amount.
  const getNetAmount = (inv: any): number => {
    const sub = Number(inv?.subtotal) || 0;
    const tax = Number(inv?.tax_amount) || 0;
    const total = Number(inv?.total) || 0;
    if (sub) return sub;
    if (total && tax > 0) return Math.max(total - tax, 0);
    return total;
  };

  // Calculate sales by year from invoices (sempre s/ IVA)
  const invoiceSalesByYear = useMemo(() => {
    const sales: Record<number, { amount: number; count: number }> = {};

    countableInvoices.forEach(inv => {
      const net = getNetAmount(inv);
      if (inv.issue_date && net) {
        const year = new Date(inv.issue_date).getFullYear();
        if (!sales[year]) sales[year] = { amount: 0, count: 0 };
        sales[year].amount += net;
        sales[year].count += 1;
      }
    });

    return sales;
  }, [countableInvoices]);

  // Manual sales from company fields
  const manualSalesByYear: Record<number, number | null> = {
    2026: (company as any).sales_2026 ?? null,
    2025: (company as any).sales_2025 ?? null,
    2024: (company as any).sales_2024 ?? null,
    2023: (company as any).sales_2023 ?? null,
  };

  // Combined sales: use invoice value if exists, otherwise use manual value
  const combinedSalesByYear = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const years = [currentYear, currentYear - 1, currentYear - 2, currentYear - 3];
    const combined: Record<number, { invoice: number; manual: number | null; total: number; count: number }> = {};

    years.forEach(year => {
      const invoiceData = invoiceSalesByYear[year];
      const invoiceVal = invoiceData?.amount || 0;
      const invoiceCount = invoiceData?.count || 0;
      const manualVal = manualSalesByYear[year];
      combined[year] = {
        invoice: invoiceVal,
        manual: manualVal!,
        total: invoiceVal + (manualVal || 0),
        count: invoiceCount,
      };
    });

    return combined;
  }, [invoiceSalesByYear, manualSalesByYear]);

  const invoiceCount = countableInvoices.length;

  // Calculate totals
  const calculatedTotalRevenue = useMemo(() => {
    return Object.values(combinedSalesByYear).reduce((sum, val) => sum + val.total, 0);
  }, [combinedSalesByYear]);

  // Get last purchase date
  const lastPurchaseDate = useMemo(() => {
    const paidInvoices = companyInvoices
      .filter(inv => inv.status === 'paid' && inv.paid_at)
      .sort((a, b) => new Date(b.paid_at!).getTime() - new Date(a.paid_at!).getTime());
    
    if (paidInvoices.length > 0) {
      return paidInvoices[0]!.paid_at;
    }
    
    // Fallback to last sent invoice date
    const sentInvoices = countableInvoices
      .filter(inv => inv.issue_date)
      .sort((a, b) => new Date(b.issue_date!).getTime() - new Date(a.issue_date!).getTime());
    
    if (sentInvoices[0]?.issue_date) {
      return sentInvoices[0].issue_date;
    }
    
    // Fallback to manual last purchase date
    return (company as any).last_purchase_date;
  }, [companyInvoices, countableInvoices, company]);

  // Calculate average ticket
  const averageTicket = useMemo(() => {
    if (invoiceCount === 0) return (company as any).average_ticket || 0;
    return calculatedTotalRevenue / invoiceCount;
  }, [calculatedTotalRevenue, invoiceCount, company]);

  // Calculate ABC category based on total revenue
  const abcCategory = useMemo(() => {
    return calculateABCCategory(calculatedTotalRevenue);
  }, [calculatedTotalRevenue]);

  // Get current year for display
  const currentYear = new Date().getFullYear();
  const years = [currentYear, currentYear - 1, currentYear - 2, currentYear - 3];

  // Field mapping for manual sales
  const yearFieldMap: Record<number, string> = {
    2026: 'sales_2026',
    2025: 'sales_2025',
    2024: 'sales_2024',
    2023: 'sales_2023',
  };

  return (
    <Card className="overflow-hidden border-0 shadow-lg bg-gradient-to-br from-card to-card/95">
      <CardHeader className="pb-3 bg-gradient-to-r from-blue-500/10 via-transparent to-transparent">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/20 text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </div>
            Histórico Comercial
          </CardTitle>
          <div className="flex items-center gap-2">
            {abcCategory && (
              <Badge 
                variant="outline" 
                className={cn("text-xs font-bold", ABC_COLORS[abcCategory])}
              >
                Categoria {abcCategory}
              </Badge>
            )}
          </div>
        </div>
        <CardDescription className="flex items-center gap-2 mt-1">
          <FileText className="w-3 h-3" />
          <span>{invoiceCount} fatura{invoiceCount !== 1 ? 's' : ''} registada{invoiceCount !== 1 ? 's' : ''}</span>
          {invoiceCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={() => { setYearFilter(null); setInvoicesOpen(true); }}
            >
              <Eye className="w-3 h-3 mr-1" />
              Ver faturas
            </Button>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="divide-y divide-border/50">
          {/* Calculated Category (read-only display) */}
          <div className="flex items-start py-3 border-b border-border/50 group">
            <div className="w-40 shrink-0 text-sm text-muted-foreground flex items-center gap-2">
              <Calculator className="w-4 h-4" />
              Categoria ABC
            </div>
            <div className="flex-1 text-sm flex items-center gap-2">
              <Badge 
                variant="outline" 
                className={cn("text-xs font-bold", ABC_COLORS[abcCategory])}
              >
                {abcCategory}
              </Badge>
              <span className="text-xs text-muted-foreground">
                (calculado automaticamente)
              </span>
            </div>
          </div>
          
          {/* Year Sales - Combined view */}
          {years.map(year => {
            const yearData = combinedSalesByYear[year];
            const hasInvoices = yearData!.invoice > 0;
            const fieldName = yearFieldMap[year];
            
            return (
              <div key={year} className="flex items-start py-3 border-b border-border/50 group">
                <div className="w-40 shrink-0 text-sm text-muted-foreground flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Vendas {year}
                </div>
                <div className="flex-1">
                  {/* Show invoice total if exists */}
                  {hasInvoices && (
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-sm font-medium text-emerald-600">
                        {formatCurrency(yearData!.invoice)}
                      </span>
                      <button
                        type="button"
                        onClick={() => { setYearFilter(year); setInvoicesOpen(true); }}
                        className="inline-flex"
                        title="Ver faturas deste ano"
                      >
                        <Badge variant="secondary" className="text-xs gap-1 cursor-pointer hover:bg-secondary/80">
                          <FileText className="w-3 h-3" />
                          {yearData!.count} fatura{yearData!.count !== 1 ? 's' : ''}
                        </Badge>
                      </button>
                      {yearData!.count > 0 && (
                        <span className="text-xs text-muted-foreground">
                          · Ticket médio {formatCurrency(yearData!.invoice / yearData!.count)}
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wide">s/ IVA</span>
                    </div>
                  )}
                  
                  {/* Manual input for additional/historical values */}
                  <div className="flex items-center gap-2">
                    {hasInvoices && (
                      <span className="text-xs text-muted-foreground">+ Manual:</span>
                    )}
                    <InlineEditableField
                      label=""
                      fieldId={`sales_${year}`}
                      fieldType="currency"
                      value={manualSalesByYear[year]}
                      onChange={(val) => (fieldName && onFieldChange(fieldName as keyof Company, val)) as never}
                      placeholder={hasInvoices ? "Adicional..." : "0.00"}
                    />
                  </div>
                  
                  {/* Show combined total if both exist */}
                  {hasInvoices && yearData!.manual && yearData!.manual > 0 && (
                    <div className="text-xs text-muted-foreground mt-1">
                      Total: {formatCurrency(yearData!.total)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          
          {/* Total Revenue - Calculated automatically */}
          <div className="flex items-start py-3 border-b border-border/50 group">
            <div className="w-40 shrink-0 text-sm text-muted-foreground flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Receita Total
            </div>
            <div className="flex-1 text-sm flex items-center gap-2">
              <span className="font-semibold text-primary">
                {formatCurrency(calculatedTotalRevenue)}
              </span>
              <Badge variant="secondary" className="text-xs gap-1">
                <Calculator className="w-3 h-3" />
                Automático
              </Badge>
            </div>
          </div>
          
          {/* Average Ticket - Calculated or manual */}
          <div className="flex items-start py-3 border-b border-border/50 group">
            <div className="w-40 shrink-0 text-sm text-muted-foreground flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              Ticket Médio
            </div>
            <div className="flex-1 text-sm">
              <span className="font-medium">
                {formatCurrency(averageTicket)}
              </span>
              {invoiceCount > 0 && (
                <span className="text-xs text-muted-foreground ml-2">
                  ({invoiceCount} fatura{invoiceCount !== 1 ? 's' : ''})
                </span>
              )}
            </div>
          </div>
          
          {/* Last Purchase Date */}
          <div className="flex items-start py-3 border-b border-border/50 group">
            <div className="w-40 shrink-0 text-sm text-muted-foreground flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Última Compra
            </div>
            <div className="flex-1 text-sm">
              <span className={lastPurchaseDate ? "font-medium" : "text-muted-foreground"}>
                {formatDate(lastPurchaseDate)}
              </span>
            </div>
          </div>
        </div>
        
        {/* ABC Thresholds Info */}
        <div className="mt-4 p-3 rounded-lg bg-muted/50 text-xs text-muted-foreground">
          <p className="font-medium mb-1">Classificação ABC:</p>
          <div className="flex gap-4">
            <span><Badge variant="outline" className={cn("text-xs mr-1", ABC_COLORS["A"])}>A</Badge> ≥ {formatCurrency(ABC_THRESHOLDS.A)}</span>
            <span><Badge variant="outline" className={cn("text-xs mr-1", ABC_COLORS["B"])}>B</Badge> ≥ {formatCurrency(ABC_THRESHOLDS.B)}</span>
            <span><Badge variant="outline" className={cn("text-xs mr-1", ABC_COLORS["C"])}>C</Badge> &lt; {formatCurrency(ABC_THRESHOLDS.B)}</span>
          </div>
        </div>
      </CardContent>

      <InvoicesDialog
        open={invoicesOpen}
        onOpenChange={setInvoicesOpen}
        invoices={countableInvoices}
        yearFilter={yearFilter}
        onYearFilterChange={setYearFilter}
        availableYears={Object.keys(invoiceSalesByYear).map(Number).sort((a, b) => b - a)}
      />
    </Card>
  );
}

interface InvoiceRow {
  id: string;
  invoice_number: string | null;
  issue_date: string | null;
  status: string | null;
  total: number | null;
  subtotal: number | null;
  tax_amount: number | null;
  amount_paid: number | null;
  workspace_id?: string | null | undefined;
}

interface InvoicesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoices: InvoiceRow[];
  yearFilter: number | null;
  onYearFilterChange: (year: number | null) => void;
  availableYears: number[];
}

const PAGE_SIZES = [25, 50, 100];

function InvoicesDialog({ open, onOpenChange, invoices, yearFilter, onYearFilterChange, availableYears }: InvoicesDialogProps) {
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [paymentInvoice, setPaymentInvoice] = useState<{ inv: InvoiceRow; due: number } | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<string>("transfer");
  const [paymentNotes, setPaymentNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const normalizedSearch = search.toLowerCase().replace(/\s+/g, "");
  const queryClient = useQueryClient();

  const registerPayment = useCallback(async (inv: InvoiceRow, amount: number, date: string, method: string, notes: string) => {
    if (!inv.workspace_id) {
      toast.error("Fatura sem workspace associado");
      return false;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Valor de pagamento inválido");
      return false;
    }
    if (!notes || !notes.trim()) {
      toast.error("O comentário é obrigatório");
      return false;
    }
    setSubmitting(true);
    try {
      const { error } = await (supabase as any).rpc("register_invoice_payment", {
        p_invoice_id: inv.id,
        p_workspace_id: inv.workspace_id,
        p_amount: amount,
        p_payment_date: date,
        p_payment_method: method || null,
        p_reference: null,
        p_notes: notes.trim(),
      });
      if (error) throw error;
      toast.success("Pagamento registado");
      await queryClient.invalidateQueries({ queryKey: ["company-aggregated-invoices"] });
      return true;
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "Erro ao registar pagamento");
      return false;
    } finally {
      setSubmitting(false);
    }
  }, [queryClient]);

  const handleMarkPaid = useCallback(async (inv: InvoiceRow, due: number) => {
    if (due <= 0) {
      toast.info("Esta fatura já está totalmente paga");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    await registerPayment(inv, due, today, "manual", "Confirmação manual — marcada como paga");
  }, [registerPayment]);

  const openPaymentDialog = useCallback((inv: InvoiceRow, due: number) => {
    setPaymentInvoice({ inv, due });
    setPaymentAmount(due > 0 ? due.toFixed(2) : "");
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setPaymentMethod("transfer");
    setPaymentNotes("");
  }, []);

  const handleSubmitManualPayment = useCallback(async () => {
    if (!paymentInvoice) return;
    const amount = parseFloat(paymentAmount.replace(",", "."));
    const ok = await registerPayment(paymentInvoice.inv, amount, paymentDate, paymentMethod, paymentNotes);
    if (ok) setPaymentInvoice(null);
  }, [paymentInvoice, paymentAmount, paymentDate, paymentMethod, paymentNotes, registerPayment]);

  const filtered = useMemo(() => {
    const byYear = yearFilter
      ? invoices.filter(inv => inv.issue_date && new Date(inv.issue_date).getFullYear() === yearFilter)
      : invoices;
    const list = normalizedSearch
      ? byYear.filter(inv => String((inv as any).invoice_number ?? "").toLowerCase().replace(/\s+/g, "").includes(normalizedSearch))
      : byYear;
    return [...list].sort((a, b) => {
      const da = a.issue_date ? new Date(a.issue_date).getTime() : 0;
      const db = b.issue_date ? new Date(b.issue_date).getTime() : 0;
      return db - da;
    });
  }, [invoices, yearFilter, normalizedSearch]);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const totalSum = filtered.reduce((sum, inv) => {
    const t = Number((inv as any).total) || 0;
    const tax = Number((inv as any).tax_amount) || 0;
    const sub = Number((inv as any).subtotal) || 0;
    const net = (t && tax > 0) ? Math.max(t - tax, 0) : (sub || t);
    return sum + net;
  }, 0);
  const paidSum = filtered.reduce((sum, inv) => sum + (inv.amount_paid || 0), 0);

  const goToPage = useCallback((page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  }, [totalPages]);

  const handlePageSizeChange = useCallback((value: string) => {
    const newSize = parseInt(value, 10);
    setPageSize(newSize);
    setCurrentPage(1);
  }, []);

  // Reset to page 1 when filter changes
  useMemo(() => {
    setCurrentPage(1);
  }, [yearFilter, normalizedSearch]);

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            Faturas {yearFilter ? `de ${yearFilter}` : "ativas"}
          </DialogTitle>
          <DialogDescription>
            {totalItems} fatura{totalItems !== 1 ? "s" : ""} · Total s/IVA {formatCurrency(totalSum)} · Pago {formatCurrency(paidSum)}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2 pb-2">
          <Button
            size="sm"
            variant={yearFilter === null ? "default" : "outline"}
            onClick={() => onYearFilterChange(null)}
          >
            Todas
          </Button>
          {availableYears.map(y => (
            <Button
              key={y}
              size="sm"
              variant={yearFilter === y ? "default" : "outline"}
              onClick={() => onYearFilterChange(y)}
            >
              {y}
            </Button>
          ))}

          <div className="relative w-full sm:w-56">
            <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value.slice(0, 50))}
              placeholder="Pesquisar nº fatura"
              aria-label="Pesquisar por número de fatura"
              className="h-8 pl-8 text-xs"
            />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-muted-foreground hidden sm:inline">Por página:</span>
            <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
              <SelectTrigger className="h-8 w-[70px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map(size => (
                  <SelectItem key={size} value={String(size)}>{size}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex-1 overflow-auto border rounded-md">
          <Table>
            <TableHeader className="sticky top-0 bg-card">
              <TableRow>
                <TableHead>Nº Fatura</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Total s/IVA</TableHead>
                <TableHead className="text-right">IVA</TableHead>
                <TableHead className="text-right">Total c/IVA</TableHead>
                <TableHead className="text-right">Pago</TableHead>
                <TableHead className="text-right">Em dívida</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                    {normalizedSearch ? "Nenhuma fatura com esse número." : "Sem faturas para este filtro."}
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map(inv => {
                  const t = Number((inv as any).total) || 0;
                  const tax = Number((inv as any).tax_amount) || 0;
                  const sub = Number((inv as any).subtotal) || 0;
                  const net = (t && tax > 0) ? Math.max(t - tax, 0) : (sub || t);
                  const gross = net + tax;
                  const paid = inv.amount_paid || 0;
                  const due = Math.max(gross - paid, 0);
                  const isPaid = due <= 0.0001;
                  return (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono text-xs">{inv.invoice_number || "—"}</TableCell>
                      <TableCell className="text-xs">{formatDate(inv.issue_date)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs capitalize">
                          {inv.status || "—"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(net)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{formatCurrency(tax)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(gross)}</TableCell>
                      <TableCell className="text-right text-emerald-600">{formatCurrency(paid)}</TableCell>
                      <TableCell className="text-right text-amber-600">{formatCurrency(due)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            disabled={isPaid || submitting}
                            title={isPaid ? "Já paga" : "Confirmar como paga (valor em dívida)"}
                            onClick={() => handleMarkPaid(inv, due)}
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            disabled={submitting}
                            title="Registar pagamento manual"
                            onClick={() => openPaymentDialog(inv, due)}
                          >
                            <Euro className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <Dialog open={!!paymentInvoice} onOpenChange={(o) => !o && setPaymentInvoice(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Registar pagamento</DialogTitle>
              <DialogDescription>
                {paymentInvoice?.inv.invoice_number} · Em dívida: {formatCurrency(paymentInvoice?.due || 0)}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <Label htmlFor="pay-amount">Valor (€)</Label>
                <Input
                  id="pay-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pay-date">Data</Label>
                <Input
                  id="pay-date"
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pay-method">Método</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger id="pay-method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="transfer">Transferência</SelectItem>
                    <SelectItem value="mbway">MB WAY</SelectItem>
                    <SelectItem value="multibanco">Multibanco</SelectItem>
                    <SelectItem value="cash">Numerário</SelectItem>
                    <SelectItem value="check">Cheque</SelectItem>
                    <SelectItem value="card">Cartão</SelectItem>
                    <SelectItem value="other">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="pay-notes">Comentário <span className="text-red-500">*</span></Label>
                <textarea
                  id="pay-notes"
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 min-h-[80px] resize-y"
                  placeholder="Descreva o motivo ou observações deste pagamento..."
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  required
                />
                {!paymentNotes.trim() && paymentInvoice && (
                  <p className="text-xs text-red-500">O comentário é obrigatório.</p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPaymentInvoice(null)} disabled={submitting}>
                Cancelar
              </Button>
              <Button onClick={handleSubmitManualPayment} disabled={submitting || !paymentNotes.trim()}>
                {submitting ? "A registar..." : "Confirmar pagamento"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Pagination footer */}
        {totalItems > 0 && (
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-muted-foreground">
              {startItem}–{endItem} de {totalItems}
            </span>

            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                disabled={safePage <= 1}
                onClick={() => goToPage(1)}
                title="Primeira página"
              >
                <ChevronsLeft className="w-4 h-4" />
              </Button>
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                disabled={safePage <= 1}
                onClick={() => goToPage(safePage - 1)}
                title="Página anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>

              <span className="text-xs px-2 min-w-[3rem] text-center">
                {safePage} / {totalPages}
              </span>

              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                disabled={safePage >= totalPages}
                onClick={() => goToPage(safePage + 1)}
                title="Próxima página"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                disabled={safePage >= totalPages}
                onClick={() => goToPage(totalPages)}
                title="Última página"
              >
                <ChevronsRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
