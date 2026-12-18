import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router-compat";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Clock, Inbox, Loader2, Shuffle, UserX } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceMembers } from "@/hooks/useWorkspaceMembers";
import { getSourceLabel } from "@/lib/leadSourceLabels";
import { formatMinutes, useLeadResponseStats, useLeadRouting, useSaveLeadRouting } from "@/hooks/useLeadResponse";

function pct(part: number, whole: number): string {
  if (!whole) return "—";
  return `${Math.round((part / whole) * 100)}%`;
}

function waitingFor(iso: string): string {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000);
  if (h < 48) return `${h} h`;
  return `${Math.floor(h / 24)} dias`;
}

function Kpi({ icon: Icon, label, value, hint, tone }: {
  icon: React.ElementType; label: string; value: string; hint?: string | undefined; tone?: "warn" | "ok" | undefined;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Icon className="h-4 w-4" />
          {label}
        </div>
        <p className={`mt-1 text-2xl font-semibold tabular-nums ${tone === "warn" ? "text-destructive" : tone === "ok" ? "text-emerald-600" : ""}`}>
          {value}
        </p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

function RoutingCard() {
  const { currentWorkspace, isSuperAdmin } = useWorkspace();
  const canEdit = isSuperAdmin || currentWorkspace?.role === "owner" || currentWorkspace?.role === "admin";
  const { data: routing, isLoading } = useLeadRouting();
  const { data: members = [] } = useWorkspaceMembers();
  const save = useSaveLeadRouting();

  const [enabled, setEnabled] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [notify, setNotify] = useState(true);

  useEffect(() => {
    setEnabled(routing?.enabled ?? false);
    setSelected(routing?.member_user_ids ?? []);
    setNotify(routing?.notify_assignee ?? true);
  }, [routing]);

  const dirty =
    enabled !== (routing?.enabled ?? false) ||
    notify !== (routing?.notify_assignee ?? true) ||
    [...selected].sort().join() !== [...(routing?.member_user_ids ?? [])].sort().join();

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Shuffle className="h-4 w-4" />
          Distribuição automática
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          As leads que pedem contacto (formulários Meta, site, landing pages, funis e agendamentos) são atribuídas
          à vez aos gestores escolhidos. Cada gestor recebe um aviso no sininho.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            <div className="flex items-center gap-2">
              <Switch id="routing-on" checked={enabled} onCheckedChange={setEnabled} disabled={!canEdit} />
              <Label htmlFor="routing-on">{enabled ? "Ligada" : "Desligada"}</Label>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium">Gestores que recebem leads</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {members.map((m) => {
                  const name = m.profile?.full_name || m.profile?.email || "Sem nome";
                  return (
                    <label key={m.user_id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={selected.includes(m.user_id)}
                        disabled={!canEdit}
                        onCheckedChange={(v) =>
                          setSelected((cur) => (v ? [...cur, m.user_id] : cur.filter((x) => x !== m.user_id)))
                        }
                      />
                      {name}
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch id="routing-notify" checked={notify} onCheckedChange={setNotify} disabled={!canEdit} />
              <Label htmlFor="routing-notify">Avisar o gestor no sininho</Label>
            </div>
            {canEdit ? (
              <Button
                size="sm"
                disabled={!dirty || save.isPending || (enabled && selected.length === 0)}
                onClick={() => save.mutate({ enabled, members: selected, notify })}
              >
                {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground">Só o dono ou um administrador pode alterar.</p>
            )}
            {enabled && selected.length === 0 && canEdit && (
              <p className="text-xs text-destructive">Escolha pelo menos um gestor.</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function LeadResponsePage() {
  const [days, setDays] = useState(30);
  const { data, isLoading, error } = useLeadResponseStats(days);

  const chart = useMemo(
    () =>
      (data?.by_day ?? []).map((d) => ({
        dia: new Date(`${d.day}T12:00:00`).toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit" }),
        "Pediram contacto": d.inbound,
        Outras: d.total - d.inbound,
      })),
    [data?.by_day],
  );

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <PageBreadcrumbs items={[{ label: "CRM", href: "/dashboard/crm" }, { label: "Leads", href: "/dashboard/leads" }, { label: "Resposta às leads" }]} />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Resposta às leads</h1>
            <p className="text-sm text-muted-foreground">
              Quanto tempo a equipa demora a contactar quem pediu contacto, e quem está à espera.
            </p>
          </div>
          <Tabs value={String(days)} onValueChange={(v) => setDays(Number(v))}>
            <TabsList>
              <TabsTrigger value="7">7 dias</TabsTrigger>
              <TabsTrigger value="30">30 dias</TabsTrigger>
              <TabsTrigger value="90">90 dias</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : error || !data ? (
          <Card><CardContent className="p-6 text-sm text-muted-foreground">Não foi possível carregar os números.</CardContent></Card>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Kpi icon={Inbox} label="Pediram contacto" value={String(data.inbound)} hint={`${data.total} leads no total`} />
              <Kpi
                icon={Clock}
                label="Tempo até ao 1.º contacto"
                value={formatMinutes(data.median_minutes)}
                hint={data.timed ? `mediana de ${data.timed} leads · ${pct(data.within_1h, data.timed)} na 1.ª hora` : "ainda sem contactos registados"}
              />
              <Kpi
                icon={AlertTriangle}
                label="Sem contacto há mais de 24 h"
                value={String(data.pending_over_24h_count)}
                hint={`${data.waiting_under_24h} à espera há menos de 24 h`}
                tone={data.pending_over_24h_count > 0 ? "warn" : "ok"}
              />
              <Kpi icon={UserX} label="Sem gestor" value={String(data.unassigned)} hint="leads que pediram contacto" tone={data.unassigned > 0 ? "warn" : undefined} />
            </div>

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Leads novas por dia</CardTitle></CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} margin={{ left: -20, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="dia" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="Pediram contacto" stackId="a" fill="hsl(var(--primary))" />
                    <Bar dataKey="Outras" stackId="a" fill="hsl(var(--muted-foreground) / 0.35)" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">À espera de contacto há mais de 24 h</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Conta como contacto: passar a lead para «Em progresso», enviar uma mensagem na conversa da lead,
                  concluir uma tarefa da lead ou registar um envio no «Contacto 1:1».
                </p>
              </CardHeader>
              <CardContent>
                {data.pending_over_24h.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Ninguém à espera. Bom trabalho.</p>
                ) : (
                  <div className="divide-y">
                    {data.pending_over_24h.map((l) => (
                      <Link key={l.id} to={`/dashboard/leads/${l.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2 hover:bg-muted/40">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{l.name || "Sem nome"}</p>
                          <p className="text-xs text-muted-foreground">{getSourceLabel(l.source)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {l.assignee_name ? (
                            <Badge variant="outline">{l.assignee_name}</Badge>
                          ) : (
                            <Badge variant="outline" className="border-destructive/40 text-destructive">Sem gestor</Badge>
                          )}
                          <span className="text-xs tabular-nums text-destructive">há {waitingFor(l.created_at)}</span>
                        </div>
                      </Link>
                    ))}
                    {data.pending_over_24h_count > data.pending_over_24h.length && (
                      <p className="pt-2 text-xs text-muted-foreground">
                        A mostrar as {data.pending_over_24h.length} mais antigas de {data.pending_over_24h_count}.
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        <RoutingCard />
      </div>
    </DashboardLayout>
  );
}
