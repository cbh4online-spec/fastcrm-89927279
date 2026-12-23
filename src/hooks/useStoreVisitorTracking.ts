import { useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useVisitorScoreTracker } from "@/hooks/useVisitorScore";
import { getOrCreateSessionId, safeStorageGet } from "@/lib/browser/safeBrowser";

const CONSENT_STORAGE_KEY = "gdpr_consent";
const GDPR_VISITOR_ID_KEY = "gdpr_visitor_id";

function getConsentState() {
  try {
    const stored = safeStorageGet("local", CONSENT_STORAGE_KEY);
    if (stored) return JSON.parse(stored) as { analytics: boolean; marketing: boolean; hasConsented: boolean };
  } catch {}
  return { analytics: false, marketing: false, hasConsented: false };
}

function getGdprVisitorId(): string | null {
  return safeStorageGet("local", GDPR_VISITOR_ID_KEY) || null;
}

const SESSION_KEY = "store_view_session_id";
const HEARTBEAT_INTERVAL = 30_000; // 30 seconds
const CLASSIFY_PRODUCTS_THRESHOLD = 3;
const CLASSIFY_TIME_THRESHOLD = 120; // 2 minutes
const SCROLL_THROTTLE_MS = 1_000;

function getSessionId(): string {
  return getOrCreateSessionId(SESSION_KEY);
}

function getDeviceType(): string {
  const ua = navigator.userAgent;
  if (/tablet|ipad|playbook|silk/i.test(ua)) return "tablet";
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return "mobile";
  return "desktop";
}

function getUTMParams(): { utm_source?: string | undefined; utm_medium?: string | undefined; utm_campaign?: string | undefined } {
  const params = new URLSearchParams(window.location.search);
  return {
    utm_source: params.get("utm_source") || undefined,
    utm_medium: params.get("utm_medium") || undefined,
    utm_campaign: params.get("utm_campaign") || undefined,
  };
}

function getScrollDepthPercent(): number {
  const docHeight = Math.max(
    document.body.scrollHeight,
    document.documentElement.scrollHeight
  );
  const viewportHeight = window.innerHeight;
  const scrollTop = window.scrollY || document.documentElement.scrollTop;

  if (docHeight <= viewportHeight) return 100;
  return Math.min(100, Math.round(((scrollTop + viewportHeight) / docHeight) * 100));
}

interface UseStoreVisitorTrackingOptions {
  workspaceId: string | undefined;
  currentPage: string;
  productId?: string | undefined;
}

export function useStoreVisitorTracking({ workspaceId, currentPage, productId }: UseStoreVisitorTrackingOptions) {
  const sessionId = useRef(getSessionId());
  const startTime = useRef(Date.now());
  const productsViewed = useRef<Set<string>>(new Set());
  const pagesCount = useRef(0);
  const pagesHistory = useRef<string[]>([]);
  const maxScrollDepth = useRef(0);
  const classifyTriggered = useRef(false);
  const heartbeatRef = useRef<ReturnType<typeof setInterval>>(undefined);
  const scrollThrottleRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { trackEvent, getScore } = useVisitorScoreTracker(workspaceId);

  const upsertSession = useCallback(async (extraFields: Record<string, any> = {}) => {
    if (!workspaceId) return;

    const timeOnSite = Math.floor((Date.now() - startTime.current) / 1000);
    const productsArray = Array.from(productsViewed.current);

    const consent = getConsentState();
    const gdprVisitorId = getGdprVisitorId();

    const sessionData = {
      workspace_id: workspaceId,
      session_id: sessionId.current,
      pages_viewed: pagesCount.current,
      products_viewed: productsArray,
      time_on_site_seconds: timeOnSite,
      last_activity_at: new Date().toISOString(),
      scroll_depth_max: maxScrollDepth.current,
      exit_page: currentPage,
      pages_history: pagesHistory.current,
      consent_analytics: consent.analytics,
      consent_marketing: consent.marketing,
      gdpr_visitor_id: gdprVisitorId,
      ...extraFields,
    };

    const { workspace_id, session_id, ...payload } = sessionData as Record<string, any>;

    const { error } = await (supabase as any).rpc("track_store_visitor_session", {
      p_workspace_id: workspace_id,
      p_session_id: session_id,
      p_payload: payload,
    });

    if (error) {
      console.warn("[ECOMMERCE] VISITOR_SESSION_FAILED", error.message);
    }

    return { timeOnSite, productsCount: productsArray.length };
  }, [workspaceId, currentPage]);

  const triggerClassification = useCallback(async () => {
    if (!workspaceId || classifyTriggered.current) return;
    classifyTriggered.current = true;

    try {
      await supabase.functions.invoke("store-classify-visitor", {
        body: {
          workspace_id: workspaceId,
          session_id: sessionId.current,
        },
      });
    } catch (err) {
      console.warn("[ECOMMERCE] VISITOR_CLASSIFY_FAILED", (err as Error).message);
      classifyTriggered.current = false;
    }
  }, [workspaceId]);

  // Initial session creation + page tracking + score events
  useEffect(() => {
    if (!workspaceId) return;

    pagesCount.current += 1;
    trackEvent("page_view");

    // Add to pages history (deduplicate consecutive)
    const lastPage = pagesHistory.current[pagesHistory.current.length - 1];
    if (lastPage !== currentPage) {
      pagesHistory.current = [...pagesHistory.current, currentPage].slice(-50);
    }

    // Reset scroll depth for new page
    maxScrollDepth.current = getScrollDepthPercent();

    const isFirstPage = pagesCount.current === 1;
    const utmParams = getUTMParams();

    const initFields: Record<string, any> = {};
    if (isFirstPage) {
      initFields["first_page"] = currentPage;
      initFields["referrer"] = document.referrer || null;
      initFields["device_type"] = getDeviceType();
      initFields["started_at"] = new Date().toISOString();
      if (utmParams.utm_source) initFields["utm_source"] = utmParams.utm_source;
      if (utmParams.utm_medium) initFields["utm_medium"] = utmParams.utm_medium;
      if (utmParams.utm_campaign) initFields["utm_campaign"] = utmParams.utm_campaign;
    }

    upsertSession(initFields);
  }, [workspaceId, currentPage, upsertSession, trackEvent]);

  // Scroll depth tracking + score milestones
  const scrollScoreTracked = useRef({ s75: false, s100: false });
  useEffect(() => {
    if (!workspaceId) return;

    const handleScroll = () => {
      const depth = getScrollDepthPercent();
      if (depth > maxScrollDepth.current) {
        maxScrollDepth.current = depth;
      }
      // Score milestones
      if (depth >= 75 && !scrollScoreTracked.current.s75) {
        scrollScoreTracked.current.s75 = true;
        trackEvent("scroll_75");
      }
      if (depth >= 100 && !scrollScoreTracked.current.s100) {
        scrollScoreTracked.current.s100 = true;
        trackEvent("scroll_100");
      }

      if (scrollThrottleRef.current) return;
      scrollThrottleRef.current = setTimeout(() => {
        scrollThrottleRef.current = undefined!;
      }, SCROLL_THROTTLE_MS);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (scrollThrottleRef.current) clearTimeout(scrollThrottleRef.current);
    };
  }, [workspaceId, trackEvent]);

  // Track exit page on beforeunload
  useEffect(() => {
    if (!workspaceId) return;

    const handleBeforeUnload = () => {
      const timeOnSite = Math.floor((Date.now() - startTime.current) / 1000);
      const productsArray = Array.from(productsViewed.current);

      const consent = getConsentState();
      // A saída grava-se pela mesma função das restantes atualizações: os visitantes
      // não podem escrever diretamente na tabela das sessões.
      const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      void fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/track_store_visitor_session`, {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          p_workspace_id: workspaceId,
          p_session_id: sessionId.current,
          p_payload: {
            pages_viewed: pagesCount.current,
            products_viewed: productsArray,
            time_on_site_seconds: timeOnSite,
            last_activity_at: new Date().toISOString(),
            scroll_depth_max: maxScrollDepth.current,
            exit_page: currentPage,
            pages_history: pagesHistory.current,
            consent_analytics: consent.analytics,
            consent_marketing: consent.marketing,
            gdpr_visitor_id: getGdprVisitorId(),
          },
        }),
      }).catch(() => {});
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [workspaceId, currentPage]);

  // Track product views + score
  useEffect(() => {
    if (!productId || !workspaceId) return;
    if (productsViewed.current.has(productId)) return;

    productsViewed.current.add(productId);
    trackEvent("product_view");
    upsertSession().then((result) => {
      if (!result) return;
      if (
        result.productsCount >= CLASSIFY_PRODUCTS_THRESHOLD ||
        result.timeOnSite >= CLASSIFY_TIME_THRESHOLD
      ) {
        triggerClassification();
      }
    });
  }, [productId, workspaceId, upsertSession, triggerClassification, trackEvent]);

  // Time milestone scoring
  const timeScoreTracked = useRef({ t60: false, t180: false });
  // Heartbeat (includes scroll depth + exit page + score milestones)
  useEffect(() => {
    if (!workspaceId) return;

    heartbeatRef.current = setInterval(async () => {
      const result = await upsertSession();
      if (!result) return;

      // Time-based score milestones
      if (result.timeOnSite >= 60 && !timeScoreTracked.current.t60) {
        timeScoreTracked.current.t60 = true;
        trackEvent("time_60s");
      }
      if (result.timeOnSite >= 180 && !timeScoreTracked.current.t180) {
        timeScoreTracked.current.t180 = true;
        trackEvent("time_180s");
      }

      if (result.timeOnSite >= CLASSIFY_TIME_THRESHOLD) {
        triggerClassification();
      }
    }, HEARTBEAT_INTERVAL);

    return () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };
  }, [workspaceId, upsertSession, triggerClassification, trackEvent]);

  return { trackEvent, getScore };
}
