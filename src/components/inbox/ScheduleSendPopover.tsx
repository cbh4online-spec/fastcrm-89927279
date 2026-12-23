import { useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { defaultScheduleSlot, lisbonDateTimeToIso, validateScheduleSlot } from "@/lib/whatsapp/scheduledSend";

interface Props {
  message: string;
  disabled?: boolean | undefined;
  disabledReason?: string | undefined;
  /** Devolve true quando ficou agendada (a caixa de escrita é então limpa). */
  onSchedule: (message: string, scheduledAtIso: string) => Promise<boolean>;
}

/** Botão «Agendar envio» da caixa de escrita: escolhe data e hora (Lisboa) de saída da mensagem. */
export function ScheduleSendPopover({ message, disabled, disabledReason, onSchedule }: Props) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const text = message.trim();

  const handleOpen = (next: boolean) => {
    if (next) {
      const slot = defaultScheduleSlot();
      setDate(slot.date);
      setTime(slot.time);
      setError(null);
    }
    setOpen(next);
  };

  const submit = async () => {
    const problem = !text ? "Escreva a mensagem antes de agendar." : validateScheduleSlot(date, time);
    if (problem) return setError(problem);
    const iso = lisbonDateTimeToIso(date, time);
    if (!iso) return setError("Indique a data e a hora do envio.");
    setBusy(true);
    try {
      if (await onSchedule(text, iso)) setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          disabled={disabled}
          aria-label="Agendar envio"
          title={disabled && disabledReason ? disabledReason : "Agendar envio"}
        >
          <Clock className="w-4 h-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3">
        <div>
          <p className="text-sm font-medium">Agendar envio</p>
          <p className="text-xs text-muted-foreground">Hora de Lisboa, entre as 8h00 e as 22h00.</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="schedule-send-date">Data</Label>
            <Input id="schedule-send-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="schedule-send-time">Hora</Label>
            <Input id="schedule-send-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        <p className="text-xs rounded-md border bg-muted/40 p-2 max-h-24 overflow-y-auto whitespace-pre-wrap">
          {text || <span className="text-muted-foreground">Escreva a mensagem na caixa de escrita.</span>}
        </p>
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        <p className="text-[11px] text-muted-foreground">
          Sai quando o FastCRM estiver aberto num separador. Com mais de um dia de atraso, não é enviada.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button size="sm" onClick={submit} disabled={busy}>Agendar</Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
