import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, MapPin, Video, Trash2, User, MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EntityPicker } from '@/components/common/EntityPicker';
import { useAvailableVideoProviders } from '@/hooks/useAvailableVideoProviders';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { supabase } from '@/integrations/supabase/client';
import { useWhatsAppProSend, useWhatsAppProviderInstance } from '@/hooks/useWhatsAppPro';
import type { Calendar as CalendarType, CalendarEvent, CreateEventData } from '@/hooks/useCalendars';

const eventSchema = z.object({
  calendar_id: z.string().min(1, 'Selecione um calendário'),
  title: z.string().min(1, 'Título obrigatório'),
  description: z.string().optional(),
  start_date: z.date(),
  start_time: z.string(),
  end_date: z.date(),
  end_time: z.string(),
  all_day: z.boolean().default(false),
  location: z.string().optional(),
  meeting_url: z.string().optional(),
  video_provider: z.enum(['none', 'zoom', 'google_meet', 'manual']).default('none'),
  status: z.enum(['tentative', 'confirmed', 'cancelled']).default('confirmed'),
  contact_id: z.string().optional().nullable(),
  company_id: z.string().optional().nullable(),
  notify_whatsapp: z.boolean().default(false),
});

type EventFormData = z.infer<typeof eventSchema>;

interface CalendarEventModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  calendars: CalendarType[];
  event?: CalendarEvent | null | undefined;
  defaultDate?: Date | undefined;
  onSubmit: (data: CreateEventData) => Promise<void>;
  onDelete?: ((id: string) => Promise<void>) | undefined;
  defaultContactId?: string | null | undefined;
  defaultCompanyId?: string | null | undefined;
  defaultLeadId?: string | null | undefined;
}

export function CalendarEventModal({
  open,
  onOpenChange,
  calendars,
  event,
  defaultDate = new Date(),
  onSubmit,
  onDelete,
  defaultContactId,
  defaultCompanyId,
  defaultLeadId,
}: CalendarEventModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { currentWorkspace } = useWorkspace();
  const videoProviders = useAvailableVideoProviders();
  const { data: whatsappProvider } = useWhatsAppProviderInstance();
  const sendWhatsApp = useWhatsAppProSend();
  const [contactPhone, setContactPhone] = useState<string | null>(null);
  const [entityValue, setEntityValue] = useState<{ contactId?: string | null | undefined; companyId?: string | null | undefined; leadId?: string | null | undefined }>({
    contactId: defaultContactId || null,
    companyId: defaultCompanyId || null,
    leadId: defaultLeadId || null,
  });

  const form = useForm<EventFormData>({
    resolver: zodResolver(eventSchema),
    defaultValues: event
      ? {
          calendar_id: event.calendar_id,
          title: event.title,
          description: event.description || '',
          start_date: new Date(event.start_time),
          start_time: format(new Date(event.start_time), 'HH:mm'),
          end_date: new Date(event.end_time),
          end_time: format(new Date(event.end_time), 'HH:mm'),
          all_day: event.all_day,
          location: event.location || '',
          meeting_url: event.meeting_url || '',
          video_provider: event.meeting_url ? 'manual' : 'none',
          status: event.status,
          contact_id: event.contact_id || null,
          company_id: event.company_id || null,
          notify_whatsapp: false,
        }
      : {
          calendar_id: calendars[0]?.id || '',
          title: '',
          description: '',
          start_date: defaultDate,
          start_time: format(defaultDate, 'HH:mm'),
          end_date: defaultDate,
          end_time: format(new Date(defaultDate.getTime() + 60 * 60 * 1000), 'HH:mm'),
          all_day: false,
          location: '',
          meeting_url: '',
          video_provider: videoProviders.defaultProvider || 'none',
          status: 'confirmed',
          contact_id: null,
          company_id: null,
          notify_whatsapp: false,
        },
  });

  // Reset form when modal opens or event changes
  useEffect(() => {
    if (open) {
      if (event) {
        form.reset({
          calendar_id: event.calendar_id,
          title: event.title,
          description: event.description || '',
          start_date: new Date(event.start_time),
          start_time: format(new Date(event.start_time), 'HH:mm'),
          end_date: new Date(event.end_time),
          end_time: format(new Date(event.end_time), 'HH:mm'),
          all_day: event.all_day,
          location: event.location || '',
          meeting_url: event.meeting_url || '',
          video_provider: event.meeting_url ? 'manual' : 'none',
          status: event.status,
          contact_id: event.contact_id || null,
          company_id: event.company_id || null,
          notify_whatsapp: false,
        });
        setEntityValue({
          contactId: event.contact_id || null,
          companyId: event.company_id || null,
          leadId: event.lead_id || null,
        });
      } else {
        form.reset({
          calendar_id: calendars[0]?.id || '',
          title: '',
          description: '',
          start_date: defaultDate,
          start_time: format(defaultDate, 'HH:mm'),
          end_date: defaultDate,
          end_time: format(new Date(defaultDate.getTime() + 60 * 60 * 1000), 'HH:mm'),
          all_day: false,
          location: '',
          meeting_url: '',
          video_provider: videoProviders.defaultProvider || 'none',
          status: 'confirmed',
          contact_id: defaultContactId || null,
          company_id: defaultCompanyId || null,
          notify_whatsapp: false,
        });
        setEntityValue({ 
          contactId: defaultContactId || null, 
          companyId: defaultCompanyId || null,
          leadId: defaultLeadId || null,
        });
      }
    }
  }, [open, event, calendars, defaultDate, form, defaultContactId, defaultCompanyId, defaultLeadId]);

  // Buscar telefone do contacto / lead associado para permitir notificação WhatsApp
  useEffect(() => {
    let cancelled = false;
    const fetchPhone = async () => {
      const contactId = entityValue.contactId;
      const leadId = entityValue.leadId;
      if (!contactId && !leadId) {
        if (!cancelled) setContactPhone(null);
        return;
      }
      try {
        if (contactId) {
          const { data } = await supabase
            .from('contacts')
            .select('phone')
            .eq('id', contactId)
            .maybeSingle();
          if (!cancelled) setContactPhone((data?.phone as string | null) || null);
          return;
        }
        if (leadId) {
          const { data } = await supabase
            .from('leads')
            .select('phone')
            .eq('id', leadId)
            .maybeSingle();
          if (!cancelled) setContactPhone((data?.phone as string | null) || null);
        }
      } catch {
        if (!cancelled) setContactPhone(null);
      }
    };
    fetchPhone();
    return () => { cancelled = true; };
  }, [entityValue.contactId, entityValue.leadId]);

  const handleSubmit = async (data: EventFormData) => {
    setIsSubmitting(true);
    try {
      const [startHour, startMin] = data.start_time.split(':').map(Number);
      const [endHour, endMin] = data.end_time.split(':').map(Number);

      const startTime = new Date(data.start_date);
      startTime.setHours(startHour!, startMin, 0, 0);

      const endTime = new Date(data.end_date);
      endTime.setHours(endHour!, endMin, 0, 0);

      let meetingUrl = data.meeting_url;

      // Auto-create video meeting if provider selected
      if (data.video_provider === 'zoom' || data.video_provider === 'google_meet') {
        try {
          const { data: result, error: fnError } = await supabase.functions.invoke('create-video-meeting', {
            body: {
              workspace_id: currentWorkspace?.id,
              provider: data.video_provider,
              meeting: {
                title: data.title,
                start_time: startTime.toISOString(),
                end_time: endTime.toISOString(),
                duration: Math.round((endTime.getTime() - startTime.getTime()) / 60000),
              },
            },
          });
          if (fnError) throw fnError;
          if (result?.meeting_url) {
            meetingUrl = result.meeting_url;
            toast.success(`Link de ${data.video_provider === 'zoom' ? 'Zoom' : 'Google Meet'} criado`);
          }
        } catch (err) {
          console.error('Video meeting creation failed:', err);
          toast.error('Não foi possível criar o link de videoconferência');
        }
      }

      await onSubmit({
        calendar_id: data.calendar_id,
        title: data.title,
        description: data.description,
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        all_day: data.all_day,
        location: data.location,
        meeting_url: meetingUrl,
        status: data.status,
        contact_id: entityValue.contactId || undefined,
        company_id: entityValue.companyId || undefined,
        lead_id: entityValue.leadId || undefined,
      });

      // Notificação por WhatsApp (opcional)
      if (data.notify_whatsapp && contactPhone) {
        try {
          const dateLabel = format(startTime, 'dd/MM/yyyy');
          const timeLabel = data.all_day ? 'Dia inteiro' : `${format(startTime, 'HH:mm')} - ${format(endTime, 'HH:mm')}`;
          const lines = [
            `📅 *${data.title}*`,
            '',
            `🗓️ ${dateLabel}`,
            `⏰ ${timeLabel}`,
          ];
          if (data.location) lines.push(`📍 ${data.location}`);
          if (meetingUrl) lines.push(`🎥 ${meetingUrl}`);
          if (data.description) lines.push('', data.description);
          lines.push('', 'Confirmamos a marcação. Até breve!');
          await sendWhatsApp.mutateAsync({
            contactId: entityValue.contactId || undefined,
            phone: contactPhone,
            messageType: 'text',
            text: lines.join('\n'),
            metadata: { source: 'calendar_event_notification' },
          });
          toast.success('Notificação WhatsApp enviada');
        } catch (err) {
          console.error('WhatsApp notification failed:', err);
          toast.error('Evento criado, mas não foi possível enviar WhatsApp');
        }
      }

      form.reset();
      setEntityValue({ contactId: null, companyId: null });
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (event && onDelete) {
      await onDelete(event.id);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {event ? 'Editar Evento' : 'Novo Evento'}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="calendar_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Calendário</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecionar calendário" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {calendars.filter(c => c.status === 'active').map(calendar => (
                        <SelectItem key={calendar.id} value={calendar.id}>
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: calendar.color }}
                            />
                            {calendar.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Reunião com cliente" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Entity Picker for Contact/Company */}
            <div className="space-y-2">
              <FormLabel className="flex items-center gap-1">
                <User className="h-3 w-3" />
                Cliente/Contacto
              </FormLabel>
              <EntityPicker
                value={entityValue}
                onChange={setEntityValue}
                placeholder="Associar a contacto ou empresa..."
              />
            </div>

            <FormField
              control={form.control}
              name="all_day"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between">
                  <FormLabel>Dia inteiro</FormLabel>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="start_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data início</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              'w-full pl-3 text-left font-normal',
                              !field.value && 'text-muted-foreground'
                            )}
                          >
                            {field.value ? format(field.value, 'dd/MM/yyyy') : 'Selecionar'}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {!form.watch('all_day') && (
                <FormField
                  control={form.control}
                  name="start_time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hora início</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="end_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data fim</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              'w-full pl-3 text-left font-normal',
                              !field.value && 'text-muted-foreground'
                            )}
                          >
                            {field.value ? format(field.value, 'dd/MM/yyyy') : 'Selecionar'}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {!form.watch('all_day') && (
                <FormField
                  control={form.control}
                  name="end_time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hora fim</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição (opcional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Detalhes do evento..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-3">
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      Localização
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="Endereço ou sala" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="video_provider"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      <Video className="h-3 w-3" />
                      Videoconferência
                    </FormLabel>
                    <Select onValueChange={(val) => {
                      field.onChange(val);
                      if (val !== 'manual') form.setValue('meeting_url', '');
                    }} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Sem videoconferência" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">Sem videoconferência</SelectItem>
                        {videoProviders.zoom && (
                          <SelectItem value="zoom">🎥 Zoom (automático)</SelectItem>
                        )}
                        {videoProviders.google_meet && (
                          <SelectItem value="google_meet">📹 Google Meet (automático)</SelectItem>
                        )}
                        <SelectItem value="manual">🔗 Link manual</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.watch('video_provider') === 'manual' && (
                <FormField
                  control={form.control}
                  name="meeting_url"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input placeholder="URL da videochamada" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Estado</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecionar estado" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="confirmed">Confirmado</SelectItem>
                      <SelectItem value="tentative">Tentativo</SelectItem>
                      <SelectItem value="cancelled">Cancelado</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Notificação por WhatsApp */}
            <FormField
              control={form.control}
              name="notify_whatsapp"
              render={({ field }) => {
                const canSend = !!whatsappProvider && !!contactPhone;
                return (
                  <FormItem className="flex items-start justify-between rounded-md border border-border bg-muted/30 p-3">
                    <div className="space-y-1 pr-3">
                      <FormLabel className="flex items-center gap-2 text-sm">
                        <MessageCircle className="h-4 w-4 text-emerald-600" />
                        Notificar por WhatsApp
                      </FormLabel>
                      <p className="text-xs text-muted-foreground">
                        {!whatsappProvider
                          ? 'WhatsApp Pro não está ativo neste workspace.'
                          : !entityValue.contactId && !entityValue.leadId
                            ? 'Associe um contacto ou lead para enviar.'
                            : !contactPhone
                              ? 'O contacto associado não tem telefone registado.'
                              : `Enviar confirmação para ${contactPhone}.`}
                      </p>
                    </div>
                    <FormControl>
                      <Switch
                        checked={!!field.value && canSend}
                        disabled={!canSend}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                );
              }}
            />

            <DialogFooter className="gap-2">
              {event && onDelete && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDelete}
                  className="mr-auto"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Eliminar
                </Button>
              )}
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'A guardar...' : event ? 'Guardar' : 'Criar'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
