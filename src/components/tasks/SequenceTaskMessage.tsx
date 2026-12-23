import { useRef, useState } from "react";
import { Check, Copy, Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useCapability } from "@/hooks/useCapability";
import { useTaskSequencesData } from "@/hooks/useTaskSequences";
import { useSequenceTaskMessage } from "@/hooks/useTaskSequenceExecution";
import { useUpdateTask, type Task } from "@/hooks/useTasks";
import { pickSequenceText } from "@/lib/tasks/sequenceVariants";
import { canConfirmSequenceMessage, renderTaskSequenceMessage, sequenceMessageHasMissingData } from "@/lib/tasks/taskSequence";
import { sequenceAutoStatus } from "@/lib/tasks/sequenceAutoSend";

/**
 * Manual steps: message ready to copy and confirm; no send button (send-sequence-whatsapp is not
 * deployed, never substitute another sender here). Automatic steps: only the state of the send,
 * which SequenceAutoDispatcher owns.
 */
export function SequenceTaskMessage({ task, onCompleted }: { task: Task; onCompleted?: (() => void) | undefined }) {
  const { data: sequences } = useTaskSequencesData();
  const step = sequences?.steps.find(s => s.id === task.sequence_step_id);
  // O modo vem do registo da mensagem, que o servidor mantém igual ao modo atual do passo enquanto
  // a tarefa está por tratar (trigger sequence_step_sync_pending_logs).
  const supported = Boolean(task.sequence_enrollment_id && task.related_type === "lead" && step?.channel === "whatsapp");
  const query = useSequenceTaskMessage(task.id, supported);
  const { workspaceClient } = useWorkspaceInstance();
  const { user } = useAuth();
  const canManage = useCapability("workspace.manage");
  const updateTask = useUpdateTask();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  if (!supported) return null;
  if (query.isPending) return <Skeleton className="mt-3 h-28 w-full rounded-md" />;
  if (query.isError) return <div className="mt-3 space-y-2"><p className="text-sm text-destructive">Não foi possível carregar a mensagem.</p><Button variant="outline" className="min-h-11" onClick={() => query.refetch()}>Tentar novamente</Button></div>;
  const context = query.data;
  if (!context || !step) return null;
  if (context.log.send_mode === "automatic") {
    if (task.status !== "pending") return null;
    const auto = sequenceAutoStatus({ status: context.log.status, scheduledAt: context.log.scheduled_at, claimedAt: (context.log as { claimed_at?: string | null | undefined }).claimed_at ?? null, errorMessage: context.log.error_message, enrollmentStatus: context.enrollment.status, stopped: Boolean(task.sequence_stopped_at) });
    return auto ? <p className={`mt-3 text-sm ${auto.problem ? "text-destructive" : "text-muted-foreground"}`}>{auto.text}</p> : null;
  }
  if (!step.message_body?.trim()) return <p className="mt-3 text-sm text-muted-foreground">Este passo não tem mensagem: só cria uma tarefa.</p>;
  // The stored renderer previously filled horario_proposto using the task due date. Do not
  // present that as an agreed appointment: leave this marker for the seller to supply.
  const message = renderTaskSequenceMessage(pickSequenceText(step.message_body, step.message_variants, context.lead.id, context.log.step_position), context.lead);
  const text = editing ? draft : message;
  const missing = sequenceMessageHasMissingData(text);
  const canConfirm = (canManage || user?.id === context.lead.assigned_to) && canConfirmSequenceMessage({ taskStatus: task.status, enrollmentStatus: context.enrollment.status, sendMode: context.log.send_mode, logStatus: context.log.status, stopped: Boolean(task.sequence_stopped_at) });
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast.success("Mensagem copiada."); }
    catch { toast.error("Não foi possível copiar a mensagem."); }
  };
  const confirm = async () => {
    if (inFlight.current || !canConfirm) return;
    inFlight.current = true;
    setBusy(true);
    try {
      // A prior confirmation with an interrupted task update can safely finish on retry.
      if (context.log.status !== "sent") {
        const r = await workspaceClient.rpc("mark_manual_message_sent", { p_log_id: context.log.id });
        if (r.error) throw r.error;
      }
      await updateTask.mutateAsync({ id: task.id, status: "done", suppressSequenceNotice: true });
      toast.success("Marcada como enviada. Tarefa concluída.");
      onCompleted?.();
    } catch {
      void query.refetch();
      toast.error("Não foi possível confirmar a mensagem. A tarefa continua por concluir.");
    } finally { inFlight.current = false; setBusy(false); }
  };
  return <div className="mt-3 min-w-0 space-y-3">
    {editing ? <Textarea aria-label="Mensagem deste passo" value={draft} maxLength={10000} onChange={e => setDraft(e.target.value)} className="min-h-28 resize-y" /> : <div className="rounded-md rounded-bl-none border border-border bg-muted p-3 text-sm whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{message.split(/(\[[^\]]+ em falta\])/).map((part, index) => part.includes(" em falta]") ? <mark key={index} className="bg-destructive/10 text-destructive">{part}</mark> : part)}</div>}
    {missing && <p className="text-xs text-destructive">Complete os dados em falta antes de enviar.</p>}
    {!context.lead.phone && !context.lead.preferred_contact_phone && <p className="text-xs text-muted-foreground">Esta lead não tem número de telefone.</p>}
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      <Button variant="outline" className="min-h-11" onClick={copy}><Copy className="mr-2 h-4 w-4" />Copiar</Button>
      {editing ? <Button variant="ghost" className="min-h-11" onClick={() => setEditing(false)}>Cancelar</Button> : <Button variant={missing ? "secondary" : "ghost"} className="min-h-11" onClick={() => { setDraft(message); setEditing(true); }}><Pencil className="mr-2 h-4 w-4" />Editar antes de enviar</Button>}
      {canConfirm && <Button variant="secondary" className="min-h-11" disabled={busy} onClick={confirm}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}Marcar como enviada</Button>}
    </div>
  </div>;
}