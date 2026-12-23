import { useEffect, useState } from "react";
import { formatInTimeZone } from "date-fns-tz";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateScheduledMessage, type ScheduledWhatsAppMessage } from "@/hooks/useWhatsAppScheduled";
import { SCHEDULE_TZ, lisbonDateTimeToIso, validateScheduleSlot } from "@/lib/whatsapp/scheduledSend";

const MAX_LENGTH = 4000;

/** Editar o texto e a hora de uma mensagem agendada, enquanto está pendente. */
export function EditScheduledMessageDialog({ row, onClose }: { row: ScheduledWhatsAppMessage | null; onClose: () => void }) {
  const update = useUpdateScheduledMessage();
  const [body, setBody] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!row) return;
    const at = new Date(row.scheduled_at);
    setBody(row.body);
    setDate(formatInTimeZone(at, SCHEDULE_TZ, "yyyy-MM-dd"));
    setTime(formatInTimeZone(at, SCHEDULE_TZ, "HH:mm"));
    setError(null);
  }, [row]);

  const save = async () => {
    if (!row) return;
    const text = body.trim();
    const problem = !text ? "Escreva a mensagem." : validateScheduleSlot(date, time);
    if (problem) return setError(problem);
    const iso = lisbonDateTimeToIso(date, time);
    if (!iso) return setError("Indique a data e a hora do envio.");
    try {
      await update.mutateAsync({ id: row.id, body: text, scheduled_at: iso });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível guardar as alterações.");
    }
  };

  return (
    <Dialog open={!!row} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar mensagem agendada</DialogTitle>
          <DialogDescription>Hora de Lisboa, entre as 8h00 e as 22h00.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="edit-scheduled-body">Mensagem</Label>
            <Textarea id="edit-scheduled-body" rows={5} maxLength={MAX_LENGTH} value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="edit-scheduled-date">Data</Label>
              <Input id="edit-scheduled-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-scheduled-time">Hora</Label>
              <Input id="edit-scheduled-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose}>Fechar</Button>
          <Button onClick={save} disabled={update.isPending}>{update.isPending ? "A guardar…" : "Guardar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
