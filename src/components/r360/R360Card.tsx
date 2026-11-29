import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, ChevronDown, ChevronRight, ClipboardCopy, Gauge, Loader2, Network, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  CONFIDENCE_LABEL, ENTITY_TITLE, STATE_TONE, buildBriefing, evidenceHref, isPerson, stateLabel, subTone, trendLabel,
  type R360Dimension, type R360EntityType, type R360Indicator, type R360Snapshot,
} from "@/lib/r360/model";
import {
  useR360AlertAction, useR360Alerts, useR360DoAction, useR360Ecosystem, useR360EcosystemOptout, useR360Enabled,
  useR360History, useR360LogView, useR360Refresh, useR360Score,
} from "@/hooks/useR360";

interface Props {
  entityType: R360EntityType;
  entityId: string;
  entityName: string;
}

/**
 * Ficha 360º — lê-se pela ordem em que se decide:
 * 1 Veredicto · 2 Porquê · 3 O que aconteceu · 4 O que fazer.
 * Não aparece se o módulo «Cliente 360º» não estiver ativo.
 */
export function R360Card({ entityType, entityId, entityName }: Props) {
  const enabled = useR360Enabled();
  const { data: score, isLoading } = useR360Score(entityType, entityId);
  const { data: history = [] } = useR360History(entityType, entityId);
  const { data: alerts = [] } = useR360Alerts({ type: entityType, id: entityId });
  const refresh = useR360Refresh();
  const doAction = useR360DoAction();
  const alertAction = useR360AlertAction();
  const [openDim, setOpenDim] = useState<string | null>(null);
  const { data: ecosystem = [] } = useR360Ecosystem(entityType, entityId);
  const optout = useR360EcosystemOptout();
  const [confirmOptout, setConfirmOptout] = useState(false);
  useR360LogView(entityType, entityId, enabled);

  if (!enabled) return null;

  const label = ENTITY_TITLE[entityType];

  if (isLoading) {
    return (
      <Card><CardContent className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> A carregar a avaliação 360º…
      </CardContent></Card>
    );
  }

  if (!score) {
    return (
      <Card><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-2 text-sm">
          <Gauge className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{label}</span>
          <span className="text-muted-foreground">Ainda sem avaliação. É calculada em poucos minutos.</span>
        </div>
        <Button size="sm" variant="outline" disabled={refresh.isPending} onClick={() => refresh.mutate({ type: entityType, id: entityId })}>
          {refresh.isPending ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1 h-3.5 w-3.5" />}
          Calcular agora
        </Button>
      </CardContent></Card>
    );
  }

  const tone = STATE_TONE[score.state];
  const trend = trendLabel(score.trend_30d);
  const openAlert = alerts[0];

  return (
    <Card className="overflow-hidden" aria-label={label}>
      {/* 1 · Veredicto */}
      <div className={cn("flex flex-wrap items-center gap-4 border-b p-4", tone.bg)}>
        <div className="flex items-baseline gap-1" aria-label={score.state === "sem_dados" ? "Sem nota: pouca informação" : `Nota ${score.score ?? "sem nota"} em 100`}>
          <span className={cn("text-4xl font-semibold tabular-nums", tone.text)}>{score.state === "sem_dados" ? "—" : score.score ?? "—"}</span>
          <span className="text-sm text-muted-foreground">/100</span>
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
            <Badge variant="outline" className={cn("border-current", tone.text)}>{stateLabel(entityType, score.state)}</Badge>
            {trend && (
              <span className={cn("inline-flex items-center text-xs", (score.trend_30d ?? 0) < 0 ? STATE_TONE.risco.text : "text-muted-foreground")}>
                {(score.trend_30d ?? 0) < 0 ? <ArrowDownRight className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}{trend}
              </span>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="cursor-help text-xs text-muted-foreground underline decoration-dotted">{CONFIDENCE_LABEL[score.confidence_level]}</span>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                {Math.round(score.confidence * 100)}% do peso da nota tem dados. Abaixo de 40% mostra «pouca informação» e não dá alertas.
              </TooltipContent>
            </Tooltip>
          </div>
          <p className="text-sm font-medium">{score.verdict}</p>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="sm" variant="outline" aria-label="Copiar briefing para a chamada ou visita"
              onClick={() => {
                void navigator.clipboard?.writeText(buildBriefing(entityType, entityName, score))
                  .then(() => toast.success("Briefing copiado"), () => toast.error("Não foi possível copiar"));
              }}>
              <ClipboardCopy className="mr-1 h-4 w-4" /> Briefing
            </Button>
          </TooltipTrigger>
          <TooltipContent>Copiar briefing (estado, porquê e próximo passo) para levar para a chamada ou visita</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="icon" variant="ghost" aria-label="Atualizar a nota agora" disabled={refresh.isPending}
              onClick={() => refresh.mutate({ type: entityType, id: entityId })}>
              {refresh.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Calculada {new Date(score.computed_at).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}. Clique para atualizar.</TooltipContent>
        </Tooltip>
      </div>

      <CardContent className="grid gap-5 p-4 lg:grid-cols-2">
        {/* 2 · Porquê */}
        <section aria-labelledby="r360-why" className="space-y-3">
          <h3 id="r360-why" className="text-sm font-semibold">Porquê</h3>
          <ul className="space-y-1.5">
            {score.dimensions.map((d) => (
              <DimensionRow key={d.key} dim={d} open={openDim === d.key} onToggle={() => setOpenDim(openDim === d.key ? null : d.key)} />
            ))}
          </ul>
          <FactorList title="O que puxa para cima" items={score.factors.up} positive />
          <FactorList title="O que puxa para baixo" items={score.factors.down} />
        </section>

        <div className="space-y-5">
          {/* 3 · O que aconteceu */}
          <section aria-labelledby="r360-history" className="space-y-2">
            <h3 id="r360-history" className="text-sm font-semibold">O que aconteceu</h3>
            <Sparkline points={history} />
            <p className="text-xs text-muted-foreground">
              Evolução da nota nos últimos 12 meses. O histórico completo de mensagens, faturas e tarefas está na linha do tempo desta ficha.
            </p>
          </section>

          {/* 4 · O que fazer */}
          <section aria-labelledby="r360-do" className="space-y-2">
            <h3 id="r360-do" className="text-sm font-semibold">O que fazer</h3>
            {score.next_action && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{score.next_action.label}</p>
                  {score.next_action.because && <p className="text-xs text-muted-foreground">Porque: {score.next_action.because.charAt(0).toLowerCase() + score.next_action.because.slice(1)}</p>}
                  {score.next_action.learned && (
                    <p className="text-xs text-muted-foreground">
                      Nesta organização, subiu a nota em {score.next_action.learned.n_up} de {score.next_action.learned.n} casos
                      {score.next_action.learned.uplift > 0 ? ` (+${score.next_action.learned.uplift} pontos em média a 30 dias)` : ""}.
                    </p>
                  )}
                </div>
                {!isPerson(entityType) && (
                  <Button size="sm" disabled={doAction.isPending}
                    onClick={() => doAction.mutate({ type: entityType, id: entityId, name: entityName, action: score.next_action! })}>
                    {doAction.isPending && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />}Criar tarefa
                  </Button>
                )}
              </div>
            )}
            {openAlert && (
              <div className={cn("flex flex-wrap items-center justify-between gap-2 rounded-md border p-3", STATE_TONE.risco.bg)} role="status">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{openAlert.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {openAlert.status === "adiado" && openAlert.snoozed_until
                      ? `Adiado até ${new Date(openAlert.snoozed_until).toLocaleDateString("pt-PT")}`
                      : `Desde ${new Date(openAlert.created_at).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={alertAction.isPending} onClick={() => alertAction.mutate({ id: openAlert.id, action: "adiar7" })}>Adiar 7 dias</Button>
                  <Button size="sm" variant="outline" disabled={alertAction.isPending} onClick={() => alertAction.mutate({ id: openAlert.id, action: "tratado" })}>Já tratei</Button>
                </div>
              </div>
            )}
          </section>

          {ecosystem.length > 0 && (
            <section aria-labelledby="r360-eco" className="space-y-2">
              <h3 id="r360-eco" className="flex items-center gap-1.5 text-sm font-semibold"><Network className="h-4 w-4" /> No ecossistema</h3>
              <ul className="space-y-1.5">
                {ecosystem.map((e) => (
                  <li key={e.organization} className="rounded-md border p-2 text-sm">
                    <span className="font-medium">{e.organization}</span>
                    <span className="text-muted-foreground"> · {e.kind === "company" ? "empresa" : "contacto"} desde {e.since}</span>
                    {e.state && (
                      <span className={cn("ml-1", STATE_TONE[e.state].text)}>
                        · {stateLabel(e.kind, e.state)}{e.trend ? `, ${e.trend}` : ""}
                      </span>
                    )}
                    {e.indicators && e.indicators.length > 0 && (
                      <p className="text-xs text-muted-foreground">{e.indicators.map((i) => `${i.label} ${i.score ?? "—"}`).join(" · ")}</p>
                    )}
                  </li>
                ))}
              </ul>
              {(entityType === "contact" || entityType === "company") && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>Partilhado por acordo entre organizações.</span>
                  {confirmOptout ? (
                    <>
                      <span>Excluir de toda a partilha?</span>
                      <Button size="sm" variant="outline" disabled={optout.isPending}
                        onClick={() => optout.mutate({ type: entityType as "contact" | "company", id: entityId }, { onSettled: () => setConfirmOptout(false) })}>Sim, excluir</Button>
                      <Button size="sm" variant="ghost" onClick={() => setConfirmOptout(false)}>Cancelar</Button>
                    </>
                  ) : (
                    <Button size="sm" variant="link" className="h-auto p-0 text-xs" onClick={() => setConfirmOptout(true)}>O titular pediu para sair</Button>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function DimensionRow({ dim, open, onToggle }: { dim: R360Dimension; open: boolean; onToggle: () => void }) {
  return (
    <li>
      <button type="button" onClick={onToggle} aria-expanded={open}
        className="flex w-full items-center gap-2 rounded px-1 py-1 text-left text-sm hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {open ? <ChevronDown className="h-3.5 w-3.5 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
        <span className="w-36 shrink-0 truncate">{dim.label}</span>
        <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <span className={cn("absolute inset-y-0 left-0 rounded-full", subTone(dim.score))} style={{ width: `${dim.score ?? 0}%` }} />
        </span>
        <span className="w-14 shrink-0 text-right tabular-nums text-muted-foreground">{dim.score ?? "sem dados"}</span>
        <span className="w-10 shrink-0 text-right text-xs text-muted-foreground">{dim.weight}%</span>
      </button>
      {open && (
        <ul className="mb-2 ml-6 mt-1 space-y-1 border-l pl-3">
          {dim.indicators.map((i) => (
            <li key={i.key} className="flex items-center justify-between gap-2 text-xs">
              <EvidenceText item={i} />
              <span className="shrink-0 tabular-nums text-muted-foreground">{i.sub ?? "—"}</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function EvidenceText({ item }: { item: R360Indicator }) {
  const href = evidenceHref(item.evidence);
  if (!href) return <span className={cn(item.sub == null && "text-muted-foreground")}>{item.text}</span>;
  return <Link to={href} className="underline decoration-dotted underline-offset-2 hover:text-primary">{item.text}</Link>;
}

function FactorList({ title, items, positive }: { title: string; items: R360Indicator[]; positive?: boolean }) {
  if (!items?.length) return null;
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <ul className="space-y-1">
        {items.map((f) => (
          <li key={f.key} className="flex items-start gap-1.5 text-sm">
            {positive
              ? <ArrowUpRight className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", STATE_TONE.saudavel.text)} aria-label="sobe" />
              : <ArrowDownRight className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", STATE_TONE.risco.text)} aria-label="desce" />}
            <EvidenceText item={f} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Sparkline({ points }: { points: R360Snapshot[] }) {
  const pts = points.filter((p) => p.score != null);
  if (pts.length < 2) {
    return <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">O histórico começa hoje; a evolução aparece a partir de amanhã.</p>;
  }
  const W = 320, H = 64, pad = 4;
  const t0 = Date.parse(pts[0].day), t1 = Date.parse(pts[pts.length - 1].day) || t0 + 1;
  const x = (d: string) => pad + ((Date.parse(d) - t0) / Math.max(1, t1 - t0)) * (W - 2 * pad);
  const y = (s: number) => H - pad - (s / 100) * (H - 2 * pad);
  const path = pts.map((p, i) => `${i ? "L" : "M"}${x(p.day).toFixed(1)} ${y(p.score!).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-16 w-full" role="img"
      aria-label={`Nota passou de ${pts[0].score} a ${last.score} desde ${new Date(pts[0].day).toLocaleDateString("pt-PT")}`}>
      <line x1={pad} x2={W - pad} y1={y(75)} y2={y(75)} className="stroke-muted-foreground/30" strokeDasharray="3 3" />
      <line x1={pad} x2={W - pad} y1={y(50)} y2={y(50)} className="stroke-muted-foreground/30" strokeDasharray="3 3" />
      <path d={path} fill="none" className="stroke-primary" strokeWidth={2} strokeLinejoin="round" />
      <circle cx={x(last.day)} cy={y(last.score!)} r={3} className="fill-primary" />
    </svg>
  );
}
