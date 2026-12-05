import { useEffect, useRef, useState } from "react";
import { nanoid } from "nanoid";
import { Loader2, Plus, Save } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import { sequenceDraftSchema, type SequenceDraft, type SequenceStepDraft } from "@/lib/tasks/taskSequenceEditor";
import { SequenceSaveError } from "@/hooks/useTaskSequences";
import { TaskSequenceStepFields } from "./TaskSequenceStepFields";
import { TaskSequencePreview } from "./TaskSequencePreview";

export type SequenceLeaveGuard = (leave: () => void, stay?: () => void) => void;
export function newSequenceStep(first = false): SequenceStepDraft {
  return { key: nanoid(), channel: "call", title_template: "", description_template: "", delay_days: first ? 0 : 2, due_time: "10:00", priority: "medium" };
}
interface Props {
  initialDraft: SequenceDraft;
  saving: boolean;
  onSave: (draft: SequenceDraft) => Promise<string>;
  onClose: () => void;
  registerGuard: (guard: SequenceLeaveGuard | null) => void;
}
export function TaskSequenceEditor({ initialDraft, saving, onSave, onClose, registerGuard }: Props) {
  const [draft, setDraft] = useState(initialDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [startYmd, setStartYmd] = useState(lisbonTodayYmd);
  const [removeKey, setRemoveKey] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const initial = useRef(JSON.stringify(initialDraft));
  const pendingLeave = useRef<{ leave: () => void; stay?: () => void } | null>(null);
  const dirty = JSON.stringify(draft) !== initial.current;
  const guard: SequenceLeaveGuard = (leave, stay) => {
    if (saving) { stay?.(); return; }
    if (!dirty) { leave(); return; }
    pendingLeave.current = { leave, stay };
    setConfirmLeave(true);
  };
  useEffect(() => { registerGuard(guard); return () => registerGuard(null); });
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  const patchStep = (key: string, patch: Partial<SequenceStepDraft>) => setDraft((current) => ({ ...current, steps: current.steps.map((step) => step.key === key ? { ...step, ...patch } : step) }));
  const move = (from: number, to: number) => {
    setDraft((current) => {
      if (from < 0 || to < 0 || from >= current.steps.length || to >= current.steps.length) return current;
      const steps = [...current.steps];
      const [moved] = steps.splice(from, 1);
      if (!moved) return current;
      steps.splice(to, 0, moved);
      steps[0] = { ...steps[0], delay_days: 0 };
      return { ...current, steps };
    });
    setErrors({});
  };
  const submit = async () => {
    const candidate = { ...draft, steps: draft.steps.map((step, index) => ({ ...step, delay_days: index === 0 ? 0 : step.delay_days })) };
    const validation = sequenceDraftSchema.safeParse(candidate);
    if (!validation.success) {
      setErrors(Object.fromEntries(validation.error.issues.map((issue) => [issue.path.join("."), issue.message])));
      return;
    }
    setErrors({}); setSaveError(null);
    try {
      await onSave(candidate);
      initial.current = JSON.stringify(draft);
      toast.success("Sequência guardada.");
      onClose();
    } catch (error) {
      if (error instanceof SequenceSaveError) setDraft(error.draft);
      const message = error instanceof Error ? error.message : "Não foi possível guardar a sequência. Tente novamente.";
      setSaveError(message); toast.error(message);
    }
  };
  return <>
    <Sheet open onOpenChange={(open) => { if (!open) guard(onClose); }}>
      <SheetContent className="w-full sm:w-full sm:max-w-2xl p-0 flex flex-col h-[100dvh] gap-0 [&>button]:h-11 [&>button]:w-11 [&>button]:top-2 [&>button]:right-2">
        <SheetHeader className="p-5 pr-16 border-b border-border text-left shrink-0"><SheetTitle>{initialDraft.id ? "Editar sequência" : "Nova sequência"}</SheetTitle><SheetDescription>Sequências de tarefas</SheetDescription></SheetHeader>
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4 sm:p-6 space-y-6">
          {initialDraft.id && <p className="text-sm text-muted-foreground border-l-2 border-primary pl-3">As alterações aplicam-se às tarefas criadas a partir de agora. As tarefas já criadas não mudam.</p>}
          <div className="space-y-2"><label htmlFor="sequence-name" className="text-sm font-medium">Nome</label><Input id="sequence-name" maxLength={80} value={draft.name} disabled={saving} className="min-h-11" aria-invalid={Boolean(errors.name)} aria-describedby="sequence-name-error" onChange={(event) => setDraft({ ...draft, name: event.target.value })} />{errors.name && <p id="sequence-name-error" role="alert" className="text-xs text-destructive">{errors.name}</p>}</div>
          <div className="space-y-2"><label htmlFor="sequence-description" className="text-sm font-medium">Descrição</label><Textarea id="sequence-description" maxLength={5000} value={draft.description} disabled={saving} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />{errors.description && <p role="alert" className="text-xs text-destructive">{errors.description}</p>}</div>
          <section className="space-y-3" aria-label="Passos"><h2 className="font-semibold">Passos</h2>{draft.steps.map((step, index) => <TaskSequenceStepFields key={step.key} step={step} index={index} count={draft.steps.length} errors={errors} disabled={saving} onChange={(patch) => patchStep(step.key, patch)} onMove={move} onRemove={() => setRemoveKey(step.key)} />)}
            {errors.steps && <p role="alert" className="text-xs text-destructive">{errors.steps}</p>}
            <Button variant="outline" className="w-full min-h-11 gap-2" disabled={saving} onClick={() => setDraft({ ...draft, steps: [...draft.steps, newSequenceStep(draft.steps.length === 0)] })}><Plus className="h-4 w-4" />Adicionar passo</Button>
          </section>
          <TaskSequencePreview steps={draft.steps} startYmd={startYmd} onStartChange={setStartYmd} />
          {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
        </div>
        <div className="border-t border-border bg-background p-4 pb-[max(4.5rem,env(safe-area-inset-bottom))] sm:pb-4 flex gap-3 justify-end shrink-0"><Button variant="outline" className="min-h-11 flex-1 sm:flex-none" disabled={saving} onClick={() => guard(onClose)}>Cancelar</Button><Button className="min-h-11 gap-2 flex-1 sm:flex-none" disabled={saving} onClick={submit}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Guardar</Button></div>
      </SheetContent>
    </Sheet>
    <AlertDialog open={Boolean(removeKey)} onOpenChange={(open) => { if (!open) setRemoveKey(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remover este passo?</AlertDialogTitle><AlertDialogDescription>As tarefas já criadas a partir deste passo mantêm-se, mas a sequência deixa de avançar a partir delas.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => { setDraft((current) => ({ ...current, steps: current.steps.filter((s) => s.key !== removeKey).map((s, i) => i === 0 ? { ...s, delay_days: 0 } : s) })); setRemoveKey(null); setErrors({}); }}>Remover passo</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <AlertDialog open={confirmLeave} onOpenChange={(open) => { if (!open) setConfirmLeave(false); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Sair sem guardar as alterações?</AlertDialogTitle><AlertDialogDescription>As alterações por guardar serão perdidas.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel onClick={() => { pendingLeave.current?.stay?.(); pendingLeave.current = null; }}>Continuar a editar</AlertDialogCancel><AlertDialogAction onClick={() => { const action = pendingLeave.current?.leave; pendingLeave.current = null; initial.current = JSON.stringify(draft); action?.(); }}>Sair sem guardar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}