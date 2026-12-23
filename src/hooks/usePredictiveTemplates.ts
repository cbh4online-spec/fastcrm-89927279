import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useWorkspace } from '@/contexts/WorkspaceContext';

// --- Variants ---

export interface TemplateVariant {
  id: string;
  workspace_id: string;
  template_id: string;
  variant_key: string;
  channel: string;
  subject?: string | undefined;
  body: string;
  cta?: string | undefined;
  tone: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function useTemplateVariants(templateId?: string) {
  const { currentWorkspace } = useWorkspace();
  return useQuery({
    queryKey: ['template-variants', templateId, currentWorkspace?.id],
    queryFn: async () => {
      if (!templateId || !currentWorkspace?.id) return [];
      const { data, error } = await supabase
        .from('communication_template_variants' as any)
        .select('*')
        .eq('template_id', templateId)
        .eq('workspace_id', currentWorkspace.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as TemplateVariant[];
    },
    enabled: !!templateId && !!currentWorkspace?.id,
  });
}

export function useCreateVariant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (variant: Omit<TemplateVariant, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('communication_template_variants' as any)
        .insert(variant as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['template-variants'] }),
  });
}

// --- Usage Events ---

export function useLogTemplateEvent() {
  return useMutation({
    mutationFn: async (params: {
      workspace_id: string;
      template_id: string;
      variant_id?: string | undefined;
      conversation_id?: string | undefined;
      message_id?: string | undefined;
      channel?: string | undefined;
      pipeline_stage?: string | undefined;
      lead_id?: string | undefined;
      contact_id?: string | undefined;
      company_id?: string | undefined;
      intent_label?: string | undefined;
      sentiment_label?: string | undefined;
      lead_score?: number | undefined;
      potential_value?: number | undefined;
      event_type: 'inserted' | 'sent' | 'delivered' | 'opened' | 'clicked' | 'replied' | 'opportunity_created' | 'deal_won';
    }) => {
      const { data, error } = await supabase.functions.invoke('template-log-event', { body: params });
      if (error) throw error;
      return data;
    },
  });
}

// --- Stats ---

export function useWorkspaceTemplateStats(templateId?: string) {
  const { currentWorkspace } = useWorkspace();
  return useQuery({
    queryKey: ['workspace-template-stats', currentWorkspace?.id, templateId],
    queryFn: async () => {
      if (!currentWorkspace?.id) return [];
      let query = supabase
        .from('workspace_template_stats' as any)
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .order('score', { ascending: false });
      if (templateId) query = query.eq('template_id', templateId);
      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as unknown as Array<{
        id: string;
        workspace_id: string;
        template_id: string;
        variant_id: string | null;
        channel: string;
        pipeline_stage: string | null;
        industry: string | null;
        tone: string | null;
        samples: number;
        reply_rate: number;
        opportunity_rate: number;
        win_rate: number;
        avg_time_to_reply_minutes: number;
        score: number;
        stage_progression_rate: number;
        weighted_score: number;
        updated_at: string;
      }>;
    },
    enabled: !!currentWorkspace?.id,
  });
}

// --- Predict Best Variant ---

export function usePredictBestVariant() {
  return useMutation({
    mutationFn: async (params: {
      workspace_id: string;
      template_id: string;
      channel?: string | undefined;
      pipeline_stage?: string | undefined;
      industry?: string | undefined;
      lead_score?: number | undefined;
      intent_label?: string | undefined;
      sentiment_label?: string | undefined;
      potential_value?: number | undefined;
    }) => {
      const { data, error } = await supabase.functions.invoke('template-predict-best-variant', { body: params });
      if (error) throw error;
      return data as {
        success: boolean;
        variant_id: string | null;
        variant_key: string;
        score: number;
        confidence: 'low' | 'medium' | 'high';
        rationale: string;
        exploration: boolean;
        revenue_impact_estimate: number;
        opportunity_rate: number;
        win_rate: number;
        alternatives: Array<{
          variant_id: string;
          variant_key: string;
          score: number;
          samples: number;
          reply_rate: number;
          opportunity_rate: number;
          win_rate: number;
        }>;
      };
    },
  });
}

// --- Predictive Rewrite ---

export function usePredictiveCopy() {
  return useMutation({
    mutationFn: async (params: {
      workspace_id: string;
      variant_id?: string | undefined;
      template_id?: string | undefined;
      channel?: string | undefined;
      lead_id?: string | undefined;
      contact_id?: string | undefined;
      crm_variables?: Record<string, string> | undefined;
      smart_variables?: Record<string, string> | undefined;
      intent_label?: string | undefined;
      generate_alternatives?: boolean | undefined;
    }) => {
      const { data, error } = await supabase.functions.invoke('template-generate-predictive-copy', { body: params });
      if (error) throw error;
      return data as {
        success: boolean;
        subject?: string | undefined;
        body: string;
        cta?: string | undefined;
        alternatives?: Array<{ subject?: string | undefined; body: string; cta?: string | undefined }> | undefined;
      };
    },
  });
}
