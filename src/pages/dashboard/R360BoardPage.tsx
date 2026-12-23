import { useMemo, useState } from "react";
import { Link } from "@/lib/router-compat";
import { ArrowDownRight, ArrowUpRight, Gauge, Loader2, Search } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { R360SharingDialog } from "@/components/r360/R360SharingDialog";
import { R360ModelDialog } from "@/components/r360/R360ModelDialog";
import { cn } from "@/lib/utils";
import {
  STATE_TONE, compareForBoard, entityHref, isPerson, stateLabel, trendLabel,
  type R360EntityType, type R360State,
} from "@/lib/r360/model";
import { useR360AlertAction, useR360Alerts, useR360Board, useR360DoAction, useR360Enabled, useR360TeamVisible } from "@/hooks/useR360";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceModules } from "@/hooks/useWorkspaceModules";

const STATES: R360State[] = ["risco", "atencao", "saudavel", "sem_dados"];

export default function R360BoardPage() {
  const enabled = useR360Enabled();
  const { isLoading: modulesLoading } = useWorkspaceModules();
  const [type, setType] = useState<R360EntityType>("company");
  const [mineOnly, setMineOnly] = useState(false);
  const { user } = useAuth();
  const tab = isPerson(type) ? "team" : type;
  const team = useR360TeamVisible();
  const { currentWorkspace } = useWorkspace();
  const isAdmin = currentWorkspace?.role === "owner" || currentWorkspace?.role === "admin";
  const [state, setState] = useState<R360State | "todos">("todos");
  const [q, setQ] = useState("");
  const { data: board, isLoading } = useR360Board(type);
  const rows = useMemo(() => board?.rows ?? [], [board]);
  const { data: alerts = [] } = useR360Alerts({ type });
  const alertAction = useR360AlertAction();
  const doAction = useR360DoAction();

  const counts = board?.counts ?? { risco: 0, atencao: 0, saudavel: 0, sem_dados: 0 };

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows
      .filter((r) => state === "todos" || r.state === state)
      .filter((r) => !mineOnly || isPerson(type) || r.assigned_to === user?.id)
      .filter((r) => !term || r.name.toLowerCase().includes(term))
      .sort(compareForBoard)
      .slice(0, 200);
  }, [rows, state, q, mineOnly, type, user?.id]);

  const nameOf = useMemo(() => new Map(rows.map((r) => [r.entity_id, r.name])), [rows]);

  if (!enabled && !modulesLoading) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-xl p-6">
          <Card><CardContent className="space-y-3 p-6">
            <h1 className="text-lg font-semibold">Cliente 360º</h1>
            <p className="text-sm text-muted-foreground">Este módulo não está ativo nesta organização. Ative-o no Marketplace para ver a avaliação de cada cliente, contacto e lead.</p>
            <Button asChild><Link to="/dashboard/marketplace">Abrir o Marketplace</Link></Button>
          </CardContent></Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-semibold"><Gauge className="h-5 w-5" /> Cliente 360º</h1>
            <p className="text-sm text-muted-foreground">Clientes, contactos e leads: quem precisa de atenção hoje, porquê, e o que fazer.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
          <R360ModelDialog type={type} />
          <R360SharingDialog />
          <Tabs value={tab} onValueChange={(v) => { setType(v === "team" ? "seller" : (v as R360EntityType)); setState("todos"); }}>
            <TabsList>
              <TabsTrigger value="company">Clientes (empresas)</TabsTrigger>
              <TabsTrigger value="contact">Contactos</TabsTrigger>
              <TabsTrigger value="lead">Leads</TabsTrigger>
              <TabsTrigger value="team">Equipa</TabsTrigger>
            </TabsList>
          </Tabs>
          </div>
        </header>

        {isPerson(type) ? (
          <div className="space-y-2">
            <Tabs value={type} onValueChange={(v) => { setType(v as R360EntityType); setState("todos"); }}>
              <TabsList>
                <TabsTrigger value="seller">Vendedores</TabsTrigger>
                <TabsTrigger value="manager">Gestores de conta</TabsTrigger>
              </TabsList>
            </Tabs>
            <p className="text-xs text-muted-foreground">
              {type === "seller"
                ? "Cada vendedor é avaliado pelos clientes que lhe estão atribuídos: faturação, pipeline, clientes ativos, interação e rapidez."
                : "Cada gestor de conta é avaliado pela carteira de empresas de que é responsável: saúde, retenção, crescimento, acompanhamento e reação aos alertas."}
              {" "}Cada pessoa vê sempre a sua própria avaliação; a equipa só é visível para quem a gere. Ausências aprovadas no RH (5 ou mais dias no último mês) suspendem os indicadores de atividade. Esta avaliação serve para orientar e apoiar; antes de a usar em prémios ou decisões de carreira, comunique-a à equipa e valide-a juridicamente.
            </p>
            {isAdmin && (
              <div className="flex items-center gap-2">
                <Switch id="r360-team" checked={team.visible} disabled={team.save.isPending} onCheckedChange={(v) => team.save.mutate(v)} />
                <Label htmlFor="r360-team" className="text-sm">Gestores veem a avaliação dos colegas</Label>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Switch id="r360-mine" checked={mineOnly} onCheckedChange={setMineOnly} />
            <Label htmlFor="r360-mine" className="text-sm">Só os meus</Label>
          </div>
        )}

        {/* Resumo por estado — clicar filtra */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STATES.map((s) => (
            <button key={s} type="button" onClick={() => setState(state === s ? "todos" : s)} aria-pressed={state === s}
              className={cn("rounded-lg border p-3 text-left transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                state === s ? "ring-2 ring-primary" : "hover:bg-muted/50", STATE_TONE[s].bg)}>
              <p className={cn("text-2xl font-semibold tabular-nums", STATE_TONE[s].text)}>{counts[s]}</p>
              <p className="text-xs text-muted-foreground">{stateLabel(type, s)}</p>
            </button>
          ))}
        </div>

        {/* Alertas com memória */}
        {alerts.length > 0 && !isPerson(type) && (
          <section aria-labelledby="r360-alerts" className="space-y-2">
            <h2 id="r360-alerts" className="text-sm font-semibold">Alertas por tratar ({alerts.length})</h2>
            <ul className="divide-y rounded-lg border">
              {alerts.slice(0, 10).map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <Link to={entityHref(a.entity_type, a.entity_id)} className="text-sm font-medium hover:underline">{a.title}</Link>
                    <p className="truncate text-xs text-muted-foreground">{a.message}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={alertAction.isPending} onClick={() => alertAction.mutate({ id: a.id, action: "adiar7" })}>Adiar 7 dias</Button>
                    <Button size="sm" variant="outline" disabled={alertAction.isPending} onClick={() => alertAction.mutate({ id: a.id, action: "tratado" })}>Já tratei</Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="r360-list" className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="r360-list" className="text-sm font-semibold">
              {state === "todos"
                ? ({ company: "Todos os clientes", contact: "Todos os contactos", lead: "Todas as leads", seller: "Todos os vendedores", manager: "Todos os gestores de conta" } as const)[type]
                : stateLabel(type, state)}
              <span className="ml-1 font-normal text-muted-foreground">· piores primeiro</span>
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar pelo nome" className="pl-8" aria-label="Procurar pelo nome" />
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> A carregar…</div>
          ) : visible.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              {rows.length > 0
                ? "Nada com este filtro."
                : type === "seller"
                  ? "Não há vendedores com clientes atribuídos. Os vendedores registam-se em Gestores e atribuem-se aos clientes no campo «Vendedor»."
                  : type === "manager"
                    ? "Nenhum utilizador é ainda responsável por empresas. Atribua um gestor às empresas para ver a avaliação da carteira."
                    : "As avaliações estão a ser calculadas. Volte daqui a alguns minutos."}
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {visible.map((r) => {
                const tone = STATE_TONE[r.state];
                const trend = trendLabel(r.trend_30d);
                return (
                  <li key={r.entity_id} className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap">
                    <span className={cn("w-10 shrink-0 text-center text-lg font-semibold tabular-nums", tone.text)}>{r.state === "sem_dados" ? "—" : r.score ?? "—"}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={entityHref(r.entity_type, r.entity_id)} className="truncate font-medium hover:underline">{nameOf.get(r.entity_id)}</Link>
                        <Badge variant="outline" className={cn("border-current text-[11px]", tone.text)}>{stateLabel(type, r.state)}</Badge>
                        {trend && (
                          <span className={cn("inline-flex items-center text-xs", (r.trend_30d ?? 0) < 0 ? STATE_TONE.risco.text : "text-muted-foreground")}>
                            {(r.trend_30d ?? 0) < 0 ? <ArrowDownRight className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}{trend}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{r.verdict}</p>
                    </div>
                    {r.next_action && r.state !== "saudavel" && !isPerson(type) && (
                      <Button size="sm" variant="outline" className="shrink-0" disabled={doAction.isPending}
                        onClick={() => doAction.mutate({ type: r.entity_type, id: r.entity_id, name: r.name, action: r.next_action! })}>
                        {r.next_action.label}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {(visible.length === 200 || (state === "sem_dados" && counts.sem_dados > 200)) && (
            <p className="text-xs text-muted-foreground">A mostrar os primeiros 200. Use a pesquisa ou os filtros para encontrar os restantes.</p>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
