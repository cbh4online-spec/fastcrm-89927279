import { supabase } from '@/integrations/supabase/client';
import { generateRequestId } from './requestId';

/**
 * Emit a kernel event via the kernel-ingest-event edge function.
 * Fire-and-forget by default. Resolves to whether the event was accepted.
 */
export async function emitKernelEvent(params: {
  workspace_id: string;
  type: string;
  entity_kind: string;
  entity_id: string;
  actor_type?: string | undefined;
  actor_id?: string | undefined;
  payload?: Record<string, unknown> | undefined;
  source_module?: string | undefined;
  source_route?: string | undefined;
  idempotency_key?: string | undefined;
  correlation_id?: string | undefined;
  causation_id?: string | undefined;
  occurred_at?: string | undefined;
  schema_version?: number | undefined;
  metadata?: Record<string, unknown> | undefined;
}): Promise<boolean> {
  try {
    const correlation_id = params.correlation_id ?? generateRequestId();
    const { error } = await supabase.functions.invoke("kernel-ingest-event", {
      body: {
        actor_type: 'user',
        schema_version: 1,
        occurred_at: new Date().toISOString(),
        ...params,
        correlation_id,
      },
    });
    return !error;
  } catch (err) {
    console.warn('[KernelEmitter] Failed to emit event:', (err as Error).message);
    return false;
  }
}
