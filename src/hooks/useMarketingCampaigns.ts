import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { toast } from 'sonner';
import type { MarketingCampaign, CampaignStatus } from '@/types/marketing';
import { emitKernelEvent } from '@/lib/kernelEmitter';

// Map DB to frontend type
function mapCampaign(row: any): MarketingCampaign {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    name: row.name,
    subject: row.subject,
    previewText: row.preview_text,
    fromName: row.from_name,
    replyTo: row.reply_to,
    bodyHtml: row.body_html,
    bodyText: row.body_text,
    designJson: row.design_json,
    templateId: row.template_id,
    segmentId: row.segment_id,
    status: row.status as CampaignStatus,
    scheduledAt: row.scheduled_at,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    totalRecipients: row.total_recipients || 0,
    sentCount: row.sent_count || 0,
    deliveredCount: row.delivered_count || 0,
    openedCount: row.opened_count || 0,
    clickedCount: row.clicked_count || 0,
    bouncedCount: row.bounced_count || 0,
    complainedCount: row.complained_count || 0,
    unsubscribedCount: row.unsubscribed_count || 0,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    aiInsights: row.ai_insights,
    aiInsightsGeneratedAt: row.ai_insights_generated_at,
    sendHour: row.send_hour,
    linkCount: row.link_count,
    sendMode: row.send_mode || 'immediate',
    batchSize: row.batch_size || 100,
    batchIntervalMinutes: row.batch_interval_minutes || 60,
    sendPaused: row.send_paused || false,
    validationRunAt: row.validation_run_at,
    validatedCount: row.validated_count || 0,
    invalidCount: row.invalid_count || 0,
    suppressedCount: row.suppressed_count || 0,
    queueTotal: row.queue_total || 0,
    queueSent: row.queue_sent || 0,
    queueFailed: row.queue_failed || 0,
    // Editorial workflow
    reviewedAt: row.reviewed_at,
    reviewedBy: row.reviewed_by,
    approvedAt: row.approved_at,
    approvedBy: row.approved_by,
    rejectionReason: row.rejection_reason,
    testSentAt: row.test_sent_at,
    testSentBy: row.test_sent_by,
  };
}

export function useMarketingCampaigns(filters?: { status?: CampaignStatus | undefined }) {
  const { currentWorkspace } = useWorkspace();

  return useQuery({
    queryKey: ['marketing-campaigns', currentWorkspace?.id, filters],
    queryFn: async () => {
      if (!currentWorkspace?.id) return [];

      let query = supabase
        .from('marketing_campaigns')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .order('created_at', { ascending: false });

      if (filters?.status) {
        query = query.eq('status', filters.status);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []).map(mapCampaign);
    },
    enabled: !!currentWorkspace?.id,
  });
}

export function useMarketingCampaign(id: string | undefined) {
  const { currentWorkspace } = useWorkspace();

  return useQuery({
    queryKey: ['marketing-campaign', id],
    queryFn: async () => {
      if (!id || !currentWorkspace?.id) return null;

      const { data, error } = await supabase
        .from('marketing_campaigns')
        .select('*')
        .eq('id', id)
        .eq('workspace_id', currentWorkspace.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
      }

      return mapCampaign(data);
    },
    enabled: !!id && !!currentWorkspace?.id,
  });
}

export function useCreateCampaign() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();

  return useMutation({
    mutationFn: async (data: {
      name: string;
      subject: string;
      previewText?: string | undefined;
      fromName: string;
      replyTo?: string | undefined;
      bodyHtml: string;
      bodyText?: string | undefined;
      designJson?: Record<string, unknown> | null | undefined;
      templateId?: string | undefined;
      segmentId?: string | undefined;
      /** ISO em UTC. Com valor, a campanha fica agendada e o servidor envia à hora marcada. */
      scheduledAt?: string | undefined;
    }) => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user || !currentWorkspace?.id) {
        throw new Error('Não autenticado');
      }

      const { data: result, error } = await supabase
        .from('marketing_campaigns')
        .insert({
          workspace_id: currentWorkspace.id,
          name: data.name,
          subject: data.subject,
          preview_text: data.previewText,
          from_name: data.fromName,
          reply_to: data.replyTo,
          body_html: data.bodyHtml,
          body_text: data.bodyText,
          design_json: data.designJson as any,
          template_id: data.templateId,
          segment_id: data.segmentId,
          created_by: user.user.id,
          status: data.scheduledAt ? 'scheduled' : 'draft',
          scheduled_at: data.scheduledAt ?? null,
        } as never)
        .select()
        .single();

      if (error) throw error;
      return mapCampaign(result);
    },
    onSuccess: (campaign) => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      toast.success(campaign.status === 'scheduled' ? 'Campanha agendada com sucesso' : 'Campanha criada com sucesso');
      console.log('[EMAIL-MKT] CREATED', { campaign_id: campaign.id, name: campaign.name });
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'CAMPAIGN.CREATED',
          entity_kind: 'marketing_campaign',
          entity_id: campaign.id,
          source_module: 'mkt-email-marketing',
          payload: { campaign_id: campaign.id, name: campaign.name, segment_id: campaign.segmentId },
        });
      }
    },
    onError: (error) => {
      console.warn('[EMAIL-MKT] CREATE_FAILED', { error: (error as Error).message });
      toast.error('Erro ao criar campanha');
    },
  });
}

export function useUpdateCampaign() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();

  return useMutation({
    mutationFn: async ({
      id,
      ...data
    }: {
      id: string;
      name?: string | undefined;
      subject?: string | undefined;
      previewText?: string | undefined;
      fromName?: string | undefined;
      replyTo?: string | undefined;
      bodyHtml?: string | undefined;
      bodyText?: string | undefined;
      designJson?: Record<string, unknown> | null | undefined;
      templateId?: string | undefined;
      segmentId?: string | undefined;
      status?: CampaignStatus | undefined;
      scheduledAt?: string | null | undefined;
      sendMode?: string | undefined;
      batchSize?: number | undefined;
      batchIntervalMinutes?: number | undefined;
      reviewedAt?: string | null | undefined;
      reviewedBy?: string | null | undefined;
      approvedAt?: string | null | undefined;
      approvedBy?: string | null | undefined;
      rejectionReason?: string | null | undefined;
      testSentAt?: string | null | undefined;
      testSentBy?: string | null | undefined;
    }) => {
      const updateData: any = {};
      
      if (data.name !== undefined) updateData.name = data.name;
      if (data.subject !== undefined) updateData.subject = data.subject;
      if (data.previewText !== undefined) updateData.preview_text = data.previewText;
      if (data.fromName !== undefined) updateData.from_name = data.fromName;
      if (data.replyTo !== undefined) updateData.reply_to = data.replyTo;
      if (data.bodyHtml !== undefined) updateData.body_html = data.bodyHtml;
      if (data.bodyText !== undefined) updateData.body_text = data.bodyText;
      if (data.designJson !== undefined) updateData.design_json = data.designJson;
      if (data.templateId !== undefined) updateData.template_id = data.templateId;
      if (data.segmentId !== undefined) updateData.segment_id = data.segmentId;
      if (data.status !== undefined) updateData.status = data.status;
      if (data.scheduledAt !== undefined) updateData.scheduled_at = data.scheduledAt;
      if (data.sendMode !== undefined) updateData.send_mode = data.sendMode;
      if (data.batchSize !== undefined) updateData.batch_size = data.batchSize;
      if (data.batchIntervalMinutes !== undefined) updateData.batch_interval_minutes = data.batchIntervalMinutes;
      if (data.reviewedAt !== undefined) updateData.reviewed_at = data.reviewedAt;
      if (data.reviewedBy !== undefined) updateData.reviewed_by = data.reviewedBy;
      if (data.approvedAt !== undefined) updateData.approved_at = data.approvedAt;
      if (data.approvedBy !== undefined) updateData.approved_by = data.approvedBy;
      if (data.rejectionReason !== undefined) updateData.rejection_reason = data.rejectionReason;
      if (data.testSentAt !== undefined) updateData.test_sent_at = data.testSentAt;
      if (data.testSentBy !== undefined) updateData.test_sent_by = data.testSentBy;

      const { data: result, error } = await supabase
        .from('marketing_campaigns')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return mapCampaign(result);
    },
    onSuccess: (campaign, variables) => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['marketing-campaign', variables.id] });
      toast.success('Campanha atualizada');
      const changedFields = Object.keys(variables).filter(k => k !== 'id');
      console.log('[EMAIL-MKT] UPDATED', { campaign_id: variables.id, changed_fields: changedFields });
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'CAMPAIGN.UPDATED',
          entity_kind: 'marketing_campaign',
          entity_id: variables.id,
          source_module: 'mkt-email-marketing',
          payload: { campaign_id: variables.id, changed_fields: changedFields },
        });
      }
    },
    onError: (error) => {
      console.warn('[EMAIL-MKT] UPDATE_FAILED', { error: (error as Error).message });
      toast.error('Erro ao atualizar campanha');
    },
  });
}

/**
 * Agenda, reagenda ou cancela o agendamento de uma campanha.
 *
 * A alteração só é gravada se a campanha ainda estiver no estado esperado: se o agendador
 * já a tiver reclamado (status "sending"), nada muda e o utilizador é avisado. Sem esta
 * condição, reagendar a meio do envio devolveria a campanha a "scheduled" e ela sairia duas vezes.
 */
export function useScheduleCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, scheduledAt }: { id: string; scheduledAt: string | null }) => {
      const allowedFrom = scheduledAt ? ['draft', 'scheduled'] : ['scheduled'];
      const { data, error } = await supabase
        .from('marketing_campaigns')
        .update(
          scheduledAt
            ? { status: 'scheduled', scheduled_at: scheduledAt }
            : { status: 'draft', scheduled_at: null },
        )
        .eq('id', id)
        .in('status', allowedFrom)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('SCHEDULE_CONFLICT');
      }
      return mapCampaign(data[0]);
    },
    onSuccess: (campaign, variables) => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['marketing-campaign', variables.id] });
      toast.success(variables.scheduledAt ? 'Envio agendado' : 'Agendamento cancelado');
      console.log('[EMAIL-MKT] SCHEDULE_CHANGED', { campaign_id: campaign.id, scheduled: Boolean(variables.scheduledAt) });
    },
    onError: (error, variables) => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      if ((error as Error).message === 'SCHEDULE_CONFLICT') {
        toast.error('O envio desta campanha já começou ou o estado mudou. Atualize a lista.');
      } else {
        toast.error(variables.scheduledAt ? 'Não foi possível agendar a campanha' : 'Não foi possível cancelar o agendamento');
      }
    },
  });
}

export function useDeleteCampaign() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('marketing_campaigns')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      toast.success('Campanha eliminada');
      console.log('[EMAIL-MKT] DELETED', { campaign_id: id });
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'CAMPAIGN.DELETED',
          entity_kind: 'marketing_campaign',
          entity_id: id,
          source_module: 'mkt-email-marketing',
          payload: { campaign_id: id },
        });
      }
    },
    onError: (error) => {
      console.warn('[EMAIL-MKT] DELETE_FAILED', { error: (error as Error).message });
      toast.error('Erro ao eliminar campanha');
    },
  });
}

export function useSendCampaign() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();

  return useMutation({
    mutationFn: async (campaignId: string) => {
      const { data, error } = await supabase.functions.invoke('marketing-send-campaign', {
        body: { campaignId },
      });

      if (error) {
        const ctx = (error as any)?.context;
        if (ctx && typeof ctx.json === 'function') {
          const body = await ctx.json().catch(() => null);
          if (body?.message) throw new Error(body.message);
        }
        throw error;
      }
      return data;
    },
    onSuccess: (_, campaignId) => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['marketing-campaign', campaignId] });
      toast.success('Campanha iniciada com sucesso');
      console.log('[EMAIL-MKT] LAUNCHED', { campaign_id: campaignId });
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'CAMPAIGN.LAUNCHED',
          entity_kind: 'marketing_campaign',
          entity_id: campaignId,
          source_module: 'mkt-email-marketing',
          payload: { campaign_id: campaignId },
        });
      }
    },
    onError: (error: any) => {
      console.warn('[EMAIL-MKT] LAUNCH_FAILED', { error: error.message });
      toast.error(error.message || 'Erro ao enviar campanha');
    },
  });
}

export function useCampaignRecipients(campaignId: string | undefined) {
  return useQuery({
    queryKey: ['marketing-recipients', campaignId],
    queryFn: async () => {
      if (!campaignId) return [];

      const { data, error } = await supabase
        .from('marketing_recipients')
        .select('*')
        .eq('campaign_id', campaignId)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      return data || [];
    },
    enabled: !!campaignId,
  });
}

export function useCampaignEvents(campaignId: string | undefined) {
  return useQuery({
    queryKey: ['marketing-events', campaignId],
    queryFn: async () => {
      if (!campaignId) return [];

      const { data, error } = await supabase
        .from('marketing_events')
        .select('*')
        .eq('campaign_id', campaignId)
        .order('occurred_at', { ascending: false })
        .limit(500);

      if (error) throw error;
      return data || [];
    },
    enabled: !!campaignId,
  });
}
