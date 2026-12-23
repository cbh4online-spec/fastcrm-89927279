import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { isSequenceStepInvalid, sequenceDisplayState, type SequenceMessageStep } from "@/lib/tasks/taskSequenceEditor";

interface Props {
  sequence: { name: string; is_active?: boolean | null | undefined; archived_at?: string | null | undefined };
  steps: SequenceMessageStep[];
  enrolled: number;
  disabled?: boolean | undefined;
  onChange: (active: boolean) => void;
}
export function SequenceActivationControl({ sequence, steps, enrolled, disabled, onChange }: Props) {
  const [confirm, setConfirm] = useState(false);
  const state = sequenceDisplayState(sequence, steps);
  const active = state === "ativas";
  const blocked = state === "rascunhos" || Boolean(sequence.archived_at);
  const tooltip = sequence.archived_at ? "Reponha a sequência para ativar." : "Complete os passos assinalados para ativar.";
  return <>
    <div className="flex flex-wrap items-center gap-3">
      <Badge variant="outline" className={active ? "border-success/50 bg-success/10 text-foreground" : state === "rascunhos" ? "border-warning/50 bg-warning/15 text-foreground" : "bg-muted text-muted-foreground"}>{active ? "Ativa" : state === "rascunhos" ? "Rascunho" : "Inativa"}</Badge>
      {sequence.archived_at && <Badge variant="secondary">Arquivada</Badge>}
      {active && steps.some(isSequenceStepInvalid) && <Tooltip><TooltipTrigger asChild><span tabIndex={0} aria-label="Tem passos por completar."><AlertTriangle className="h-4 w-4 text-destructive" /></span></TooltipTrigger><TooltipContent>Tem passos por completar.</TooltipContent></Tooltip>}
      <Tooltip><TooltipTrigger asChild><span className="inline-flex items-center gap-2 min-h-11" tabIndex={blocked ? 0 : undefined}><Switch aria-label={`Ativa — ${sequence.name || "Nova sequência"}`} checked={active} disabled={disabled || blocked} onCheckedChange={(next) => { if (!next && enrolled > 0) setConfirm(true); else onChange(next); }} /><span className="text-sm">Ativa</span></span></TooltipTrigger>{blocked && <TooltipContent>{tooltip}</TooltipContent>}</Tooltip>
    </div>
    <AlertDialog open={confirm} onOpenChange={setConfirm}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Desativar a sequência «{sequence.name}»?</AlertDialogTitle><AlertDialogDescription>Tem {enrolled} leads inscritas.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => onChange(false)}>Desativar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}