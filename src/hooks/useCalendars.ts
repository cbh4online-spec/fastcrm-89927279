import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { emitKernelEvent } from '@/lib/kernelEmitter';

export interface Calendar {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  calendar_type: 'client' | 'internal' | 'event';
  status: 'active' | 'inactive';
  group_id: string | null;
  color: string;
  timezone: string;
  default_duration: number;
  buffer_before: number;
  buffer_after: number;
  is_public: boolean;
  settings: Record<string, unknown>;
  created_by: string;
  created_at: string;
  updated_at: string;
  group?: CalendarGroup | undefined;
}

export interface CalendarGroup {
  id: string;
  workspace_id: string;
  name: string;
  color: string;
  icon: string;
  created_at: string;
  updated_at: string;
}

export interface CalendarPermission {
  id: string;
  calendar_id: string;
  user_id: string | null;
  team_id: string | null;
  permission_type: 'view' | 'edit' | 'book' | 'admin';
  created_at: string;
}

export interface CalendarEvent {
  id: string;
  calendar_id: string;
  workspace_id: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  all_day: boolean;
  location: string | null;
  meeting_url: string | null;
  status: 'tentative' | 'confirmed' | 'cancelled';
  recurrence_rule: string | null;
  recurrence_id: string | null;
  contact_id: string | null;
  company_id: string | null;
  lead_id: string | null;
  opportunity_id: string | null;
  attendees: Array<{ id: string; name: string; email: string; status: string }>;
  reminders: Array<{ type: string; minutes: number }>;
  metadata: Record<string, unknown>;
  created_by: string;
  created_at: string;
  updated_at: string;
  calendar?: Calendar | undefined;
  contact?: { id: string; name: string } | null | undefined;
  company?: { id: string; name: string } | null | undefined;
  lead?: { id: string; name: string } | null | undefined;
}

export interface CreateCalendarData {
  name: string;
  description?: string | undefined;
  calendar_type: 'client' | 'internal' | 'event';
  group_id?: string | undefined;
  color?: string | undefined;
  timezone?: string | undefined;
  default_duration?: number | undefined;
  buffer_before?: number | undefined;
  buffer_after?: number | undefined;
  is_public?: boolean | undefined;
}

export interface CreateEventData {
  calendar_id: string;
  title: string;
  description?: string | undefined;
  start_time: string;
  end_time: string;
  all_day?: boolean | undefined;
  location?: string | undefined;
  meeting_url?: string | undefined;
  status?: 'tentative' | 'confirmed' | 'cancelled' | undefined;
  contact_id?: string | undefined;
  company_id?: string | undefined;
  lead_id?: string | undefined;
  opportunity_id?: string | undefined;
  attendees?: Array<{ id: string; name: string; email: string; status: string }> | undefined;
  reminders?: Array<{ type: string; minutes: number }> | undefined;
}

export function useCalendars() {
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const [calendars, setCalendars] = useState<Calendar[]>([]);
  const [groups, setGroups] = useState<CalendarGroup[]>([]);
  const [selectedCalendarIds, setSelectedCalendarIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCalendars = useCallback(async () => {
    if (!currentWorkspace?.id) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const { data, error: fetchError } = await supabase
        .from('calendars')
        .select(`
          *,
          group:calendar_groups(*)
        `)
        .eq('workspace_id', currentWorkspace.id)
        .order('name');

      if (fetchError) throw fetchError;
      
      const calendarsData = (data || []) as unknown as Calendar[];
      setCalendars(calendarsData);
      // Auto-select all active calendars
      setSelectedCalendarIds(
        calendarsData
          .filter(c => c.status === 'active')
          .map(c => c.id)
      );
    } catch (err) {
      console.error('Error fetching calendars:', err);
      setError('Erro ao carregar calendários');
    } finally {
      setIsLoading(false);
    }
  }, [currentWorkspace?.id]);

  const fetchGroups = useCallback(async () => {
    if (!currentWorkspace?.id) return;
    
    try {
      const { data, error: fetchError } = await supabase
        .from('calendar_groups')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .order('name');

      if (fetchError) throw fetchError;
      setGroups(data as CalendarGroup[] || []);
    } catch (err) {
      console.error('Error fetching calendar groups:', err);
    }
  }, [currentWorkspace?.id]);

  useEffect(() => {
    fetchCalendars();
    fetchGroups();
  }, [fetchCalendars, fetchGroups]);

  const createCalendar = async (data: CreateCalendarData): Promise<Calendar | null> => {
    if (!currentWorkspace?.id || !user?.id) return null;

    try {
      const { data: calendar, error: createError } = await supabase
        .from('calendars')
        .insert({
          ...data,
          workspace_id: currentWorkspace.id,
          created_by: user.id,
        } as never)
        .select(`*, group:calendar_groups(*)`)
        .single();

      if (createError) throw createError;

      // Add user as owner
      await supabase
        .from('calendar_user_assignments')
        .insert({
          calendar_id: calendar.id,
          user_id: user.id,
          is_owner: true,
        });

      console.log(`[CALENDAR] Calendar created: ${calendar.id}`);
      emitKernelEvent({
        workspace_id: currentWorkspace.id,
        type: 'CALENDAR.CREATED',
        entity_kind: 'calendar',
        entity_id: calendar.id,
        source_module: 'core-calendar',
        payload: { name: data.name, calendar_type: data.calendar_type },
      });

      toast.success('Calendário criado com sucesso');
      await fetchCalendars();
      return calendar as unknown as Calendar;
    } catch (err) {
      console.warn('[CALENDAR] CALENDAR_CREATE_FAILED', err);
      toast.error('Erro ao criar calendário');
      return null;
    }
  };

  const updateCalendar = async (id: string, data: Partial<CreateCalendarData>): Promise<boolean> => {
    try {
      const { error: updateError } = await supabase
        .from('calendars')
        .update(data as never)
        .eq('id', id);

      if (updateError) throw updateError;

      console.log(`[CALENDAR] Calendar updated: ${id}`);
      emitKernelEvent({
        workspace_id: currentWorkspace!.id,
        type: 'CALENDAR.UPDATED',
        entity_kind: 'calendar',
        entity_id: id,
        source_module: 'core-calendar',
      });

      toast.success('Calendário atualizado');
      await fetchCalendars();
      return true;
    } catch (err) {
      console.warn('[CALENDAR] CALENDAR_UPDATE_FAILED', err);
      toast.error('Erro ao atualizar calendário');
      return false;
    }
  };

  const deleteCalendar = async (id: string): Promise<boolean> => {
    try {
      const { error: deleteError } = await supabase
        .from('calendars')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      console.log(`[CALENDAR] Calendar deleted: ${id}`);
      emitKernelEvent({
        workspace_id: currentWorkspace!.id,
        type: 'CALENDAR.DELETED',
        entity_kind: 'calendar',
        entity_id: id,
        source_module: 'core-calendar',
      });

      toast.success('Calendário eliminado');
      await fetchCalendars();
      return true;
    } catch (err) {
      console.warn('[CALENDAR] CALENDAR_DELETE_FAILED', err);
      toast.error('Erro ao eliminar calendário');
      return false;
    }
  };

  const createGroup = async (name: string, color: string = '#3B82F6'): Promise<CalendarGroup | null> => {
    if (!currentWorkspace?.id) return null;

    try {
      const { data, error: createError } = await supabase
        .from('calendar_groups')
        .insert({
          name,
          color,
          workspace_id: currentWorkspace.id,
        })
        .select()
        .single();

      if (createError) throw createError;

      toast.success('Grupo criado');
      await fetchGroups();
      return data as CalendarGroup;
    } catch (err) {
      console.error('Error creating group:', err);
      toast.error('Erro ao criar grupo');
      return null;
    }
  };

  const toggleCalendarSelection = (calendarId: string) => {
    setSelectedCalendarIds(prev => 
      prev.includes(calendarId)
        ? prev.filter(id => id !== calendarId)
        : [...prev, calendarId]
    );
  };

  const selectAllCalendars = () => {
    setSelectedCalendarIds(calendars.filter(c => c.status === 'active').map(c => c.id));
  };

  const deselectAllCalendars = () => {
    setSelectedCalendarIds([]);
  };

  return {
    calendars,
    groups,
    selectedCalendarIds,
    isLoading,
    error,
    createCalendar,
    updateCalendar,
    deleteCalendar,
    createGroup,
    toggleCalendarSelection,
    selectAllCalendars,
    deselectAllCalendars,
    refresh: fetchCalendars,
  };
}
