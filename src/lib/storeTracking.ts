/**
 * Store Tracking Event Helper
 * 
 * Fires events to `store_tracking_events` table, respecting GDPR consent.
 * Can be called from any store component or hook.
 */
import { currentStorePathname } from "@/lib/store/storeShortPath";
import { supabase } from "@/integrations/supabase/client";
import { storeAnalyticsAllowed } from "@/lib/store/storeConsent";

const SESSION_KEY = "store_view_session_id";

function getSessionId(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

/**
 * Track a store interaction event.
 * Only fires after the visitor accepts analytics in the store cookie notice.
 */
export function trackStoreEvent(
  workspaceId: string,
  eventType: string,
  eventData: Record<string, unknown> = {},
) {
  if (!storeAnalyticsAllowed()) return;

  const sessionId = getSessionId();
  if (!sessionId || !workspaceId) return;

  // Sanitize event data — remove PII fields
  const BLOCKED = new Set(["email", "phone", "name", "address", "password", "token", "secret"]);
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(eventData)) {
    if (!BLOCKED.has(k.toLowerCase()) && (typeof v === "string" || typeof v === "number" || typeof v === "boolean" || v === null)) {
      clean[k] = v;
    }
  }

  (supabase as any)
    .from("store_tracking_events")
    .insert({
      workspace_id: workspaceId,
      session_id: sessionId,
      event_type: eventType,
      event_data: clean,
      page_url: currentStorePathname(),
    })
    .then(({ error }: any) => {
      if (error) console.warn("[ECOMMERCE] TRACK_EVENT_FAILED", error.message);
    });
}
