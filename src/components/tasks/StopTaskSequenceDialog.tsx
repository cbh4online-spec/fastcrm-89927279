import { Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useStopTaskSequence } from "@/hooks/useTaskSequences";

export interface StopSequenceTarget {
  relatedType: string;
  relatedId: string;
  sequenceId: string;
  sequenceName: string;
  recordName?: string | null | undefined;
}

interface Props {
  target: StopSequenceTarget | null;
  onOpenChange: (open: boolean) => void;
  onStopped?: (() => void) | undefined;
}

/** Confirmação «Parar sequência», partilhada pela Lista, pelo diálogo de edição e pela lead. */
export function StopTaskSequenceDialog({ target, onOpenChange, onStopped }: Props) {
  const stop = useStopTaskSequence();
  const confirm = async (event: React.MouseEvent) => {
    event.preventDefault();
    if (!target) return;
    try {
      await stop.mutateAsync(target);
      onOpenChange(false);
      onStopped?.();
    } catch {
      /* aviso de erro já mostrado pela mutação */
    }
  };
  return (
    <AlertDialog open={!!target} onOpenChange={(open) => { if (!stop.isPending) onOpenChange(open); }}>
      <AlertDialogContent className="w-[calc(100vw-2rem)] sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>Parar a sequência «{target?.sequenceName}»?</AlertDialogTitle>
          <AlertDialogDescription>
            Deixam de ser criadas novas tarefas desta sequência para {target?.recordName?.trim() || "este registo"}.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11 sm:min-h-9" disabled={stop.isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction className="min-h-11 sm:min-h-9" onClick={confirm} disabled={stop.isPending}>
            {stop.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
            Parar sequência
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
