import mitt from 'mitt';
import { supabase } from '@/integrations/supabase/client';

// Event type union from PRD
export type ContextEventType =
  | 'system.booted'
  | 'system.tick'
  | 'context.block.created'
  | 'context.block.updated'
  | 'context.block.verified'
  | 'context.block.archived'
  | 'dependency.created'
  | 'dependency.deleted'
  | 'offer.changed'
  | 'drift.computed'
  | 'drift.threshold.crossed'
  | 'impact.calculated'
  | 'task.created'
  | 'task.completed'
  | 'alert.created'
  | 'alert.read'
  | 'brief.generated'
  | 'command.executed'
  // ── Omnichannel Command Center (Fase 1L) ──
  | 'communication.channel.created'
  | 'communication.channel.connected'
  | 'communication.channel.error'
  | 'communication.message.received'
  | 'communication.message.sent'
  | 'communication.conversation.created'
  | 'communication.conversation.updated'
  | 'communication.conversation.assigned'
  | 'communication.conversation.resolved'
  | 'communication.form.submitted'
  | 'communication.chat.message_received'
  | 'communication.email.received'
  | 'communication.phone.call_logged'
  | 'communication.omnichannel.timeline_updated';

export interface EventPayload {
  workspace_id: string;
  actor_user_id?: string | undefined;
  entity_type?: string | undefined;
  entity_id?: string | undefined;
  correlation_id?: string | undefined;
  meta?: Record<string, unknown> | undefined;
  data?: Record<string, unknown> | undefined;
}

type Events = {
  [K in ContextEventType]: EventPayload;
};

export const eventBus = mitt<Events>();

export function emitAndPersist(type: ContextEventType, payload: EventPayload) {
  const correlation_id = payload.correlation_id ?? crypto.randomUUID();
  const enriched = { ...payload, correlation_id };

  // Emit to in-memory listeners
  eventBus.emit(type, enriched);

  // Persist async (fire-and-forget)
  supabase
    .from('context_event_log')
    .insert([{
      workspace_id: enriched.workspace_id,
      type,
      actor_user_id: enriched.actor_user_id ?? null,
      entity_type: enriched.entity_type ?? null,
      entity_id: enriched.entity_id ?? null,
      payload_json: JSON.parse(JSON.stringify(enriched)),
      correlation_id,
    }])
    .then(({ error }) => {
      if (error) console.warn('[EventBus] persist failed:', error.message);
    });
}
