import { useCallback, useEffect } from 'react';
import { useConsent } from '@/modules/growth-seo/hooks/useConsent';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import {
  safePush,
  isProdEnvironment,
  getDeviceType,
  getEnvironment,
  bucketizeValue,
  bucketizeTime,
  bucketizeScore,
  bucketizeCount,
  bucketizeDays,
} from '@/lib/analyticsHelpers';

const APP_VERSION = '3.0.0';

// ── Internal push wrapper ──

function useSafePush() {
  const { consent } = useConsent();
  const isProd = isProdEnvironment();

  return useCallback(
    (event: string, data: Record<string, unknown>) => {
      safePush(event, data, { consentAnalytics: consent.analytics, isProd });
    },
    [consent.analytics, isProd]
  );
}

// ── Main Hook ──

export function useCRMAnalytics() {
  const push = useSafePush();
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const { plan } = useSubscription();

  // ── Session Context (once per session) ──
  useEffect(() => {
    if (!currentWorkspace?.id || !user?.id) return;
    if (sessionStorage.getItem('crm_ctx_sent')) return;

    push('crm.session_start', {
      workspace_id: currentWorkspace.id,
      user_id: user.id,
      role: currentWorkspace.role,
      plan,
      env: getEnvironment(),
      app_version: APP_VERSION,
      device_type: getDeviceType(),
      locale: navigator.language,
    });

    sessionStorage.setItem('crm_ctx_sent', '1');
  }, [currentWorkspace?.id, user?.id, currentWorkspace?.role, plan, push]);

  // ════════════════════════════════════════
  //  INBOX 3.0
  // ════════════════════════════════════════

  const trackInboxOpened = useCallback(
    (data: {
      total_conversations: number;
      requires_response_count: number;
      follow_up_count: number;
      active_opportunity_count: number;
      sla_risk_count: number;
    }) => {
      push('inbox.opened', data);
    },
    [push]
  );

  const trackConversationOpened = useCallback(
    (data: {
      priority_score: number;
      sla_risk: boolean;
      pipeline_stage?: string | undefined;
      potential_value?: number | undefined;
      conversion_probability?: number | undefined;
      channel: string;
    }) => {
      push('conversation.opened', {
        priority_score: data.priority_score,
        sla_risk: data.sla_risk,
        pipeline_stage: data.pipeline_stage,
        potential_value_bucket: bucketizeValue(data.potential_value || 0),
        conversion_probability_bucket: bucketizeScore(data.conversion_probability || 0),
        channel: data.channel,
      });
    },
    [push]
  );

  const trackConversationReplied = useCallback(
    (data: {
      response_time_minutes: number;
      ai_used: boolean;
      template_used: boolean;
      follow_up_scheduled: boolean;
    }) => {
      push('conversation.replied', {
        response_time_bucket: bucketizeTime(data.response_time_minutes),
        ai_used: data.ai_used,
        template_used: data.template_used,
        follow_up_scheduled: data.follow_up_scheduled,
      });
    },
    [push]
  );

  const trackConversationConverted = useCallback(
    (data: {
      days_to_convert: number;
      used_ai_in_thread: boolean;
      used_template: boolean;
      priority_score_at_start: number;
    }) => {
      push('conversation.converted', {
        days_to_convert: bucketizeDays(data.days_to_convert),
        used_ai_in_thread: data.used_ai_in_thread,
        used_template: data.used_template,
        priority_score_at_start: data.priority_score_at_start,
      });
    },
    [push]
  );

  // ════════════════════════════════════════
  //  TEMPLATES 2.0
  // ════════════════════════════════════════

  const trackTemplateCreated = useCallback(
    (data: { structure_type: string; channel: string; is_dynamic: boolean }) => {
      push('template.created', data);
    },
    [push]
  );

  const trackTemplateUsed = useCallback(
    (data: {
      structure_type: string;
      dynamic: boolean;
      ai_adapted: boolean;
      pipeline_stage_when_used?: string | undefined;
      lead_score?: number | undefined;
    }) => {
      push('template.used', {
        structure_type: data.structure_type,
        dynamic: data.dynamic,
        ai_adapted: data.ai_adapted,
        pipeline_stage_when_used: data.pipeline_stage_when_used,
        lead_score_bucket: bucketizeScore(data.lead_score || 0),
      });
    },
    [push]
  );

  const trackTemplateConversion = useCallback(
    (data: {
      days_to_conversion: number;
      structure_type: string;
      dynamic: boolean;
      channel: string;
    }) => {
      push('template.conversion', {
        days_to_conversion: bucketizeDays(data.days_to_conversion),
        structure_type: data.structure_type,
        dynamic: data.dynamic,
        channel: data.channel,
      });
    },
    [push]
  );

  // ════════════════════════════════════════
  //  CRM CORE
  // ════════════════════════════════════════

  const trackLeadCreated = useCallback(
    (data: { source_type: string; industry_segment?: string | undefined; lead_score?: number | undefined }) => {
      push('lead.created', {
        source_type: data.source_type,
        industry_segment: data.industry_segment,
        lead_score_bucket: bucketizeScore(data.lead_score || 0),
      });
    },
    [push]
  );

  const trackLeadMovedPipeline = useCallback(
    (data: { from_stage: string; to_stage: string; days_in_previous_stage: number }) => {
      push('lead.moved_pipeline', {
        from_stage: data.from_stage,
        to_stage: data.to_stage,
        days_in_previous_stage: bucketizeDays(data.days_in_previous_stage),
      });
    },
    [push]
  );

  const trackOpportunityCreated = useCallback(
    (data: { value?: number | undefined; industry_segment?: string | undefined; origin: string }) => {
      push('opportunity.created', {
        value_bucket: bucketizeValue(data.value || 0),
        industry_segment: data.industry_segment,
        origin: data.origin,
      });
    },
    [push]
  );

  // ════════════════════════════════════════
  //  AI MODULES
  // ════════════════════════════════════════

  const trackAISuggestionGenerated = useCallback(
    (data: { context: string; intent_detected?: string | undefined; recommended_tone?: string | undefined }) => {
      push('ai.suggestion.generated', data);
    },
    [push]
  );

  const trackAISuggestionAccepted = useCallback(
    (data: { context: string; tone_used?: string | undefined; edited_before_send: boolean }) => {
      push('ai.suggestion.accepted', data);
    },
    [push]
  );

  const trackAISuggestionRejected = useCallback(
    (data: { context: string; intent_detected?: string | undefined }) => {
      push('ai.suggestion.rejected', data);
    },
    [push]
  );

  // ════════════════════════════════════════
  //  AUTOMATIONS
  // ════════════════════════════════════════

  const trackAutomationCreated = useCallback(
    (data: { trigger_type: string; actions_count: number }) => {
      push('automation.created', {
        trigger_type: data.trigger_type,
        actions_count: data.actions_count,
        complexity_bucket: bucketizeCount(data.actions_count),
      });
    },
    [push]
  );

  const trackAutomationTriggered = useCallback(
    (data: { trigger_type: string; success: boolean }) => {
      push('automation.triggered', data);
    },
    [push]
  );

  // ════════════════════════════════════════
  //  BILLING
  // ════════════════════════════════════════

  const trackCheckoutStarted = useCallback(
    (data: { plan_type: string; upgrade_from_plan?: string | undefined }) => {
      push('checkout.started', data);
    },
    [push]
  );

  const trackCheckoutCompleted = useCallback(
    (data: { plan_type: string; billing_cycle: string }) => {
      push('checkout.completed', data);
    },
    [push]
  );

  // ════════════════════════════════════════
  //  ECOMMERCE / MQPC
  // ════════════════════════════════════════

  const trackMQPCOpen = useCallback(() => {
    push('mqpc.open', { device_type: getDeviceType() });
  }, [push]);

  const trackMQPCImageUploadSuccess = useCallback(
    (data: { images_count: number }) => {
      push('mqpc.image_upload_success', { images_count: data.images_count });
    },
    [push]
  );

  const trackMQPCCreatedDraft = useCallback(
    (data: { images_count: number; has_ai: boolean; category_id: string; channel: string }) => {
      push('mqpc.created_draft', data);
    },
    [push]
  );

  const trackMQPCCreatedActive = useCallback(
    (data: { images_count: number; has_ai: boolean; category_id: string; channel: string }) => {
      push('mqpc.created_active', data);
    },
    [push]
  );

  const trackMQPCAIImproveClicked = useCallback(() => {
    push('mqpc.ai_improve_clicked', { device_type: getDeviceType() });
  }, [push]);

  const trackMQPCAIImproveSuccess = useCallback(() => {
    push('mqpc.ai_improve_success', { device_type: getDeviceType() });
  }, [push]);

  const trackMQPCPublishClicked = useCallback(
    (data: { product_id: string }) => {
      push('mqpc.publish_clicked', { product_id: data.product_id });
    },
    [push]
  );

  // ── Extension Packs ──

  const trackPackViewed = useCallback(
    (data: { pack_id: string; pack_name: string; required_plan: string }) => {
      push('pack.viewed', data);
    },
    [push]
  );

  const trackPackInstallStarted = useCallback(
    (data: { pack_id: string; pack_name: string; modules_count: number; already_installed: number }) => {
      push('pack.install_started', data);
    },
    [push]
  );

  const trackPackInstallCompleted = useCallback(
    (data: { pack_id: string; pack_name: string; modules_installed: number; duration_ms: number }) => {
      push('pack.install_completed', data);
    },
    [push]
  );

  const trackPackUpgradePrompted = useCallback(
    (data: { pack_id: string; pack_name: string; required_plan: string; current_plan: string }) => {
      push('pack.upgrade_prompted', data);
    },
    [push]
  );

  // ════════════════════════════════════════
  //  INTELLIGENCE
  // ════════════════════════════════════════

  const trackIntelligencePanelOpened = useCallback(
    (data: { health_label: string; health_score: number }) => {
      push('intelligence.panel_opened', {
        health_label: data.health_label,
        health_score_bucket: bucketizeScore(data.health_score),
        device_type: getDeviceType(),
      });
    },
    [push]
  );

  const trackNBAClicked = useCallback(
    (data: { nba_type: string; health_label: string; action: 'create_task' | 'execute' }) => {
      push('intelligence.nba_clicked', data);
    },
    [push]
  );

  const trackTaskCreatedFromIntelligence = useCallback(
    (data: { nba_type: string; health_label: string; suggested_due_days: number }) => {
      push('intelligence.task_created', {
        nba_type: data.nba_type,
        health_label: data.health_label,
        suggested_due_days_bucket: bucketizeDays(data.suggested_due_days),
      });
    },
    [push]
  );

  // ════════════════════════════════════════
  //  ONBOARDING
  // ════════════════════════════════════════

  const trackOnboardingStepCompleted = useCallback(
    (data: { step: string; duration_ms: number }) => {
      push('onboarding.step_completed', {
        step: data.step,
        duration_ms_bucket: bucketizeTime(data.duration_ms / 60000),
      });
    },
    [push]
  );

  const trackOnboardingCompleted = useCallback(
    (data: { segment: string; duration_ms: number; bundle_activated: boolean }) => {
      push('onboarding.completed', {
        segment: data.segment,
        duration_ms: data.duration_ms,
        bundle_activated: data.bundle_activated,
      });
    },
    [push]
  );

  const trackOnboardingSkipped = useCallback(
    (data: { last_step: string }) => {
      push('onboarding.skipped', data);
    },
    [push]
  );

  const trackBundleActivated = useCallback(
    (data: { bundle_id: string; modules_count: number }) => {
      push('onboarding.bundle_activated', data);
    },
    [push]
  );

  return {
    // Inbox
    trackInboxOpened,
    trackConversationOpened,
    trackConversationReplied,
    trackConversationConverted,
    // Templates
    trackTemplateCreated,
    trackTemplateUsed,
    trackTemplateConversion,
    // CRM
    trackLeadCreated,
    trackLeadMovedPipeline,
    trackOpportunityCreated,
    // AI
    trackAISuggestionGenerated,
    trackAISuggestionAccepted,
    trackAISuggestionRejected,
    // Automations
    trackAutomationCreated,
    trackAutomationTriggered,
    // Billing
    trackCheckoutStarted,
    trackCheckoutCompleted,
    // MQPC
    trackMQPCOpen,
    trackMQPCImageUploadSuccess,
    trackMQPCCreatedDraft,
    trackMQPCCreatedActive,
    trackMQPCAIImproveClicked,
    trackMQPCAIImproveSuccess,
    trackMQPCPublishClicked,
    // Extension Packs
    trackPackViewed,
    trackPackInstallStarted,
    trackPackInstallCompleted,
    trackPackUpgradePrompted,
    // Intelligence
    trackIntelligencePanelOpened,
    trackNBAClicked,
    trackTaskCreatedFromIntelligence,
    // Onboarding
    trackOnboardingStepCompleted,
    trackOnboardingCompleted,
    trackOnboardingSkipped,
    trackBundleActivated,
  };
}
