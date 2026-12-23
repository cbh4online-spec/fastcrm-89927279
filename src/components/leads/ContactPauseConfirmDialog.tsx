import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { contactPauseState, contactPauseTitle, formatPauseDate, type LeadContactPauseFields } from "@/lib/leads/contactPauseDisplay";

interface Props {
  open: boolean;
  pause: LeadContactPauseFields | null | undefined;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Confirmação antes de um envio manual a uma lead em pausa. «Cancelar» tem o foco. */
export function ContactPauseConfirmDialog({ open, pause, onCancel, onConfirm }: Props) {
  const title = contactPauseTitle(contactPauseState(pause)) ?? "Esta lead está em pausa de contacto.";
  const date = formatPauseDate(pause?.contact_paused_at);
  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Enviar a uma lead em pausa?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-1">
              <p className="font-medium text-foreground">{title}</p>
              <p>Motivo: {pause?.contact_paused_reason || "não indicado"}{date ? ` · Desde ${date}` : ""}</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel autoFocus onClick={onCancel}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Enviar mesmo assim</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
