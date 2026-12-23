import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "@/lib/router-compat";
import { nanoid } from "nanoid";
import { AlertTriangle, ArrowLeft, Check, Loader2, Plus } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { sequenceDraftSchema, isSequenceAutomaticHourValid, isSequenceStepInvalid, sequenceStepHasNoMessage, sequenceHourLabel, type SequenceDraft, type SequenceStepDraft } from "@/lib/tasks/taskSequenceEditor";
import { SequenceSaveError, type TaskSequence } from "@/hooks/useTaskSequences";
import { DEFAULT_SEQUENCE_WINDOW, useTaskSequenceEditorResources } from "@/hooks/useTaskSequenceEditorResources";
import { TaskSequenceStepFields } from "./TaskSequenceStepFields";
import { TaskSequenceMessageFields } from "./TaskSequenceMessageFields";
import { TaskSequenceMessagePreview } from "./TaskSequenceMessagePreview";
import { SequenceActivationControl } from "./SequenceActivationControl";
import { SEQUENCE_CHANNEL_LABELS } from "./SequenceChannelIcon";

export type SequenceLeaveGuard = (leave: () => void, stay?: () => void) => void;
export function newSequenceStep(first = false): SequenceStepDraft {
  return { key: nanoid(), channel: "call", title_template: "", description_template: "", delay_days: first ? 0 : 2, due_time: "10:00", priority: "medium", send_mode: "manual", message_subject: "", message_body: "", whatsapp_template_name: "", whatsapp_template_language: "pt_PT" };
}
interface Props {
  initialDraft: SequenceDraft; sequence: TaskSequence | null; enrolled: number; stateDisabled: boolean;
  saving: boolean; onSave: (draft: SequenceDraft) => Promise<SequenceDraft>;
  onStateChange: (active: boolean) => void; onDraftChange: (draft: SequenceDraft) => void;
  onClose: () => void; registerGuard: (guard: SequenceLeaveGuard | null) => void;
}
export function TaskSequenceEditor({ initialDraft, sequence, enrolled, stateDisabled, saving, onSave, onStateChange, onDraftChange, onClose, registerGuard }: Props) {
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState(initialDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [cycle, setCycle] = useState(0);
  const [mobileForm, setMobileForm] = useState(Boolean(params.get("passo")));
  const [mobileTab, setMobileTab] = useState("editar");
  const [removeKey, setRemoveKey] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const resources = useTaskSequenceEditorResources();
  const window = resources.window.data ?? DEFAULT_SEQUENCE_WINDOW;
  const saved = useRef(JSON.stringify(initialDraft));
  const current = useRef(draft); current.current = draft;
  const saveFn = useRef(onSave); saveFn.current = onSave;
  const savePromise = useRef<Promise<void> | null>(null);
  const pendingLeave = useRef<{ leave: () => void; stay?: (() => void) | undefined } | null>(null);
  const mounted = useRef(true);
  const dirty = JSON.stringify(draft) !== saved.current;
  const position = Math.max(1, Number(params.get("passo")) || 1);
  const index = Math.min(position - 1, Math.max(0, draft.steps.length - 1));
  const selected = draft.steps[index];
  const latestWindow = useRef(window); latestWindow.current = window;
  const windowFailed = useRef(false); windowFailed.current = resources.window.isError || resources.window.isPending;
  const update = (next: SequenceDraft | ((previous: SequenceDraft) => SequenceDraft)) => { setSaveError(null); setErrors({}); setDraft(next); };
  useEffect(() => { onDraftChange(draft); }, [draft, onDraftChange]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const persist = useCallback((): Promise<void> => {
    if (savePromise.current) return savePromise.current;
    const candidate = current.current;
    if (JSON.stringify(candidate) === saved.current) return Promise.resolve();
    const validation = sequenceDraftSchema.safeParse(candidate);
    const found = validation.success ? {} : Object.fromEntries(validation.error.issues.map((issue) => [issue.path.join("."), issue.message]));
    for (const [i, step] of candidate.steps.entries()) if (step.send_mode === "automatic") {
      if (windowFailed.current) found[`steps.${i}.due_time`] = "Não foi possível confirmar a janela de envio.";
      else if (!isSequenceAutomaticHourValid(step.due_time, latestWindow.current.window_start, latestWindow.current.window_end)) found[`steps.${i}.due_time`] = `Esta hora está fora da janela de envio (${sequenceHourLabel(latestWindow.current.window_start)}–${sequenceHourLabel(latestWindow.current.window_end)}). Escolha uma hora dentro da janela.`;
    }
    if (Object.keys(found).length > 0) { setErrors(found); return Promise.resolve(); }
    setErrors({}); setSaveError(null);
    const job = (async () => {
      try {
        const result = await saveFn.current(candidate);
        saved.current = JSON.stringify(result);
        if (!mounted.current) return;
        setDraft((latest) => ({ ...latest, id: result.id, steps: latest.steps.map((step) => ({ ...step, id: result.steps.find((row) => row.key === step.key)?.id ?? step.id })) }));
        setSavedAt(new Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit" }).format(new Date()));
      } catch (error) {
        if (!mounted.current) return;
        if (error instanceof SequenceSaveError) setDraft((latest) => ({ ...latest, id: error.draft.id ?? latest.id, steps: latest.steps.map((step) => ({ ...step, id: error.draft.steps.find((row) => row.key === step.key)?.id ?? step.id })) }));
        setSaveError("Não foi possível guardar. Tente novamente.");
      } finally { savePromise.current = null; if (mounted.current) setCycle((value) => value + 1); }
    })();
    savePromise.current = job;
    return job;
  }, []);
  useEffect(() => {
    if (!dirty || saveError) return;
    const timer = setTimeout(() => { void persist(); }, 800);
    return () => clearTimeout(timer);
  }, [draft, dirty, saveError, cycle, persist]);
  const guard = useCallback<SequenceLeaveGuard>((leave, stay) => {
    void persist().then(() => {
      if (JSON.stringify(current.current) === saved.current) { leave(); return; }
      pendingLeave.current = { leave, stay }; setConfirmLeave(true);
    });
  }, [persist]);
  useEffect(() => { registerGuard(guard); return () => registerGuard(null); }, [registerGuard, guard]);
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    globalThis.window.addEventListener("beforeunload", handler);
    return () => globalThis.window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  const chooseStep = (stepIndex: number) => { setParams((previous) => { const next = new URLSearchParams(previous); next.set("passo", String(stepIndex + 1)); return next; }); setMobileForm(true); setMobileTab("editar"); };
  const patchStep = (key: string, patch: Partial<SequenceStepDraft>) => update((previous) => ({ ...previous, steps: previous.steps.map((step) => step.key === key ? { ...step, ...patch } : step) }));
  const move = (from: number, to: number) => {
    update((previous) => { const steps = [...previous.steps]; const [step] = steps.splice(from, 1); if (!step || to < 0 || to >= previous.steps.length) return previous; steps.splice(to, 0, step); if (steps[0]) steps[0] = { ...steps[0], delay_days: 0 }; return { ...previous, steps }; }); chooseStep(to);
  };
  const addStep = () => { const next = draft.steps.length; update({ ...draft, steps: [...draft.steps, newSequenceStep(next === 0)] }); chooseStep(next); };
  const hourError = selected?.send_mode === "automatic" && !isSequenceAutomaticHourValid(selected.due_time, window.window_start, window.window_end) ? `Esta hora está fora da janela de envio (${sequenceHourLabel(window.window_start)}–${sequenceHourLabel(window.window_end)}). Escolha uma hora dentro da janela.` : null;
  const fieldErrors = hourError ? { ...errors, [`steps.${index}.due_time`]: hourError } : errors;
  const everyDay = new Set(window.active_weekdays).size === 7;
  const daysLabel = everyDay ? "todos os dias" : window.active_weekdays.map((day) => ["", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado", "domingo"][day]).join(", ");
  return <>
    <Sheet open onOpenChange={(open) => { if (!open) guard(onClose); }}>
      <SheetContent className="w-full sm:w-full sm:max-w-[1440px] p-0 h-[100dvh] flex flex-col gap-0 [&>button]:h-11 [&>button]:w-11 [&>button]:top-2 [&>button]:right-2">
        <SheetHeader className="px-4 py-3 sm:px-6 pr-16 border-b border-border text-left shrink-0"><div className="flex flex-wrap items-center gap-3"><Button variant="ghost" className="min-h-11 px-0 gap-2" onClick={() => guard(onClose)}><ArrowLeft className="h-4 w-4" />Voltar às sequências</Button><SheetTitle className="text-base">{initialDraft.id ? "Editar sequência" : "Nova sequência"}</SheetTitle></div><SheetDescription className="sr-only">Configuração da sequência e das mensagens dos passos.</SheetDescription><div className="flex flex-col md:flex-row md:items-center gap-3"><div className="min-w-0 md:max-w-lg w-full"><label htmlFor="sequence-name" className="sr-only">Nome</label><Input id="sequence-name" className="min-h-11 font-semibold" placeholder="Nome da sequência" maxLength={80} value={draft.name} onChange={(event) => update({ ...draft, name: event.target.value })} onBlur={() => { void persist(); }} aria-invalid={Boolean(errors["name"])} />{errors["name"] && <p role="alert" className="text-xs text-destructive">{errors["name"]}</p>}</div><SequenceActivationControl sequence={{ ...(sequence ?? { is_active: false }), name: draft.name }} steps={draft.steps} enrolled={enrolled} disabled={stateDisabled || saving || dirty || !draft.id} onChange={onStateChange} /></div></SheetHeader>
        <div className="px-4 py-3 sm:px-6 border-b border-border bg-muted/40 text-sm shrink-0 space-y-1"><p>Envios automáticos: {daysLabel}, das {sequenceHourLabel(window.window_start)} às {sequenceHourLabel(window.window_end)} ({window.timezone === "Europe/Lisbon" ? "hora de Lisboa" : window.timezone}).</p><p className="text-xs text-muted-foreground">Os envios automáticos ainda não estão ligados. Esta configuração não envia mensagens.</p>{resources.window.isError && <p role="alert" className="text-destructive">Não foi possível carregar a janela de envio. <Button variant="link" className="px-0" onClick={() => resources.window.refetch()}>Tentar novamente</Button></p>}</div>
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden md:grid md:grid-cols-[210px_minmax(0,1fr)_minmax(250px,320px)]">
          <aside className={`${mobileForm ? "hidden md:block" : "block"} p-4 md:border-r border-border space-y-3 min-w-0`} aria-label="Passos da sequência"><h2 className="font-semibold">Passos</h2>{draft.steps.length === 0 && <p className="text-sm text-muted-foreground">Esta sequência ainda não tem passos. Adicione o primeiro passo.</p>}<ol className="space-y-2">{draft.steps.map((step, i) => <li key={step.key}><Button variant="ghost" className={`w-full h-auto min-h-14 py-3 px-3 justify-start text-left whitespace-normal ${i === index ? "bg-accent" : ""}`} aria-current={i === index ? "step" : undefined} onClick={() => chooseStep(i)}><span className="flex flex-col gap-1 min-w-0 flex-1"><span className="text-sm font-medium break-words">{step.title_template || `Passo ${i + 1}`}</span><span className="text-xs text-muted-foreground break-words">Passo {i + 1} · Dia {step.delay_days} · {sequenceHourLabel(step.due_time)} · {SEQUENCE_CHANNEL_LABELS[step.channel]} · {step.send_mode === "automatic" ? "Automático" : "Manual"}</span></span>{(isSequenceStepInvalid(step) || sequenceStepHasNoMessage(step)) && <AlertTriangle className={`w-4 h-4 ml-2 shrink-0 ${isSequenceStepInvalid(step) ? "text-destructive" : "text-warning"}`} aria-label={isSequenceStepInvalid(step) ? "Passo inválido" : "Passo sem mensagem"} />}</Button></li>)}</ol><Button variant="outline" className="w-full min-h-11 gap-2" disabled={saving} onClick={addStep}><Plus className="h-4 w-4" />Adicionar passo</Button></aside>
          <div className={`${mobileForm ? "block" : "hidden md:block"} min-w-0 p-4 sm:p-6 space-y-5`}>
            <div className="md:hidden space-y-3"><Button variant="ghost" className="min-h-11 gap-2 px-0" onClick={() => setMobileForm(false)}><ArrowLeft className="h-4 w-4" />Voltar aos passos</Button><Tabs value={mobileTab} onValueChange={setMobileTab}><TabsList className="grid grid-cols-2 w-full h-auto"><TabsTrigger value="editar" className="min-h-11">Editar</TabsTrigger><TabsTrigger value="preview" className="min-h-11">Pré-visualizar</TabsTrigger></TabsList></Tabs></div>
            <div className="flex flex-wrap justify-between gap-2 text-sm" aria-live="polite"><h2 className="font-semibold">{selected ? `Passo ${index + 1}` : "Sequência"}</h2><span className="flex items-center gap-2 text-muted-foreground">{saving ? <><Loader2 className="w-4 h-4 animate-spin" />A guardar…</> : savedAt && !dirty ? <><Check className="w-4 h-4" />Guardado às {savedAt}</> : dirty ? "Alterações por guardar" : ""}</span></div>
            {saveError && <div role="alert" className="space-y-2 text-destructive text-sm"><p>{saveError}</p><Button variant="outline" onClick={() => { setSaveError(null); void persist(); }}>Tentar novamente</Button></div>}
            <div className={`${mobileTab === "editar" ? "block" : "hidden md:block"} space-y-5`} onBlur={() => { void persist(); }}>
              {selected ? <><TaskSequenceStepFields step={selected} index={index} count={draft.steps.length} disabled={false} errors={fieldErrors} onChange={(patch) => patchStep(selected.key, patch)} onMove={move} onRemove={() => setRemoveKey(selected.key)} /><TaskSequenceMessageFields key={selected.key} step={selected} index={index} errors={fieldErrors} templates={resources.templates.data ?? []} templatesError={resources.templates.isError} onChange={(patch) => patchStep(selected.key, patch)} /></> : <Button variant="outline" className="min-h-11 gap-2" onClick={addStep}><Plus className="h-4 w-4" />Adicionar passo</Button>}
              <div className="space-y-2 border-t border-border pt-5"><label htmlFor="sequence-description" className="text-sm font-medium">Descrição da sequência</label><Textarea id="sequence-description" maxLength={5000} value={draft.description} onChange={(event) => update({ ...draft, description: event.target.value })} /></div>
            </div>
            {mobileTab === "preview" && selected && <div className="md:hidden"><TaskSequenceMessagePreview step={selected} /></div>}
          </div>
          <aside className="hidden md:block border-l border-border p-5 min-w-0">{selected && <TaskSequenceMessagePreview step={selected} />}</aside>
        </div>
      </SheetContent>
    </Sheet>
    <AlertDialog open={Boolean(removeKey)} onOpenChange={(open) => { if (!open) setRemoveKey(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remover este passo?</AlertDialogTitle><AlertDialogDescription>As tarefas já criadas mantêm-se. A alteração só afeta os passos da sequência.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => { update((previous) => ({ ...previous, steps: previous.steps.filter((step) => step.key !== removeKey).map((step, i) => i === 0 ? { ...step, delay_days: 0 } : step) })); setRemoveKey(null); chooseStep(0); }}>Remover passo</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <AlertDialog open={confirmLeave} onOpenChange={setConfirmLeave}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Sair sem guardar as alterações?</AlertDialogTitle><AlertDialogDescription>Há campos incompletos ou alterações que não foi possível guardar.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel onClick={() => { pendingLeave.current?.stay?.(); pendingLeave.current = null; }}>Continuar a editar</AlertDialogCancel><AlertDialogAction onClick={() => { const leave = pendingLeave.current?.leave; pendingLeave.current = null; saved.current = JSON.stringify(current.current); leave?.(); }}>Sair sem guardar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}
