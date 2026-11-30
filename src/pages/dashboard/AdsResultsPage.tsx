import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Euro, Facebook, Loader2, Megaphone, Plus, RefreshCw, Target, Trash2, TrendingUp, Unplug, Users } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { formatMinutes } from "@/hooks/useLeadResponse";
import {
  ADS_PERIOD_LABELS,
  type AdsPeriod,
  adsPeriodRange,
  adsTotals,
  formatEur,
  formatPct,
  monthKey,
  monthLabel,
  parseEurInput,
  shiftMonth,
} from "@/lib/ads/adsResults";
import { type AdsLeadRow, useAdSpend, useAdsResults, useAdsResultsLeads, useDeleteAdSpend, useSaveAdSpend } from "@/hooks/useAdsResults";
import { startMetaAdsLogin, useMetaAdAccounts, useMetaAdAccountsAction, useMetaAdsOAuth } from "@/hooks/useMetaAdAccounts";

function Kpi({ icon: Icon, label, value, hint }: { icon: React.ElementType; label: string; value: string; hint?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Icon className="h-4 w-4" />
          {label}
        </div>
        <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

const TEMP_STYLE: Record<string, string> = {
  quente: "bg-red-500/10 text-red-600 border-red-500/20",
  morna: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  fria: "bg-sky-500/10 text-sky-600 border-sky-500/20",
};

function leadStage(lead: AdsLeadRow): { label: string; tone: string } {
  if (lead.opportunity === "ganha") return { label: "Ganha", tone: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" };
  if (lead.opportunity === "em_negociacao") return { label: "Em negociação", tone: "bg-violet-500/10 text-violet-700 border-violet-500/20" };
  if (lead.opportunity === "perdida" || lead.status === "lost") return { label: "Perdida", tone: "bg-muted text-muted-foreground" };
  if (lead.awaiting_open) return { label: "Nova · por abrir", tone: "bg-red-500/10 text-red-600 border-red-500/20" };
  if (!lead.first_contacted_at) return { label: "Sem contacto", tone: "bg-amber-500/10 text-amber-700 border-amber-500/20" };
  return { label: "Contactada", tone: "bg-sky-500/10 text-sky-700 border-sky-500/20" };
}

function LeadsSheet({ label, from, to, onClose }: { label: string | null; from: string; to: string; onClose: () => void }) {
  const { data: leads = [], isLoading } = useAdsResultsLeads(label, from, to);
  return (
    <Sheet open={!!label} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{label}</SheetTitle>
          <SheetDescription>Leads desta formação/campanha no período e o estado de cada uma.</SheetDescription>
        </SheetHeader>
        <div className="mt-4 space-y-2">
          {isLoading && <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />}
          {!isLoading && leads.length === 0 && <p className="text-sm text-muted-foreground">Sem leads neste período.</p>}
          {leads.map((lead) => {
            const stage = leadStage(lead);
            return (
              <Link key={lead.id} to={`/dashboard/leads/${lead.id}`} className="block rounded-lg border p-3 transition-colors hover:bg-muted/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{lead.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {new Date(lead.created_at).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon", dateStyle: "short", timeStyle: "short" })}
                      {lead.origin_ad ? ` · anúncio «${lead.origin_ad}»` : ""}
                      {lead.origin_platform ? ` · ${lead.origin_platform}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge variant="outline" className={stage.tone}>{stage.label}</Badge>
                    {lead.temperature && <Badge variant="outline" className={TEMP_STYLE[lead.temperature]}>{lead.temperature}</Badge>}
                  </div>
                </div>
                {lead.revenue != null && lead.revenue !== 0 && (
                  <p className="mt-1 text-xs text-emerald-700">Faturado: {formatEur(lead.revenue)}</p>
                )}
              </Link>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function SpendCard({ labels, canEdit }: { labels: string[]; canEdit: boolean }) {
  const [month, setMonth] = useState(monthKey());
  const { data: entries = [], isLoading } = useAdSpend(month);
  const save = useSaveAdSpend();
  const remove = useDeleteAdSpend();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [newLabel, setNewLabel] = useState("");
  const [newAmount, setNewAmount] = useState("");

  useEffect(() => setDrafts({}), [month]);

  const rows = useMemo(() => {
    const byLabel = new Map(entries.map((entry) => [entry.label.toLowerCase(), entry]));
    const names = [...new Set([...entries.map((entry) => entry.label), ...labels])];
    return names.map((name) => ({ name, entry: byLabel.get(name.toLowerCase()) ?? null }));
  }, [entries, labels]);

  const commit = async (label: string, text: string) => {
    const amount = parseEurInput(text);
    if (amount === null) {
      toast.error("Valor inválido. Escreva, por exemplo, 300 ou 1.250,50.");
      return;
    }
    try {
      await save.mutateAsync({ month, label, amount });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[label];
        return next;
      });
      toast.success(`Investimento guardado: ${label} · ${formatEur(amount)}`);
    } catch (error) {
      toast.error((error as Error).message || "Não foi possível guardar.");
    }
  };

  const total = entries.reduce((acc, entry) => acc + entry.amount, 0);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Euro className="h-4 w-4" />
            Outros gastos (escritos à mão)
          </CardTitle>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mês anterior">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[9rem] text-center text-sm font-medium capitalize">{monthLabel(month)}</span>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Mês seguinte">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Para gastos que o FastCRM não lê sozinho (outras redes, criativos, agência) ou contas da Meta ainda por ligar. Somam
          ao investimento automático; não repita aqui o que já entra da Meta. Total do mês: <strong>{formatEur(total)}</strong>.
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        {rows.map(({ name, entry }) => {
          const draft = drafts[name];
          const value = draft ?? (entry ? String(entry.amount).replace(".", ",") : "");
          return (
            <div key={name} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm" title={name}>{name}</span>
              <div className="relative w-32">
                <Input
                  inputMode="decimal"
                  className="pr-6 text-right tabular-nums"
                  placeholder="0"
                  value={value}
                  disabled={!canEdit}
                  onChange={(event) => setDrafts((prev) => ({ ...prev, [name]: event.target.value }))}
                  onBlur={() => draft !== undefined && draft.trim() !== "" && void commit(name, draft)}
                  onKeyDown={(event) => event.key === "Enter" && draft !== undefined && void commit(name, draft)}
                />
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">€</span>
              </div>
              {entry && canEdit ? (
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove.mutate(entry.id)} aria-label={`Apagar investimento de ${name}`}>
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              ) : (
                <span className="w-8" />
              )}
            </div>
          );
        })}
        {canEdit ? (
          <div className="flex items-center gap-2 border-t pt-3">
            <Input className="flex-1" placeholder="Outra formação ou campanha" value={newLabel} onChange={(event) => setNewLabel(event.target.value)} />
            <Input className="w-32 text-right" inputMode="decimal" placeholder="Valor €" value={newAmount} onChange={(event) => setNewAmount(event.target.value)} />
            <Button
              size="icon"
              className="h-9 w-9"
              disabled={!newLabel.trim() || !newAmount.trim() || save.isPending}
              onClick={async () => {
                await commit(newLabel.trim(), newAmount);
                setNewLabel("");
                setNewAmount("");
              }}
              aria-label="Adicionar investimento"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Só gestores do workspace podem alterar o investimento.</p>
        )}
      </CardContent>
    </Card>
  );
}

function AutoSpendCard({ canEdit }: { canEdit: boolean }) {
  const { currentWorkspace } = useWorkspace();
  const { data: accounts = [], isLoading } = useMetaAdAccounts();
  const { data: adsLogin } = useMetaAdsOAuth();
  const actions = useMetaAdAccountsAction();
  const lastSync = accounts.map((account) => account.last_synced_at).filter(Boolean).sort().pop() ?? null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Facebook className="h-4 w-4 text-[#1877F2]" />
            Investimento automático (Meta Ads)
          </CardTitle>
          {accounts.length > 0 && canEdit && (
            <Button
              variant="outline"
              size="sm"
              disabled={actions.sync.isPending}
              onClick={() =>
                actions.sync.mutateAsync()
                  .then((result) => result.failed ? toast.error("Uma das contas não respondeu. Veja a mensagem na conta.") : toast.success("Investimento atualizado."))
                  .catch((error) => toast.error((error as Error).message))
              }
            >
              {actions.sync.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              Atualizar agora
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {accounts.length
            ? `O gasto e as leads de cada campanha entram sozinhos de hora a hora${lastSync ? ` (última leitura: ${new Date(lastSync).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon", dateStyle: "short", timeStyle: "short" })})` : ""}. A formação vem do nome da campanha.`
            : "Ligue a conta de anúncios para o investimento entrar sozinho, sem escrever valores."}
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        {accounts.map((account) => (
          <div key={account.ad_account_id} className="flex items-center justify-between gap-2 rounded-md border p-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{account.name ?? `act_${account.ad_account_id}`}</p>
              <p className={`text-xs ${account.last_error ? "text-destructive" : "text-muted-foreground"}`}>
                {account.last_error ?? `act_${account.ad_account_id}${account.currency ? ` · ${account.currency}` : ""}`}
              </p>
            </div>
            {canEdit && (
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Desligar conta de anúncios"
                onClick={() => actions.disconnect.mutate(account.ad_account_id)}>
                <Unplug className="h-4 w-4 text-muted-foreground" />
              </Button>
            )}
          </div>
        ))}
        {canEdit && (
          <Button
            variant={accounts.length ? "ghost" : "default"}
            size="sm"
            disabled={!adsLogin?.oauth || !currentWorkspace}
            onClick={() => adsLogin?.oauth && currentWorkspace && startMetaAdsLogin(adsLogin.oauth, currentWorkspace.id)}
          >
            <Facebook className="mr-2 h-4 w-4" />
            {accounts.length ? "Ligar outra conta de anúncios" : "Ligar conta de anúncios"}
          </Button>
        )}
        {canEdit && (
          <p className="text-xs text-muted-foreground">
            Abre o Facebook só para autorizar a leitura dos anúncios (não mexe nas Páginas nem nos leads). No fim, escolha as contas desta organização.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdsResultsPage() {
  const { currentWorkspace, isSuperAdmin } = useWorkspace();
  const canEdit = isSuperAdmin || ["owner", "admin", "manager"].includes(String(currentWorkspace?.role ?? ""));
  const [period, setPeriod] = useState<AdsPeriod>("this_month");
  const { from, to } = useMemo(() => adsPeriodRange(period), [period]);
  const { data: rows = [], isLoading, error } = useAdsResults(from, to);
  const totals = useMemo(() => adsTotals(rows), [rows]);
  const [openLabel, setOpenLabel] = useState<string | null>(null);
  const labels = useMemo(() => rows.filter((row) => row.leads > 0).map((row) => row.label), [rows]);

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <PageBreadcrumbs items={[{ label: "CRM", href: "/dashboard/crm" }, { label: "Leads", href: "/dashboard/leads" }, { label: "Anúncios" }]} />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold">
              <Megaphone className="h-6 w-6 text-primary" />
              Anúncios: investimento e resultados
            </h1>
            <p className="text-sm text-muted-foreground">
              Quanto investiu, quantas leads vieram de cada formação/campanha e em que ponto está cada uma.
            </p>
          </div>
          <Tabs value={period} onValueChange={(value) => setPeriod(value as AdsPeriod)}>
            <TabsList>
              {(Object.keys(ADS_PERIOD_LABELS) as AdsPeriod[]).map((key) => (
                <TabsTrigger key={key} value={key}>{ADS_PERIOD_LABELS[key]}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          <Kpi icon={Euro} label="Investido" value={formatEur(totals.spend)} />
          <Kpi icon={Users} label="Leads" value={String(totals.leads)} hint={`${formatPct(totals.contacted, totals.leads)} contactadas`} />
          <Kpi icon={Target} label="Custo por lead" value={formatEur(totals.costPerLead)} />
          <Kpi icon={TrendingUp} label="Vendas ganhas" value={String(totals.won)} hint={`Custo por venda ${formatEur(totals.costPerSale)}`} />
          <Kpi icon={Euro} label="Receita faturada" value={formatEur(totals.revenue)} />
          <Kpi icon={TrendingUp} label="Retorno" value={totals.roas == null ? "—" : `${totals.roas.toLocaleString("pt-PT")}×`} hint="receita ÷ investimento" />
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Por formação / campanha</CardTitle>
            <p className="text-xs text-muted-foreground">
              Carregue numa linha para ver as leads e o estado de cada uma. A temperatura vem do Cliente 360 (quando ativo).
            </p>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            {error ? (
              <p className="p-4 text-sm text-destructive">Não foi possível carregar os resultados. {(error as Error).message}</p>
            ) : isLoading ? (
              <Loader2 className="m-6 h-5 w-5 animate-spin text-muted-foreground" />
            ) : rows.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                Ainda não há leads com campanha neste período. A origem é gravada nas leads dos anúncios que entram a partir de agora.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Formação / campanha</TableHead>
                    <TableHead className="text-right">Investido</TableHead>
                    <TableHead className="text-right">Leads</TableHead>
                    <TableHead className="text-right">Custo/lead</TableHead>
                    <TableHead className="text-right">Contactadas</TableHead>
                    <TableHead className="text-right">Resposta</TableHead>
                    <TableHead>Quentes · mornas · frias</TableHead>
                    <TableHead className="text-right">Negociação</TableHead>
                    <TableHead className="text-right">Ganhas</TableHead>
                    <TableHead className="text-right">Receita</TableHead>
                    <TableHead className="text-right">Retorno</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.label} className="cursor-pointer" onClick={() => row.leads > 0 && setOpenLabel(row.label)}>
                      <TableCell className="max-w-[16rem]">
                        <p className="truncate font-medium" title={row.label}>{row.label}</p>
                        {row.waiting_24h > 0 && (
                          <p className="text-xs text-destructive">{row.waiting_24h} sem contacto há mais de 24 h</p>
                        )}
                        {row.unopened > 0 && <p className="text-xs text-red-600">{row.unopened} por abrir</p>}
                      </TableCell>
                      <TableCell className="text-right tabular-nums" title={row.spend_manual > 0 ? `Meta ${formatEur(row.spend_auto)} + outros ${formatEur(row.spend_manual)}` : undefined}>
                        {row.spend > 0 ? formatEur(row.spend) : "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums" title={row.meta_leads ? `A Meta conta ${row.meta_leads} leads` : undefined}>
                        {row.leads}
                        {row.meta_leads > row.leads && <span className="block text-[10px] text-amber-600">Meta: {row.meta_leads}</span>}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatEur(row.cost_per_lead)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatPct(row.contacted, row.leads)}</TableCell>
                      <TableCell className="text-right tabular-nums">{row.median_response_min == null ? "—" : formatMinutes(row.median_response_min)}</TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        <span className="text-red-600">{row.hot}</span> · <span className="text-amber-600">{row.warm}</span> · <span className="text-sky-600">{row.cold}</span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{row.negotiating}</TableCell>
                      <TableCell className="text-right tabular-nums">{row.won}</TableCell>
                      <TableCell className="text-right tabular-nums">{row.revenue ? formatEur(row.revenue) : "—"}</TableCell>
                      <TableCell className="text-right tabular-nums">{row.roas == null ? "—" : `${row.roas.toLocaleString("pt-PT")}×`}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <AutoSpendCard canEdit={canEdit} />
          <SpendCard labels={labels} canEdit={canEdit} />
        </div>
      </div>
      <LeadsSheet label={openLabel} from={from} to={to} onClose={() => setOpenLabel(null)} />
    </DashboardLayout>
  );
}

