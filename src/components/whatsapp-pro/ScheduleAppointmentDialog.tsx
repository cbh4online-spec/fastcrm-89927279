import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { CalendarClock, Loader2, Send, Sparkles } from "lucide-react";
import {
  useCreateAppointment,
  type AppointmentType,
  type ReminderOffset,
} from "@/hooks/useWhatsAppAppointments";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { pickDefaultCalendarId } from "@/lib/whatsapp/appointmentReminders";
import { sendAppointmentWhatsApp } from "@/lib/whatsapp/appointmentSend";

interface CalendarChoice {
  id: string;
  name: string;
  color: string | null;
  default_duration: number | null;
  created_by: string | null;
}

const lastCalendarKey = (workspaceId: string) => `fastcrm:schedule-calendar:${workspaceId}`;

function readLastCalendar(workspaceId: string | null): string | null {
  if (!workspaceId) return null;
  try {
    return window.localStorage.getItem(lastCalendarKey(workspaceId));
  } catch {
    return null;
  }
}

function rememberCalendar(workspaceId: string | null, calendarId: string | null) {
  if (!workspaceId || !calendarId) return;
  try {
    window.localStorage.setItem(lastCalendarKey(workspaceId), calendarId);
  } catch {
    /* sem armazenamento: propõe o calendário por omissão da próxima vez */
  }
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  conversationId?: string | null | undefined;
  contactId?: string | null | undefined;
  contactName?: string | null | undefined;
  contactPhone?: string | null | undefined;
  leadId?: string | null | undefined;
  opportunityId?: string | null | undefined;
  prefill?: {
    type?: AppointmentType | undefined;
    title?: string | undefined;
    description?: string | undefined;
    notes?: string | undefined;
    suggestedReply?: string | undefined;
  } | undefined;
  onCreated?: (() => void) | undefined;
}

const TYPE_OPTIONS: { value: AppointmentType; label: string }[] = [
  { value: "phone_call", label: "Chamada telefónica" },
  { value: "whatsapp_call", label: "Chamada WhatsApp" },
  { value: "whatsapp_video_call", label: "Videochamada WhatsApp" },
  { value: "online_meeting", label: "Reunião online" },
  { value: "in_person_meeting", label: "Reunião presencial" },
  { value: "demo", label: "Demonstração" },
  { value: "consultation", label: "Consulta" },
  { value: "support", label: "Suporte técnico" },
  { value: "sales_followup", label: "Follow-up comercial" },
  { value: "proposal_review", label: "Apresentação de proposta" },
  { value: "other", label: "Outro" },
];

const REMINDER_OPTIONS: { value: ReminderOffset; label: string }[] = [
  { value: "reminder_24h", label: "24h antes" },
  { value: "reminder_2h", label: "2h antes" },
  { value: "reminder_1h", label: "1h antes" },
  { value: "reminder_15m", label: "15min antes" },
];

function formatLocalDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getDefaultStart(): string {
  const d = new Date();
  d.setHours(d.getHours() + 1, 0, 0, 0);
  return formatLocalDateTime(d);
}

function buildDefaultMessage(
  type: AppointmentType,
  contactName: string,
  title: string,
  startISO: string,
  duration: number,
  location?: string | null,
) {
  const date = format(new Date(startISO), "PPP", { locale: pt });
  const time = format(new Date(startISO), "HH:mm");
  const loc = location ? `\nLink/local: ${location}` : "";
  if (type === "whatsapp_call" || type === "whatsapp_video_call") {
    return `Olá ${contactName}, fica confirmado o nosso contacto por WhatsApp:\n\nData: ${date}\nHora: ${time}\n\nEntraremos em contacto consigo nesse horário.`;
  }
  if (type === "demo") {
    return `Olá ${contactName}, fica confirmada a nossa demonstração:\n\nData: ${date}\nHora: ${time}${loc}\n\nSe entretanto tiver alguma questão, responda a esta mensagem.`;
  }
  return `Olá ${contactName}, fica confirmado o nosso agendamento:\n\n${title}\n\nData: ${date}\nHora: ${time}\nDuração prevista: ${duration} min${loc}\n\nAté breve.`;
}

export function ScheduleAppointmentDialog({
  open,
  onOpenChange,
  conversationId,
  contactId,
  contactName,
  contactPhone,
  leadId,
  opportunityId,
  prefill,
  onCreated,
}: Props) {
  const create = useCreateAppointment();
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id ?? null;
  const userId = user?.id ?? null;

  // Calendários ativos que o utilizador pode ver (a leitura respeita as permissões dos calendários).
  const { data: calendars = [], isLoading: calendarsLoading } = useQuery({
    queryKey: ["schedule-dialog-calendars", workspaceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("calendars")
        .select("id, name, color, default_duration, created_by")
        .eq("workspace_id", workspaceId!)
        .eq("status", "active")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as CalendarChoice[];
    },
    enabled: open && !!workspaceId,
    staleTime: 60_000,
  });
  const [calendarId, setCalendarId] = useState<string | null>(null);
  const durationTouched = useRef(false);
  const [sendingConfirmation, setSendingConfirmation] = useState(false);

  const [type, setType] = useState<AppointmentType>(prefill?.type ?? "demo");
  const [title, setTitle] = useState<string>(
    prefill?.title ?? (contactName ? `Agendamento com ${contactName}` : "Agendamento"),
  );
  const [description, setDescription] = useState<string>(prefill?.description ?? "");
  const [start, setStart] = useState<string>(getDefaultStart());
  const [duration, setDuration] = useState<number>(30);
  const [location, setLocation] = useState<string>("");
  const [notes, setNotes] = useState<string>(prefill?.notes ?? "");
  const [reminders, setReminders] = useState<ReminderOffset[]>([
    "reminder_24h",
    "reminder_1h",
  ]);
  const [sendConfirmation, setSendConfirmation] = useState<boolean>(false);
  const [confirmationMessage, setConfirmationMessage] = useState<string>("");
  const [phone, setPhone] = useState<string>(contactPhone ?? "");

  // Re-prefill quando reabre
  useEffect(() => {
    if (!open) return;
    setType(prefill?.type ?? "demo");
    setTitle(prefill?.title ?? (contactName ? `Agendamento com ${contactName}` : "Agendamento"));
    setDescription(prefill?.description ?? "");
    setStart(getDefaultStart());
    setDuration(30);
    durationTouched.current = false;
    setCalendarId(null);
    setLocation("");
    setNotes(prefill?.notes ?? "");
    setReminders(["reminder_24h", "reminder_1h"]);
    setSendConfirmation(false);
    setPhone(contactPhone ?? "");
  }, [open, prefill, contactName, contactPhone]);

  // Calendário proposto: último usado, depois o do utilizador, depois o mais antigo.
  useEffect(() => {
    if (!open || calendars.length === 0) return;
    if (calendarId && calendars.some((c) => c.id === calendarId)) return;
    setCalendarId(pickDefaultCalendarId(calendars, userId, readLastCalendar(workspaceId)));
  }, [open, calendars, calendarId, userId, workspaceId]);

  // A duração segue a do calendário escolhido, até o utilizador a alterar à mão.
  useEffect(() => {
    if (!open || durationTouched.current) return;
    const chosen = calendars.find((c) => c.id === calendarId);
    const minutes = chosen?.default_duration;
    if (typeof minutes === "number" && minutes >= 5 && minutes <= 480) setDuration(minutes);
  }, [open, calendarId, calendars]);

  // Mensagem sugerida atualiza-se com inputs
  const suggestedMessage = useMemo(() => {
    return buildDefaultMessage(
      type,
      contactName || "{{contact_name}}",
      title,
      new Date(start).toISOString(),
      duration,
      location || null,
    );
  }, [type, contactName, title, start, duration, location]);

  useEffect(() => {
    if (sendConfirmation && !confirmationMessage) {
      setConfirmationMessage(suggestedMessage);
    }
  }, [sendConfirmation, suggestedMessage, confirmationMessage]);

  const toggleReminder = (r: ReminderOffset) => {
    setReminders((cur) => (cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r]));
  };

  const handleSubmit = async () => {
    const startDate = new Date(start);
    if (Number.isNaN(startDate.getTime())) return;

    const result = await create.mutateAsync({
      calendar_id: calendarId,
      conversation_id: conversationId ?? null,
      contact_id: contactId ?? null,
      lead_id: leadId ?? null,
      opportunity_id: opportunityId ?? null,
      appointment_type: type,
      title,
      description: description || null,
      scheduled_start: startDate.toISOString(),
      duration_minutes: duration,
      location: location || null,
      meeting_link: location?.startsWith("http") ? location : null,
      internal_notes: notes || null,
      reminders,
      send_confirmation: sendConfirmation,
      confirmation_message: sendConfirmation ? confirmationMessage : null,
      to_phone: phone || null,
    });
    rememberCalendar(workspaceId, calendarId);

    // A confirmação sai pela sessão do utilizador, pelo mesmo caminho de um envio feito à mão.
    if (sendConfirmation && confirmationMessage.trim() && phone && workspaceId) {
      setSendingConfirmation(true);
      try {
        await sendAppointmentWhatsApp({
          workspaceId,
          userId,
          phone,
          message: confirmationMessage,
          contactId: contactId ?? null,
          leadId: leadId ?? null,
          contactName: contactName ?? null,
          conversationId: conversationId ?? null,
          source: "appointment_confirmation",
        });
        const appointmentId = (result as { appointment?: { id?: string | undefined } | undefined } | null)?.appointment?.id;
        if (appointmentId) {
          await supabase
            .from("calendar_events" as never)
            .update({ confirmation_sent_at: new Date().toISOString() } as never)
            .eq("id", appointmentId);
        }
        toast.success("Confirmação enviada por WhatsApp");
      } catch (err) {
        toast.error("O agendamento ficou criado, mas a confirmação não foi enviada", {
          description: err instanceof Error ? err.message : undefined,
        });
      } finally {
        setSendingConfirmation(false);
      }
    }

    onCreated?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start gap-2 pr-8 text-left">
            <div className="h-8 w-8 shrink-0 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CalendarClock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <DialogTitle>Agendar interação</DialogTitle>
              <DialogDescription>
                Cria o agendamento no calendário escolhido, associado a esta conversa, e programa lembretes WhatsApp.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Calendário</Label>
            {calendars.length > 0 ? (
              <Select value={calendarId ?? undefined} onValueChange={setCalendarId}>
                <SelectTrigger aria-label="Calendário"><SelectValue placeholder="Escolha o calendário" /></SelectTrigger>
                <SelectContent>
                  {calendars.map((calendar) => (
                    <SelectItem key={calendar.id} value={calendar.id}>
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: calendar.color ?? "#10b981" }}
                          aria-hidden
                        />
                        {calendar.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm text-muted-foreground">
                {calendarsLoading
                  ? "A carregar calendários..."
                  : "Este workspace ainda não tem calendários ativos; o agendamento fica no calendário «Agendamentos»."}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo de interação</Label>
              <Select value={type} onValueChange={(v) => setType(v as AppointmentType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Duração (min)</Label>
              <Input
                type="number"
                min={5}
                max={480}
                value={duration}
                onChange={(e) => {
                  durationTouched.current = true;
                  setDuration(Number(e.target.value) || 30);
                }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Título</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Data e hora</Label>
              <Input
                type="datetime-local"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Telefone WhatsApp</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+351..."
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Localização ou link</Label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ex.: https://meet.google.com/... ou Rua xxx"
              maxLength={500}
            />
          </div>

          <div className="space-y-2">
            <Label>Notas internas</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder="Visível apenas para a equipa"
            />
          </div>

          <div className="space-y-2">
            <Label>Lembretes WhatsApp</Label>
            <div className="flex flex-wrap gap-2">
              {REMINDER_OPTIONS.map((opt) => {
                const checked = reminders.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-md border bg-card cursor-pointer hover:bg-accent text-sm"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleReminder(opt.value)}
                    />
                    {opt.label}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="rounded-md border p-3 space-y-3 bg-muted/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4 text-emerald-600" />
                <Label className="m-0">Enviar confirmação por WhatsApp agora</Label>
              </div>
              <Switch checked={sendConfirmation} onCheckedChange={setSendConfirmation} />
            </div>
            {sendConfirmation && (
              <>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Sparkles className="h-3 w-3" /> Mensagem sugerida — pode editar antes de enviar
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmationMessage(suggestedMessage)}
                  >
                    Repor sugestão
                  </Button>
                </div>
                <Textarea
                  rows={6}
                  value={confirmationMessage}
                  onChange={(e) => setConfirmationMessage(e.target.value)}
                  maxLength={2000}
                />
                {!phone && (
                  <Badge variant="outline" className="text-amber-600 border-amber-300">
                    Sem telefone — confirmação não será enviada
                  </Badge>
                )}
              </>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={create.isPending || sendingConfirmation}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={create.isPending || sendingConfirmation || calendarsLoading || !title || !start}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            {create.isPending || sendingConfirmation ? (
              <><Loader2 className="h-4 w-4 mr-1 animate-spin" /> {sendingConfirmation ? "A enviar confirmação..." : "A criar..."}</>
            ) : (
              <>Agendar</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
