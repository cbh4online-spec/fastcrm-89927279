import { useEffect, useState } from "react";
import { Activity, AlertTriangle, Loader2, PauseCircle, PlayCircle, RefreshCw, Settings2, ShieldAlert, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  usePauseWhatsAppSends, useRaiseWhatsAppRamp, useResumeWhatsAppSends, useUpdateWhatsAppSendLimits, useWhatsAppSendHealth,
} from "@/hooks/useWhatsAppSendControl";
import {
  effectiveNewLimit, formatLisbon, isRiskyNewLimit, rampInfo, restrictionAlreadyRecorded, LIMIT_RANGES, PAUSE_DURATIONS, pauseSummary, pauseUntil, RECOVERY_STEPS, responseRate,
  SEND_CONTROL_ENFORCED, validateLimits, type PauseDuration, type SendHealthOk,
} from "@/lib/whatsapp/sendControl";

const RESTRICTED_REASON = "O número foi restringido pelo WhatsApp";

function Metric({ label, value, hint }: { label: string; value: string; hint?: string | undefined }) {
  return (
    <div className="rounded-lg border p-3 min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums break-words">{value}</dd>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground break-words">{hint}</p>}
    </div>
  );
}

/** Painel «Saúde do número»: tudo o que mostra vem do servidor; sem leitura, diz que não conseguiu ler. */
export function WhatsAppNumberHealthPanel() {
  const { data, isLoading, isError, refetch, isFetching } = useWhatsAppSendHealth();
  const [pauseOpen, setPauseOpen] = useState(false);
  const [restrictedOpen, setRestrictedOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [limitsOpen, setLimitsOpen] = useState(false);
  const resume = useResumeWhatsAppSends();
  const raise = useRaiseWhatsAppRamp();
  const [raiseOpen, setRaiseOpen] = useState(false);

  if (isLoading) {
    return (
      <Card aria-busy="true" aria-label="Saúde do número, a carregar">
        <CardHeader><Skeleton className="h-5 w-40" /><Skeleton className="h-4 w-64" /></CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-20" />)}
        </CardContent>
      </Card>
    );
  }
  if (isError || !data) {
    return (
      <Card>
        <CardHeader><CardTitle className="text-lg">Saúde do número</CardTitle></CardHeader>
        <CardContent>
          <Alert variant="destructive" role="alert">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Não foi possível ler o estado dos envios</AlertTitle>
            <AlertDescription className="space-y-2">
              <p>Os números não são mostrados para não o induzir em erro. Isto não significa que não houve envios.</p>
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} className="gap-1.5">
                {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Tentar novamente
              </Button>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }
  if (data.state === "not_applicable") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Saúde do número</CardTitle>
          <CardDescription>Ligue um número de WhatsApp para ver os envios do dia, os limites e a pausa.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const rate = responseRate(data.started_7d, data.replied_7d);
  const pause = pauseSummary(data);
  const ramp = rampInfo(data);
  const nextNew = data.paused ? "Em pausa" : data.next_new_at ? formatLisbon(data.next_new_at) : "Agora";

  return (
    <Card>
      <CardHeader>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <CardTitle className="text-lg flex items-center gap-2"><Activity className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden /> Saúde do número</CardTitle>
            <CardDescription>
              Envios de hoje e limites deste número{data.shared_number ? ", partilhado com outro workspace: os totais incluem os dois" : ""}.
            </CardDescription>
          </div>
          <Badge variant="outline" className={data.paused ? "border-amber-500/60 bg-amber-50 text-amber-950 shrink-0" : "border-emerald-500/50 bg-emerald-50 text-emerald-900 shrink-0"}>
            {data.paused ? "Em pausa" : "A enviar"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!SEND_CONTROL_ENFORCED && (
          <Alert role="note">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Ainda em preparação</AlertTitle>
            <AlertDescription>
              Os limites e a pausa ficam guardados, mas ainda não travam os envios, e as contagens de hoje só começam quando os envios forem ligados a este controlo.
            </AlertDescription>
          </Alert>
        )}
        {pause && (
          <Alert role="status" className="border-amber-500/60 bg-amber-50 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100 [&>svg]:text-amber-700">
            <PauseCircle className="h-4 w-4" aria-hidden />
            <AlertTitle className="break-words">{pause.title}</AlertTitle>
            <AlertDescription className="break-words">{pause.detail}</AlertDescription>
          </Alert>
        )}

        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Metric label="Conversas novas hoje" value={`${data.new_used_today} de ${effectiveNewLimit(data)}`}
            hint={data.shared_number ? `${data.new_used_today_workspace} deste workspace` : undefined} />
          <Metric label="Seguimentos hoje" value={`${data.followup_used_today} de ${data.followup_daily_limit}`}
            hint={data.shared_number ? `${data.followup_used_today_workspace} deste workspace` : undefined} />
          <Metric label="Resposta (7 dias)" value={rate === null ? "Sem dados" : `${rate}%`}
            hint={rate === null ? "Nenhuma conversa iniciada por nós" : `${data.replied_7d} de ${data.started_7d} conversas iniciadas por nós`} />
          <Metric label="Pedidos para parar (7 dias)" value={String(data.optouts_7d)} />
          <Metric label="Próxima conversa nova" value={nextNew}
            hint={`Mínimo de ${Math.round(data.new_min_gap_seconds / 60)} min entre conversas novas`} />
        </dl>

        {ramp && (
          <Alert role="status">
            <TrendingUp className="h-4 w-4" aria-hidden />
            <AlertTitle>Subida gradual</AlertTitle>
            <AlertDescription className="space-y-2 break-words">
              <p>{ramp.text}</p>
              {data.can_manage && ramp.canRaise && (
                <Button size="sm" variant="outline" onClick={() => setRaiseOpen(true)} className="min-h-11 sm:min-h-9">Subir para {ramp.nextLimit} por dia</Button>
              )}
            </AlertDescription>
          </Alert>
        )}

        {data.can_manage ? (
          <div className="flex flex-wrap gap-2">
            {data.paused ? (
              <Button onClick={() => setResumeOpen(true)} className="gap-1.5 min-h-11 sm:min-h-9"><PlayCircle className="h-4 w-4" /> Retomar envios</Button>
            ) : (
              <Button variant="outline" onClick={() => setPauseOpen(true)} className="gap-1.5 min-h-11 sm:min-h-9"><PauseCircle className="h-4 w-4" /> Pausar envios</Button>
            )}
            <Button variant="outline" onClick={() => setRestrictedOpen(true)} className="gap-1.5 min-h-11 sm:min-h-9 text-destructive hover:text-destructive">
              <ShieldAlert className="h-4 w-4" /> O número foi restringido
            </Button>
            <Button variant="ghost" onClick={() => setLimitsOpen(true)} className="gap-1.5 min-h-11 sm:min-h-9"><Settings2 className="h-4 w-4" /> Editar limites</Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Só os administradores do workspace podem pausar os envios ou alterar os limites.</p>
        )}
      </CardContent>

      <PauseDialog open={pauseOpen} onOpenChange={setPauseOpen} />
      <RestrictedDialog open={restrictedOpen} onOpenChange={setRestrictedOpen} alreadyPaused={restrictionAlreadyRecorded(data)} />
      {limitsOpen && <LimitsDialog open onOpenChange={setLimitsOpen} health={data} />}
      <AlertDialog open={raiseOpen} onOpenChange={setRaiseOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Subir para {ramp?.nextLimit ?? ""} conversas novas por dia?</AlertDialogTitle>
            <AlertDialogDescription>
              O limite sobe 5 por semana depois de uma restrição. Nenhum limite garante que não há nova restrição; a subida seguinte só fica disponível daqui a uma semana.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter o limite</AlertDialogCancel>
            <AlertDialogAction disabled={raise.isPending} onClick={() => raise.mutate()}>Confirmar subida</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={resumeOpen} onOpenChange={setResumeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retomar os envios de WhatsApp?</AlertDialogTitle>
            <AlertDialogDescription>
              {data.waiting_total === 0
                ? "Não há mensagens à espera neste workspace."
                : `Há ${data.waiting_total} ${data.waiting_total === 1 ? "mensagem" : "mensagens"} à espera neste workspace, ${data.waiting_due} já com a hora passada. Saem aos poucos, dentro dos limites, e não todas de seguida.`}
              {data.shared_number ? " O número é partilhado: as mensagens à espera do outro workspace não são mostradas aqui." : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter em pausa</AlertDialogCancel>
            <AlertDialogAction disabled={resume.isPending} onClick={() => resume.mutate()}>Retomar envios</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function PauseDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [duration, setDuration] = useState<PauseDuration>("24h");
  const [blockReplies, setBlockReplies] = useState(false);
  const [reason, setReason] = useState("");
  const pause = usePauseWhatsAppSends();
  useEffect(() => { if (open) { setDuration("24h"); setBlockReplies(false); setReason(""); } }, [open]);
  const submit = async () => {
    try {
      await pause.mutateAsync({ until: pauseUntil(duration), reason: reason.trim() || "Pausa manual", blockReplies });
      onOpenChange(false);
    } catch { /* erro já mostrado */ }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Pausar envios de WhatsApp</DialogTitle>
          <DialogDescription>Conversas novas e seguimentos deixam de sair neste número. As respostas a quem escreveu nas últimas 24 horas continuam, salvo se escolher parar tudo.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Durante quanto tempo</legend>
            <RadioGroup value={duration} onValueChange={(v) => setDuration(v as PauseDuration)} className="grid grid-cols-2 gap-2">
              {PAUSE_DURATIONS.map((option) => (
                <label key={option.value} htmlFor={`wa-pause-${option.value}`} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm">
                  <RadioGroupItem id={`wa-pause-${option.value}`} value={option.value} /> {option.label}
                </label>
              ))}
            </RadioGroup>
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor="wa-pause-reason">Motivo (opcional)</Label>
            <Textarea id="wa-pause-reason" rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex.: férias da equipa" />
          </div>
          <label htmlFor="wa-pause-replies" className="flex cursor-pointer items-start gap-2 rounded-md border p-3 text-sm">
            <Checkbox id="wa-pause-replies" checked={blockReplies} onCheckedChange={(v) => setBlockReplies(v === true)} className="mt-0.5" />
            <span><span className="font-medium">Parar também as respostas</span><br /><span className="text-muted-foreground">Nenhuma mensagem sai pelo FastCRM, nem para quem acabou de escrever.</span></span>
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={pause.isPending} className="gap-1.5">
            {pause.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <PauseCircle className="h-4 w-4" />} Pausar envios
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RestrictedDialog({ open, onOpenChange, alreadyPaused }: { open: boolean; onOpenChange: (open: boolean) => void; alreadyPaused: boolean }) {
  const pause = usePauseWhatsAppSends();
  const [done, setDone] = useState(false);
  useEffect(() => { if (open) setDone(false); }, [open]);
  const confirm = async () => {
    try {
      await pause.mutateAsync({ until: pauseUntil("manual"), reason: RESTRICTED_REASON, blockReplies: false });
      setDone(true);
    } catch { /* erro já mostrado */ }
  };
  const showSteps = done || alreadyPaused;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>O número foi restringido</DialogTitle>
          <DialogDescription>
            {showSteps
              ? "Conversas novas e seguimentos estão em pausa até os retomar. Siga estes passos para recuperar o número."
              : "As conversas novas e os seguimentos ficam em pausa até os retomar. As respostas a quem escreveu nas últimas 24 horas continuam a sair."}
          </DialogDescription>
        </DialogHeader>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          {RECOVERY_STEPS.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <p className="text-xs text-muted-foreground">Nenhum limite garante que não há nova restrição.</p>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{showSteps ? "Fechar" : "Cancelar"}</Button>
          {!showSteps && (
            <Button onClick={confirm} disabled={pause.isPending} className="gap-1.5">
              {pause.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldAlert className="h-4 w-4" />} Pausar até eu retomar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LimitsDialog({ open, onOpenChange, health }: { open: boolean; onOpenChange: (open: boolean) => void; health: SendHealthOk }) {
  const [values, setValues] = useState({
    newDailyLimit: String(health.new_daily_limit),
    newMinGapMinutes: String(Math.round(health.new_min_gap_seconds / 60)),
    coldGapDays: String(health.cold_gap_days),
    followupDailyLimit: String(health.followup_daily_limit),
  });
  const update = useUpdateWhatsAppSendLimits();
  const parsed = {
    newDailyLimit: Number(values.newDailyLimit), newMinGapMinutes: Number(values.newMinGapMinutes),
    coldGapDays: Number(values.coldGapDays), followupDailyLimit: Number(values.followupDailyLimit),
  };
  const anyEmpty = Object.values(values).some((v) => v.trim() === "");
  const problem = anyEmpty ? "Preencha todos os campos." : validateLimits(parsed);
  const submit = async () => {
    if (problem) return;
    try { await update.mutateAsync(parsed); onOpenChange(false); } catch { /* erro já mostrado */ }
  };
  const field = (key: keyof typeof values, label: string, range: { min: number; max: number }, hint: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`wa-limit-${key}`}>{label}</Label>
      <Input id={`wa-limit-${key}`} type="number" inputMode="numeric" min={range.min} max={range.max} step={1} value={values[key]}
        onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} />
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Limites de envio do número</DialogTitle>
          <DialogDescription>{health.shared_number ? "Valem para todos os workspaces que usam este número." : "Valem para todos os envios deste número."}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {field("newDailyLimit", "Conversas novas por dia", LIMIT_RANGES.new_daily_limit, "Pessoas que nunca escreveram para este número.")}
          {isRiskyNewLimit(parsed.newDailyLimit) && (
            <Alert role="alert" className="border-amber-500/60 bg-amber-50 text-amber-950 [&>svg]:text-amber-700">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>Acima de 20 conversas novas por dia o risco de o WhatsApp restringir o número aumenta. Depois de uma restrição, recomece com cerca de 10.</AlertDescription>
            </Alert>
          )}
          {field("newMinGapMinutes", "Minutos entre conversas novas", LIMIT_RANGES.new_min_gap_minutes, "Intervalo mínimo entre duas conversas novas.")}
          {field("coldGapDays", "Dias entre mensagens à mesma pessoa", LIMIT_RANGES.cold_gap_days, "Para quem ainda não respondeu, seja qual for a origem da mensagem.")}
          {field("followupDailyLimit", "Seguimentos por dia", LIMIT_RANGES.followup_daily_limit, "Mensagens a quem já escreveu, há mais de 24 horas, e envios para grupos.")}
          {problem && <p className="text-sm text-destructive" role="alert">{problem}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={Boolean(problem) || update.isPending} className="gap-1.5">
            {update.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Guardar limites
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
