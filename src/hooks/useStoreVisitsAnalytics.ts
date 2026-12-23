import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { subDays, format, parseISO, startOfDay } from "date-fns";

interface DailyVisit {
  date: string;
  views: number;
  sessions: number;
}

interface DeviceBreakdown {
  device: string;
  count: number;
  percentage: number;
}

interface TrafficSource {
  source: string;
  medium: string;
  sessions: number;
  converted: number;
  conversionRate: number;
}

interface TopPage {
  productId: string;
  productName: string;
  views: number;
}

interface ReferrerEntry {
  referrer: string;
  sessions: number;
}

export interface AiIntentEntry {
  intent: string;
  count: number;
  percentage: number;
  avgScore: number;
}

interface ScrollDepthBucket {
  range: string;
  count: number;
  percentage: number;
}

interface ExitPageEntry {
  page: string;
  exits: number;
  percentage: number;
}

interface ConsentBreakdown {
  analyticsGranted: number;
  analyticsDenied: number;
  marketingGranted: number;
  marketingDenied: number;
  totalWithConsent: number;
  analyticsRate: number;
  marketingRate: number;
}

interface EventTypeEntry {
  eventType: string;
  count: number;
  percentage: number;
}

export interface AiRecommendationEntry {
  recommendation: string;
  count: number;
  sessionIds: string[];
}

interface VisitsKPIs {
  totalViews: number;
  uniqueSessions: number;
  pagesPerSession: number;
  avgTimeOnSite: number;
  bounceRate: number;
  conversionRate: number;
  avgScrollDepth: number;
}

export function useStoreVisitsAnalytics(days: number) {
  const cutoff = format(subDays(new Date(), days), "yyyy-MM-dd");

  const pageViewsQuery = useQuery({
    queryKey: ["store-visits-pageviews", days],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_page_views" as any)
        .select("id, product_id, session_id, created_at")
        .gte("created_at", cutoff);
      if (error) throw error;
      return (data || []) as unknown as Array<{
        id: string;
        product_id: string | null;
        session_id: string | null;
        created_at: string;
      }>;
    },
  });

  const sessionsQuery = useQuery({
    queryKey: ["store-visits-sessions", days],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_visitor_sessions" as any)
        .select("*")
        .gte("started_at", cutoff);
      if (error) throw error;
      return (data || []) as unknown as Array<{
        session_id: string;
        pages_viewed: number;
        time_on_site_seconds: number;
        device_type: string | null;
        referrer: string | null;
        utm_source: string | null;
        utm_medium: string | null;
        utm_campaign: string | null;
        converted: boolean | null;
        ai_intent: string | null;
        ai_score: number | null;
        ai_recommendation: string | null;
        started_at: string;
        products_viewed: string[] | null;
        scroll_depth_max: number | null;
        exit_page: string | null;
        pages_history: string[] | null;
        consent_analytics: boolean | null;
        consent_marketing: boolean | null;
        gdpr_visitor_id: string | null;
      }>;
    },
  });

  const eventsQuery = useQuery({
    queryKey: ["store-tracking-events", days],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_tracking_events" as any)
        .select("id, event_type, event_data, created_at")
        .gte("created_at", cutoff);
      if (error) throw error;
      return (data || []) as unknown as Array<{
        id: string;
        event_type: string;
        event_data: Record<string, unknown> | null;
        created_at: string;
      }>;
    },
  });

  const productNamesQuery = useQuery({
    queryKey: ["store-visits-product-names"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name");
      if (error) throw error;
      return (data || []) as Array<{ id: string; name: string }>;
    },
  });

  const isLoading = pageViewsQuery.isLoading || sessionsQuery.isLoading || productNamesQuery.isLoading || eventsQuery.isLoading;

  const views = pageViewsQuery.data || [];
  const sessions = sessionsQuery.data || [];
  const events = eventsQuery.data || [];
  const productMap = new Map((productNamesQuery.data || []).map((p) => [p.id, p.name]));

  // KPIs
  const totalViews = views.length;
  const uniqueSessions = sessions.length;
  const pagesPerSession = uniqueSessions > 0 ? totalViews / uniqueSessions : 0;
  const avgTimeOnSite = uniqueSessions > 0
    ? sessions.reduce((s, x) => s + (x.time_on_site_seconds || 0), 0) / uniqueSessions
    : 0;
  const bounceSessions = sessions.filter((s) => (s.pages_viewed || 0) <= 1).length;
  const bounceRate = uniqueSessions > 0 ? (bounceSessions / uniqueSessions) * 100 : 0;
  const convertedSessions = sessions.filter((s) => s.converted).length;
  const conversionRate = uniqueSessions > 0 ? (convertedSessions / uniqueSessions) * 100 : 0;
  const avgScrollDepth = uniqueSessions > 0
    ? sessions.reduce((s, x) => s + (x.scroll_depth_max || 0), 0) / uniqueSessions
    : 0;

  const kpis: VisitsKPIs = {
    totalViews, uniqueSessions, pagesPerSession, avgTimeOnSite,
    bounceRate, conversionRate, avgScrollDepth,
  };

  // Daily visits
  const dailyMap = new Map<string, { views: number; sessionSet: Set<string> }>();
  for (const v of views) {
    const day = format(startOfDay(parseISO(v.created_at)), "yyyy-MM-dd");
    if (!dailyMap.has(day)) dailyMap.set(day, { views: 0, sessionSet: new Set() });
    const entry = dailyMap.get(day)!;
    entry.views++;
    if (v.session_id) entry.sessionSet.add(v.session_id);
  }
  const dailyVisits: DailyVisit[] = Array.from(dailyMap.entries())
    .map(([date, d]) => ({ date, views: d.views, sessions: d.sessionSet.size }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Device breakdown
  const deviceMap = new Map<string, number>();
  for (const s of sessions) {
    const d = s.device_type || "desconhecido";
    deviceMap.set(d, (deviceMap.get(d) || 0) + 1);
  }
  const deviceBreakdown: DeviceBreakdown[] = Array.from(deviceMap.entries())
    .map(([device, count]) => ({
      device, count,
      percentage: uniqueSessions > 0 ? (count / uniqueSessions) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // Traffic sources
  const srcMap = new Map<string, { sessions: number; converted: number }>();
  for (const s of sessions) {
    const key = `${s.utm_source || "direto"}|${s.utm_medium || "-"}`;
    if (!srcMap.has(key)) srcMap.set(key, { sessions: 0, converted: 0 });
    const e = srcMap.get(key)!;
    e.sessions++;
    if (s.converted) e.converted++;
  }
  const trafficSources: TrafficSource[] = Array.from(srcMap.entries())
    .map(([key, d]) => {
      const [source, medium] = key.split("|");
      return {
        source, medium, sessions: d.sessions, converted: d.converted,
        conversionRate: d.sessions > 0 ? (d.converted / d.sessions) * 100 : 0,
      };
    })
    .sort((a, b) => b.sessions - a.sessions) as never;

  // Top pages (products)
  const productViewMap = new Map<string, number>();
  for (const v of views) {
    if (v.product_id) {
      productViewMap.set(v.product_id, (productViewMap.get(v.product_id) || 0) + 1);
    }
  }
  const topPages: TopPage[] = Array.from(productViewMap.entries())
    .map(([productId, viewCount]) => ({
      productId, productName: productMap.get(productId) || productId.slice(0, 8), views: viewCount,
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);

  // Referrers
  const refMap = new Map<string, number>();
  for (const s of sessions) {
    const ref = s.referrer || "Direto";
    try {
      const host = ref === "Direto" ? ref : new URL(ref).hostname;
      refMap.set(host, (refMap.get(host) || 0) + 1);
    } catch {
      refMap.set(ref, (refMap.get(ref) || 0) + 1);
    }
  }
  const referrers: ReferrerEntry[] = Array.from(refMap.entries())
    .map(([referrer, s]) => ({ referrer, sessions: s }))
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 10);

  // AI Intent with avg score
  const intentData = new Map<string, { count: number; totalScore: number }>();
  for (const s of sessions) {
    if (s.ai_intent) {
      if (!intentData.has(s.ai_intent)) intentData.set(s.ai_intent, { count: 0, totalScore: 0 });
      const e = intentData.get(s.ai_intent)!;
      e.count++;
      e.totalScore += s.ai_score || 0;
    }
  }
  const totalIntents = Array.from(intentData.values()).reduce((a, b) => a + b.count, 0);
  const aiIntents: AiIntentEntry[] = Array.from(intentData.entries())
    .map(([intent, d]) => ({
      intent, count: d.count,
      percentage: totalIntents > 0 ? (d.count / totalIntents) * 100 : 0,
      avgScore: d.count > 0 ? Math.round(d.totalScore / d.count) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // AI Recommendations aggregated
  const recMap = new Map<string, { count: number; sessionIds: string[] }>();
  for (const s of sessions) {
    if (s.ai_recommendation) {
      if (!recMap.has(s.ai_recommendation)) recMap.set(s.ai_recommendation, { count: 0, sessionIds: [] });
      const e = recMap.get(s.ai_recommendation)!;
      e.count++;
      if (e.sessionIds.length < 3) e.sessionIds.push(s.session_id);
    }
  }
  const aiRecommendations: AiRecommendationEntry[] = Array.from(recMap.entries())
    .map(([recommendation, d]) => ({ recommendation, count: d.count, sessionIds: d.sessionIds }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Classification coverage
  const classifiedSessions = sessions.filter((s) => s.ai_intent).length;
  const classificationRate = uniqueSessions > 0 ? (classifiedSessions / uniqueSessions) * 100 : 0;

  // Scroll Depth Buckets
  const scrollBuckets = [
    { range: "0-25%", min: 0, max: 25 },
    { range: "26-50%", min: 26, max: 50 },
    { range: "51-75%", min: 51, max: 75 },
    { range: "76-100%", min: 76, max: 100 },
  ];
  const scrollDepthDistribution: ScrollDepthBucket[] = scrollBuckets.map((bucket) => {
    const count = sessions.filter((s) => {
      const d = s.scroll_depth_max ?? 0;
      return d >= bucket.min && d <= bucket.max;
    }).length;
    return {
      range: bucket.range, count,
      percentage: uniqueSessions > 0 ? (count / uniqueSessions) * 100 : 0,
    };
  });

  // Exit Pages
  const exitMap = new Map<string, number>();
  for (const s of sessions) {
    const page = s.exit_page || s.pages_history?.[s.pages_history.length - 1] || "desconhecido";
    exitMap.set(page, (exitMap.get(page) || 0) + 1);
  }
  const exitPages: ExitPageEntry[] = Array.from(exitMap.entries())
    .map(([page, exits]) => ({
      page, exits,
      percentage: uniqueSessions > 0 ? (exits / uniqueSessions) * 100 : 0,
    }))
    .sort((a, b) => b.exits - a.exits)
    .slice(0, 15);

  // Consent Breakdown
  const sessionsWithConsent = sessions.filter((s) => s.consent_analytics !== null);
  const analyticsGranted = sessionsWithConsent.filter((s) => s.consent_analytics === true).length;
  const analyticsDenied = sessionsWithConsent.filter((s) => s.consent_analytics === false).length;
  const marketingGranted = sessionsWithConsent.filter((s) => s.consent_marketing === true).length;
  const marketingDenied = sessionsWithConsent.filter((s) => s.consent_marketing === false).length;
  const consentBreakdown: ConsentBreakdown = {
    analyticsGranted, analyticsDenied, marketingGranted, marketingDenied,
    totalWithConsent: sessionsWithConsent.length,
    analyticsRate: sessionsWithConsent.length > 0 ? (analyticsGranted / sessionsWithConsent.length) * 100 : 0,
    marketingRate: sessionsWithConsent.length > 0 ? (marketingGranted / sessionsWithConsent.length) * 100 : 0,
  };

  // Event Type Breakdown
  const eventTypeMap = new Map<string, number>();
  for (const e of events) {
    eventTypeMap.set(e.event_type, (eventTypeMap.get(e.event_type) || 0) + 1);
  }
  const totalEvents = events.length;
  const eventTypes: EventTypeEntry[] = Array.from(eventTypeMap.entries())
    .map(([eventType, count]) => ({
      eventType, count,
      percentage: totalEvents > 0 ? (count / totalEvents) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    kpis, dailyVisits, deviceBreakdown, trafficSources, topPages,
    referrers, aiIntents, aiRecommendations, classificationRate,
    classifiedSessions, scrollDepthDistribution, exitPages,
    consentBreakdown, eventTypes, totalEvents, isLoading,
  };
}
