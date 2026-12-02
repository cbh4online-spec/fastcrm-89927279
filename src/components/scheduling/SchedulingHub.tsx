import { useState, useMemo } from 'react';
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, addMonths, subMonths, isSameDay, isWithinInterval, isSameMonth, min as minDate, max as maxDate } from 'date-fns';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import {
  CalendarDays,
  Clock,
  Briefcase,
  CalendarClock,
  Plus,
  RefreshCw,
  Settings,
  MoreHorizontal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

// Calendar components
import { useCalendars, type Calendar, type CalendarEvent, type CreateCalendarData, type CreateEventData } from '@/hooks/useCalendars';
import { useCalendarEvents } from '@/hooks/useCalendarEvents';
import { CalendarSidebar } from '@/components/calendars/CalendarSidebar';
import { CalendarGlobalView } from '@/components/calendars/CalendarGlobalView';
import { CalendarCreateModal } from '@/components/calendars/CalendarCreateModal';
import { CalendarEventModal } from '@/components/calendars/CalendarEventModal';

// Meetings components
import { MeetingsDashboard } from '@/components/meetings/MeetingsDashboard';

// Services components
import { ServicesDashboard } from '@/components/services/ServicesDashboard';

// Availability components
import { AvailabilityDashboard } from '@/components/availability/AvailabilityDashboard';

// Booking pages
import { BookingPagesTab } from '@/components/scheduling/BookingPagesTab';

// New premium components
import { SchedulingAnalytics } from '@/components/scheduling/SchedulingAnalytics';
import { EmbedWidgetGenerator } from '@/components/scheduling/EmbedWidgetGenerator';
import { OccupancyMapView } from '@/components/scheduling/OccupancyMapView';

// Common components
import { IXEntityTabs, type IXTabDef } from '@/components/entity/ix/IXEntityTabs';

import { Loader2 } from 'lucide-react';


type TabValue = 'calendar' | 'meetings' | 'services' | 'availability' | 'booking-links' | 'analytics' | 'embed' | 'occupancy';

const pageTabs: IXTabDef[] = [
  { id: 'calendar', label: 'Calendário' },
  { id: 'meetings', label: 'Reuniões' },
  { id: 'services', label: 'Serviços' },
  { id: 'availability', label: 'Disponibilidade' },
  { id: 'booking-links', label: 'Links' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'embed', label: 'Embed' },
  { id: 'occupancy', label: 'Ocupação' },
];


export function SchedulingHub() {
  const [activeTab, setActiveTab] = useState<TabValue>('calendar');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingCalendar, setEditingCalendar] = useState<Calendar | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [defaultEventDate, setDefaultEventDate] = useState<Date>(new Date());

  const [searchValue, setSearchValue] = useState('');

  const {
    calendars,
    groups,
    selectedCalendarIds,
    isLoading: calendarsLoading,
    createCalendar,
    updateCalendar,
    deleteCalendar,
    toggleCalendarSelection,
    selectAllCalendars,
    deselectAllCalendars,
    refresh: refreshCalendars,
  } = useCalendars();

  // Período carregado: o mês visível ±1 mês, alargado sempre à semana atual (para «Hoje» e «Esta semana»).
  const dateRange = useMemo(() => {
    const today = new Date();
    const monthStart = startOfMonth(subMonths(currentDate, 1));
    const monthEnd = endOfMonth(addMonths(currentDate, 1));
    return {
      start: minDate([startOfWeek(monthStart, { weekStartsOn: 1 }), startOfWeek(today, { weekStartsOn: 1 })]),
      end: maxDate([endOfWeek(monthEnd, { weekStartsOn: 1 }), endOfWeek(today, { weekStartsOn: 1 })]),
    };
  }, [currentDate]);

  const {
    events,
    isLoading: eventsLoading,
    createEvent,
    updateEvent,
    deleteEvent,
    refresh: refreshEvents,
  } = useCalendarEvents(selectedCalendarIds, dateRange);

  // Pesquisa por título, descrição, local ou contacto associado
  const visibleEvents = useMemo(() => {
    const q = searchValue.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!q) return events;
    return events.filter((e) =>
      [e.title, e.description, e.location, e.lead?.name, e.contact?.name, e.company?.name]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)),
    );
  }, [events, searchValue]);

  const handleRefresh = async () => {
    await Promise.all([refreshCalendars(), refreshEvents()]);
    toast.success('Calendário atualizado');
  };

  const handleCreateCalendar = () => {
    setEditingCalendar(null);
    setShowCalendarModal(true);
  };

  const handleEditCalendar = (calendar: Calendar) => {
    setEditingCalendar(calendar);
    setShowCalendarModal(true);
  };

  const handleSubmitCalendar = async (data: CreateCalendarData) => {
    if (editingCalendar) {
      await updateCalendar(editingCalendar.id, data);
    } else {
      await createCalendar(data);
    }
  };

  const handleCreateEvent = (date: Date) => {
    // Sem calendários não é possível criar eventos: abre logo a criação do primeiro calendário.
    if (calendars.length === 0) {
      toast.info('Crie primeiro um calendário para poder marcar eventos.');
      handleCreateCalendar();
      return;
    }
    setEditingEvent(null);
    setDefaultEventDate(date);
    setShowEventModal(true);
  };

  const handleEventClick = (event: CalendarEvent) => {
    setEditingEvent(event);
    setShowEventModal(true);
  };

  const handleSubmitEvent = async (data: CreateEventData) => {
    if (editingEvent) {
      await updateEvent(editingEvent.id, data);
    } else {
      await createEvent(data);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    await deleteEvent(id);
  };

  // Indicadores: mês visível, hoje e semana atual (segunda a domingo)
  const stats = useMemo(() => {
    const now = new Date();
    const week = { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
    return {
      month: events.filter((e) => isSameMonth(new Date(e.start_time), currentDate)).length,
      calendars: calendars.length,
      today: events.filter((e) => isSameDay(new Date(e.start_time), now)).length,
      week: events.filter((e) => isWithinInterval(new Date(e.start_time), week)).length,
    };
  }, [events, calendars, currentDate]);

  if (calendarsLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const getActionForTab = () =>
    activeTab === 'calendar'
      ? { label: 'Novo evento', onClick: () => handleCreateEvent(currentDate) }
      : undefined;

  return (
    <div className="flex h-full -m-6">
      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* IX Header */}
        <header className="px-6 pt-6 pb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">Centro de Agendamento</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {stats.calendars} {stats.calendars === 1 ? 'calendário' : 'calendários'} · {stats.month} {stats.month === 1 ? 'evento' : 'eventos'} no mês visível
              </p>
            </div>
            <div className="flex items-center gap-2">
              {getActionForTab() && (
                <Button onClick={getActionForTab()!.onClick} className="gap-2">
                  <Plus className="h-4 w-4" />
                  {getActionForTab()!.label}
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onClick={handleCreateCalendar}>
                    <Settings className="h-4 w-4 mr-2" /> Novo calendário
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleRefresh}>
                    <RefreshCw className="h-4 w-4 mr-2" /> Atualizar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* IX Tabs */}
        <IXEntityTabs
          tabs={pageTabs}
          activeId={activeTab}
          onChange={(id) => setActiveTab(id as TabValue)}
          className="px-6"
        />

        {/* KPI Tiles - neutral */}
        <div className="px-6 pt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Hoje', value: stats.today, Icon: Clock },
            { label: 'Esta semana', value: stats.week, Icon: Briefcase },
            { label: 'No mês visível', value: stats.month, Icon: CalendarDays },
            { label: 'Calendários', value: stats.calendars, Icon: CalendarClock },
          ].map(({ label, value, Icon }) => (
            <div key={label} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
                  <p className="mt-2 text-2xl font-bold text-foreground">{value}</p>
                </div>
                <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 pt-4 flex-1 flex flex-col min-h-0">


        {/* Barra do calendário: pesquisa, novo calendário e atualizar */}
        {activeTab === 'calendar' && calendars.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Input
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Pesquisar eventos por título, local ou contacto"
              className="h-9 w-full max-w-sm"
              aria-label="Pesquisar eventos"
            />
            <div className="ml-auto flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleCreateCalendar} className="gap-2">
                <Plus className="h-4 w-4" />
                Novo calendário
              </Button>
              <Button variant="ghost" size="sm" onClick={handleRefresh} className="gap-2" aria-label="Atualizar calendário" title="Atualizar">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Tab Content */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'calendar' && calendars.length === 0 && (
            <div className="flex h-full items-start justify-center pt-10">
              <div className="max-w-md rounded-2xl border border-dashed border-border bg-card p-8 text-center">
                <CalendarDays className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                <h2 className="text-lg font-semibold">Ainda não tem calendários</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Os eventos ficam sempre dentro de um calendário (por exemplo «Reuniões», «Formações» ou o nome de quem atende).
                  Crie o primeiro para começar a marcar.
                </p>
                <Button className="mt-5 gap-2" onClick={handleCreateCalendar}>
                  <Plus className="h-4 w-4" />
                  Criar o primeiro calendário
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'calendar' && calendars.length > 0 && (
            <div className="flex h-full gap-4">
              <CalendarSidebar
                calendars={calendars}
                groups={groups}
                selectedCalendarIds={selectedCalendarIds}
                onToggleCalendar={toggleCalendarSelection}
                onSelectAll={selectAllCalendars}
                onDeselectAll={deselectAllCalendars}
                onCreateCalendar={handleCreateCalendar}
                onEditCalendar={handleEditCalendar}
              />
              <div className="flex-1">
                <CalendarGlobalView
                  events={visibleEvents}
                  currentDate={currentDate}
                  onDateChange={setCurrentDate}
                  hideCreateButton
                  calendars={calendars}
                  groups={groups}
                  selectedCalendarIds={selectedCalendarIds}
                  onCreateEvent={handleCreateEvent}
                  onEventClick={handleEventClick}
                />
              </div>
            </div>
          )}

          {activeTab === 'meetings' && (
            <div className="h-full overflow-auto">
              <MeetingsDashboard />
            </div>
          )}

          {activeTab === 'services' && (
            <div className="h-full overflow-auto">
              <ServicesDashboard />
            </div>
          )}

          {activeTab === 'availability' && (
            <div className="h-full overflow-auto">
              <AvailabilityDashboard />
            </div>
          )}

          {activeTab === 'booking-links' && (
            <div className="h-full overflow-auto">
              <BookingPagesTab calendars={calendars} />
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="h-full overflow-auto">
              <SchedulingAnalytics />
            </div>
          )}

          {activeTab === 'embed' && (
            <div className="h-full overflow-auto">
              <EmbedWidgetGenerator />
            </div>
          )}

          {activeTab === 'occupancy' && (
            <div className="h-full overflow-auto">
              <OccupancyMapView
                calendars={calendars}
                events={events}
                isLoading={eventsLoading}
              />
            </div>
          )}
        </div>
        </div>
      </div>


      {/* Modals */}
      <CalendarCreateModal
        open={showCalendarModal}
        onOpenChange={setShowCalendarModal}
        groups={groups}
        calendar={editingCalendar}
        onSubmit={handleSubmitCalendar}
        onDelete={deleteCalendar}
      />

      <CalendarEventModal
        open={showEventModal}
        onOpenChange={setShowEventModal}
        calendars={calendars}
        event={editingEvent}
        defaultDate={defaultEventDate}
        onSubmit={handleSubmitEvent}
        onDelete={handleDeleteEvent}
      />
    </div>
  );
}
