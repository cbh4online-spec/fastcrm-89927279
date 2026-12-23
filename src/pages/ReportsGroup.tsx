import { useEffect, useMemo, useState } from "react";
import { Building2, Download, Search, Settings2, Users, Wallet, Receipt, HandCoins } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useGroupInvoices, useGroupWorkspaceTaxIds } from "@/hooks/useGroupFinancials";
import { formatCurrency, formatNumber } from "@/lib/formatters";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import { normalizeSearchTerm } from "@/lib/search/normalize";
import {
  computeGroupFinancials, groupClientsCsv, groupPeriodRange, GROUP_PERIODS, type GroupPeriod,
} from "@/lib/group/groupFinancials";

const CLIENTS_PAGE = 50;
const MONTH_LABELS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const monthLabel = (ym: string) => `${MONTH_LABELS[Number(ym.slice(5, 7)) - 1] ?? ""} ${ym.slice(0, 4)}`;
const dateLabel = (ymd: string | null) => (ymd ? `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}` : "—");

/**
 * A composição de cada grupo fica guardada na conta do utilizador (metadados do login),
 * por workspace onde a vista é aberta, para ser a mesma em qualquer computador.
 * Só guarda ids de workspaces; o acesso às faturas continua a ser decidido pelas regras da base de dados.
 */
const GROUP_META_KEY = "fastcrm_group_views";
type GroupViews = Record<string, string[]>;

function groupViewsFrom(meta: unknown): GroupViews {
  const raw = meta && typeof meta === "object" ? (meta as Record<string, unknown>)[GROUP_META_KEY] : null;
  if (!raw || typeof raw !== "object") return {};
  const out: GroupViews = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === "string");
  }
  return out;
}

/** Escolha antiga guardada só no browser (versão anterior desta página). */
function readLegacySelection(key: string): string[] | null {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : null;
  } catch {
    return null;
  }
}

function Kpi({ icon: Icon, label, value, hint }: { icon: typeof Wallet; label: string; value: string; hint?: string | undefined }) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-4">
        <div className="rounded-lg bg-primary/10 p-2"><Icon className="h-4 w-4 text-primary" /></div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="truncate text-xl font-semibold tabular-nums">{value}</p>
          {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ReportsGroup() {
  const { workspaces, currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const legacyKey = `fastcrm:visao-de-grupo:${currentWorkspace?.id ?? "geral"}`;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectionLoaded, setSelectionLoaded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [period, setPeriod] = useState<GroupPeriod>("this_year");
  const [excludeInternal, setExcludeInternal] = useState(true);
  const [clientSearch, setClientSearch] = useState("");
  const [clientLimit, setClientLimit] = useState(CLIENTS_PAGE);

  const saveSelection = async (ids: string[]) => {
    if (!currentWorkspace?.id) return;
    const { data, error: readError } = await supabase.auth.getUser();
    if (readError) { toast.error("Não foi possível guardar o grupo."); return; }
    const views = groupViewsFrom(data.user?.user_metadata);
    views[currentWorkspace.id] = ids;
    const { error: saveError } = await supabase.auth.updateUser({ data: { [GROUP_META_KEY]: views } });
    if (saveError) toast.error("Não foi possível guardar o grupo.");
  };

  // Carrega o grupo guardado na conta; se não houver, aproveita a escolha antiga do browser;
  // sem nenhuma, começa só com o workspace atual e abre o seletor.
  useEffect(() => {
    if (!currentWorkspace?.id || workspaces.length === 0 || !user) return;
    const valid = new Set(workspaces.map((w) => w.id));
    const fromAccount = groupViewsFrom(user.user_metadata)[currentWorkspace.id]?.filter((id) => valid.has(id));
    const fromBrowser = readLegacySelection(legacyKey)?.filter((id) => valid.has(id));
    if (fromAccount && fromAccount.length > 0) {
      setSelectedIds(fromAccount);
    } else if (fromBrowser && fromBrowser.length > 0) {
      setSelectedIds(fromBrowser);
      void saveSelection(fromBrowser);
    } else {
      setSelectedIds([currentWorkspace.id]);
      setPickerOpen(true);
    }
    setSelectionLoaded(true);
    // user só é lido na entrada; as gravações seguintes não precisam de recarregar a escolha
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentWorkspace?.id, workspaces, user?.id, legacyKey]);

  const toggleWorkspace = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = checked ? Array.from(new Set([...prev, id])) : prev.filter((v) => v !== id);
      void saveSelection(next);
      return next;
    });
  };

  const workspaceNames = useMemo(() => {
    const names: Record<string, string> = {};
    for (const id of selectedIds) names[id] = workspaces.find((w) => w.id === id)?.name ?? "Workspace";
    return names;
  }, [selectedIds, workspaces]);

  const range = useMemo(() => groupPeriodRange(period, lisbonTodayYmd()), [period]);
  const { data, isLoading, isError, error } = useGroupInvoices(selectedIds, range.from, range.to);
  const { data: issuerTaxIds = {} } = useGroupWorkspaceTaxIds(selectedIds);
  const groupTaxIds = useMemo(() => Object.values(issuerTaxIds).filter((t): t is string => !!t), [issuerTaxIds]);

  const result = useMemo(
    () => computeGroupFinancials(data?.invoices ?? [], {
      workspaceNames, groupTaxIds, excludeInternal, issuerTaxIds, deprioritizeWorkspaceId: currentWorkspace?.id ?? null,
    }),
    [data, workspaceNames, groupTaxIds, excludeInternal, issuerTaxIds, currentWorkspace?.id],
  );

  const filteredClients = useMemo(() => {
    const q = normalizeSearchTerm(clientSearch.trim().toLowerCase());
    if (!q) return result.clients;
    return result.clients.filter((c) =>
      [c.name, c.taxId, c.email]
        .filter(Boolean)
        .some((v) => String(v).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().includes(q)),
    );
  }, [result.clients, clientSearch]);

  const pickerList = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return [...workspaces]
      .filter((w) => !q || w.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [workspaces, pickerSearch]);

  const exportCsv = () => {
    const blob = new Blob(["﻿" + groupClientsCsv(filteredClients)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clientes-grupo-${lisbonTodayYmd()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loading = !selectionLoaded || (selectedIds.length > 0 && isLoading);
  const periodLabel = GROUP_PERIODS.find((p) => p.id === period)?.label ?? "";

  return (
    <DashboardLayout>
      <div className="space-y-4 p-6">
        <PageHeader
          title="Visão de grupo"
          description="Clientes e faturação de vários workspaces somados num só sítio, sem copiar dados."
        />

        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-2">
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Settings2 className="h-4 w-4" />
                Workspaces incluídos
                <Badge variant="secondary">{selectedIds.length}</Badge>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80 p-3">
              <p className="mb-2 text-sm font-medium">Workspaces a somar</p>
              {workspaces.length > 8 && (
                <Input
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Procurar workspace"
                  className="mb-2 h-8"
                />
              )}
              <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
                {pickerList.map((w) => (
                  <label key={w.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                    <Checkbox
                      checked={selectedIds.includes(w.id)}
                      onCheckedChange={(checked) => toggleWorkspace(w.id, checked === true)}
                    />
                    <span className="min-w-0 flex-1 truncate">{w.name}</span>
                    {w.id === currentWorkspace?.id && <Badge variant="outline" className="text-[10px]">atual</Badge>}
                  </label>
                ))}
                {pickerList.length === 0 && <p className="px-2 py-3 text-sm text-muted-foreground">Sem resultados.</p>}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                O grupo fica guardado na sua conta e vale em qualquer computador. Só aparecem os workspaces a que tem acesso.
              </p>
            </PopoverContent>
          </Popover>

          <Select value={period} onValueChange={(v) => setPeriod(v as GroupPeriod)}>
            <SelectTrigger className="w-[190px]" aria-label="Período"><SelectValue /></SelectTrigger>
            <SelectContent>
              {GROUP_PERIODS.map((p) => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}
            </SelectContent>
          </Select>

          {result.internal.invoices > 0 && (
            <div className="flex items-center gap-2 rounded-md border px-3 py-1.5">
              <Switch id="excluir-internas" checked={excludeInternal} onCheckedChange={setExcludeInternal} />
              <Label htmlFor="excluir-internas" className="cursor-pointer text-sm font-normal">
                Excluir faturação entre empresas do grupo ({formatCurrency(result.internal.net)})
              </Label>
            </div>
          )}
        </div>

        {selectionLoaded && selectedIds.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Building2 className="mx-auto mb-2 h-10 w-10 opacity-50" />
              <p className="text-sm font-medium">Escolha os workspaces a incluir</p>
              <Button className="mt-3" onClick={() => setPickerOpen(true)}>Escolher workspaces</Button>
            </CardContent>
          </Card>
        ) : isError ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-destructive">
              Não foi possível carregar a faturação. {(error as Error | null)?.message}
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Totais */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {loading ? (
                [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[84px] rounded-lg" />)
              ) : (
                <>
                  <Kpi icon={Wallet} label={`Faturado sem IVA · ${periodLabel}`} value={formatCurrency(result.totals.net)} hint={`${formatNumber(result.totals.invoices)} documentos`} />
                  <Kpi icon={HandCoins} label="Recebido (com IVA)" value={formatCurrency(result.totals.received)} />
                  <Kpi icon={Receipt} label="Por receber (com IVA)" value={formatCurrency(result.totals.outstanding)} />
                  <Kpi icon={Users} label="Clientes com faturação" value={formatNumber(result.totals.clients)} hint="unificados por NIF ou email" />
                </>
              )}
            </div>

            {result.duplicates.copies > 0 && !loading && (
              <p className="rounded-md border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-700 dark:text-blue-300">
                {formatNumber(result.duplicates.copies)} {result.duplicates.copies === 1 ? "fatura existe" : "faturas existem"} em mais de um workspace
                ({result.duplicates.pairs.join("; ")}) e {result.duplicates.copies === 1 ? "foi contada" : "foram contadas"} uma só vez.
                Valor que estaria duplicado: {formatCurrency(result.duplicates.net)} sem IVA.
              </p>
            )}

            {(data?.truncated || result.otherCurrencyInvoices > 0) && !loading && (
              <p className="rounded-md border border-yellow-500/30 bg-yellow-500/10 px-3 py-2 text-xs text-yellow-700 dark:text-yellow-400">
                {data?.truncated && "Há mais faturas do que as que foi possível ler: os totais estão incompletos. Escolha um período mais curto. "}
                {result.otherCurrencyInvoices > 0 && `${result.otherCurrencyInvoices} faturas noutra moeda não entram nas somas.`}
              </p>
            )}

            {/* Por workspace */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Por workspace</CardTitle>
                <CardDescription>Faturado sem IVA; recebido e por receber com IVA.</CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                {loading ? <Skeleton className="h-40 w-full" /> : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Workspace</TableHead>
                        <TableHead className="text-right">Faturado</TableHead>
                        <TableHead className="w-[140px]">Peso</TableHead>
                        <TableHead className="text-right">Recebido</TableHead>
                        <TableHead className="text-right">Por receber</TableHead>
                        <TableHead className="text-right">Faturas</TableHead>
                        <TableHead className="text-right">Clientes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.byWorkspace.map((w) => (
                        <TableRow key={w.workspaceId}>
                          <TableCell className="font-medium">{w.name}</TableCell>
                          <TableCell className="text-right tabular-nums">{formatCurrency(w.net)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Progress value={Math.max(0, Math.min(100, w.share * 100))} className="h-1.5" />
                              <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{Math.round(w.share * 100)}%</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{formatCurrency(w.received)}</TableCell>
                          <TableCell className="text-right tabular-nums">{formatCurrency(w.outstanding)}</TableCell>
                          <TableCell className="text-right tabular-nums">{formatNumber(w.invoices)}</TableCell>
                          <TableCell className="text-right tabular-nums">{formatNumber(w.clients)}</TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="font-semibold">
                        <TableCell>Total do grupo</TableCell>
                        <TableCell className="text-right tabular-nums">{formatCurrency(result.totals.net)}</TableCell>
                        <TableCell />
                        <TableCell className="text-right tabular-nums">{formatCurrency(result.totals.received)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatCurrency(result.totals.outstanding)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatNumber(result.totals.invoices)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatNumber(result.totals.clients)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {/* Por mês */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Vendas por mês</CardTitle>
                <CardDescription>Faturado sem IVA, por mês de emissão.</CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                {loading ? <Skeleton className="h-40 w-full" /> : result.byMonth.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">Sem faturação neste período.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Mês</TableHead>
                        {result.byWorkspace.map((w) => <TableHead key={w.workspaceId} className="text-right">{w.name}</TableHead>)}
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.byMonth.slice(0, 24).map((m) => (
                        <TableRow key={m.month}>
                          <TableCell className="whitespace-nowrap font-medium">{monthLabel(m.month)}</TableCell>
                          {result.byWorkspace.map((w) => (
                            <TableCell key={w.workspaceId} className="text-right tabular-nums text-muted-foreground">
                              {m.byWorkspace[w.workspaceId] ? formatCurrency(m.byWorkspace[w.workspaceId]!) : "—"}
                            </TableCell>
                          ))}
                          <TableCell className="text-right font-medium tabular-nums">{formatCurrency(m.net)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {/* Clientes */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">Clientes do grupo</CardTitle>
                    <CardDescription>Uma linha por cliente, com os workspaces onde compra.</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        value={clientSearch}
                        onChange={(e) => { setClientSearch(e.target.value); setClientLimit(CLIENTS_PAGE); }}
                        placeholder="Nome, NIF ou email"
                        className="w-56 pl-8"
                        aria-label="Procurar cliente"
                      />
                    </div>
                    <Button variant="outline" size="sm" className="gap-1" onClick={exportCsv} disabled={loading || filteredClients.length === 0}>
                      <Download className="h-4 w-4" />
                      CSV
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                {loading ? <Skeleton className="h-60 w-full" /> : filteredClients.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    {clientSearch ? "Nenhum cliente corresponde à pesquisa." : "Sem clientes com faturação neste período."}
                  </p>
                ) : (
                  <>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Cliente</TableHead>
                          <TableHead>Workspaces</TableHead>
                          <TableHead className="text-right">Faturado</TableHead>
                          <TableHead className="text-right">Por receber</TableHead>
                          <TableHead className="text-right">Faturas</TableHead>
                          <TableHead className="text-right">Última fatura</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredClients.slice(0, clientLimit).map((c) => (
                          <TableRow key={c.key}>
                            <TableCell>
                              <p className="font-medium">{c.name}</p>
                              <p className="text-xs text-muted-foreground">{[c.taxId, c.email].filter(Boolean).join(" · ") || "sem NIF nem email"}</p>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {c.workspaces.map((w) => (
                                  <Badge key={w.workspaceId} variant="outline" className="text-[10px]" title={formatCurrency(w.net)}>{w.name}</Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell className="text-right tabular-nums">{formatCurrency(c.net)}</TableCell>
                            <TableCell className="text-right tabular-nums">{c.outstanding > 0.005 ? formatCurrency(c.outstanding) : "—"}</TableCell>
                            <TableCell className="text-right tabular-nums">{formatNumber(c.invoices)}</TableCell>
                            <TableCell className="whitespace-nowrap text-right tabular-nums">{dateLabel(c.lastInvoiceDate)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                      <span>A mostrar {Math.min(clientLimit, filteredClients.length)} de {formatNumber(filteredClients.length)} clientes</span>
                      {filteredClients.length > clientLimit && (
                        <Button variant="ghost" size="sm" onClick={() => setClientLimit((n) => n + CLIENTS_PAGE)}>Mostrar mais</Button>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
