import { memo } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { KPICard } from "./KPICard";
import { fadeIn } from "./AnalyticsChartHelpers";
import { Eye, Users, Clock, MousePointerClick, Monitor, Smartphone, Tablet, Globe, ArrowUpDown, ArrowDown, LogOut, ShieldCheck, Activity, Brain, Search, Scale, ShoppingCart, UserCheck, Lightbulb, BarChart3 } from "lucide-react";
import { useStoreVisitsAnalytics, type AiIntentEntry } from "@/hooks/useStoreVisitsAnalytics";
import { ActiveVisitorsList } from "@/components/store/ActiveVisitorsList";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
  BarChart, Bar,
} from "recharts";
import { format, parseISO } from "date-fns";
import { pt } from "date-fns/locale";

const DEVICE_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--warning))",
  "hsl(var(--info))",
];

const DEVICE_ICONS: Record<string, React.ComponentType<{ className?: string | undefined }>> = {
  desktop: Monitor,
  mobile: Smartphone,
  tablet: Tablet,
};

function formatTime(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}

function VisitsTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;
  return (
    <div className="bg-popover border rounded-lg p-3 shadow-lg text-sm">
      <p className="font-medium mb-1">{format(parseISO(d.date), "dd MMM yyyy", { locale: pt })}</p>
      <p className="text-primary font-semibold">Views: {d.views}</p>
      <p className="text-warning font-medium">Sessões: {d.sessions}</p>
    </div>
  );
}

interface StoreVisitsTabProps {
  days: number;
}

const INTENT_CONFIG: Record<string, { label: string; icon: React.ComponentType<{ className?: string | undefined }>; color: string; bg: string }> = {
  browsing: { label: "A explorar", icon: Search, color: "text-blue-400", bg: "bg-blue-500/15 border-blue-500/30" },
  comparing: { label: "A comparar", icon: Scale, color: "text-amber-400", bg: "bg-amber-500/15 border-amber-500/30" },
  ready_to_buy: { label: "Pronto para comprar", icon: ShoppingCart, color: "text-green-400", bg: "bg-green-500/15 border-green-500/30" },
  returning_customer: { label: "Cliente recorrente", icon: UserCheck, color: "text-purple-400", bg: "bg-purple-500/15 border-purple-500/30" },
};

export const StoreVisitsTab = memo(function StoreVisitsTab({ days }: StoreVisitsTabProps) {
  const {
    kpis, dailyVisits, deviceBreakdown, trafficSources,
    topPages, referrers, aiIntents, aiRecommendations, classificationRate,
    classifiedSessions, scrollDepthDistribution, exitPages,
    consentBreakdown, eventTypes, totalEvents, isLoading,
  } = useStoreVisitsAnalytics(days);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}><CardContent className="p-4"><Skeleton className="h-16 w-full" /></CardContent></Card>
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <motion.div {...fadeIn} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <KPICard title="Total Views" value={String(kpis.totalViews)} icon={Eye} />
        <KPICard title="Sessões" value={String(kpis.uniqueSessions)} icon={Users} />
        <KPICard title="Págs/Sessão" value={kpis.pagesPerSession.toFixed(1)} icon={ArrowUpDown} />
        <KPICard title="Tempo Médio" value={formatTime(kpis.avgTimeOnSite)} icon={Clock} />
        <KPICard title="Bounce Rate" value={`${kpis.bounceRate.toFixed(1)}%`} icon={MousePointerClick} />
        <KPICard title="Conversão" value={`${kpis.conversionRate.toFixed(1)}%`} icon={MousePointerClick} />
      </motion.div>

      {/* Daily visits chart */}
      <motion.div {...fadeIn} transition={{ delay: 0.1 }}>
        <Card>
          <CardHeader><CardTitle className="text-base">Visitas Diárias</CardTitle></CardHeader>
          <CardContent>
            {dailyVisits.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">Sem dados de visitas neste período.</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={dailyVisits}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => format(parseISO(v), "dd/MM")} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip content={<VisitsTooltip />} />
                  <Area type="monotone" dataKey="views" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.15} strokeWidth={2} name="Views" />
                  <Area type="monotone" dataKey="sessions" stroke="hsl(var(--warning))" fill="hsl(var(--warning))" fillOpacity={0.1} strokeWidth={2} name="Sessões" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Devices */}
        <motion.div {...fadeIn} transition={{ delay: 0.15 }}>
          <Card className="h-full">
            <CardHeader><CardTitle className="text-base">Dispositivos</CardTitle></CardHeader>
            <CardContent>
              {deviceBreakdown.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">Sem dados.</p>
              ) : (
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width={160} height={160}>
                    <PieChart>
                      <Pie data={deviceBreakdown} dataKey="count" nameKey="device" cx="50%" cy="50%" innerRadius={40} outerRadius={70}>
                        {deviceBreakdown.map((_, i) => (
                          <Cell key={i} fill={DEVICE_COLORS[i % DEVICE_COLORS.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-3 flex-1">
                    {deviceBreakdown.map((d, i) => {
                      const DevIcon = DEVICE_ICONS[d.device] || Globe;
                      return (
                        <div key={d.device} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full" style={{ backgroundColor: DEVICE_COLORS[i % DEVICE_COLORS.length] }} />
                            <DevIcon className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="capitalize">{d.device}</span>
                          </div>
                          <span className="font-medium">{d.count} ({d.percentage.toFixed(0)}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Top pages */}
        <motion.div {...fadeIn} transition={{ delay: 0.2 }}>
          <Card className="h-full">
            <CardHeader><CardTitle className="text-base">Páginas Mais Vistas</CardTitle></CardHeader>
            <CardContent>
              {topPages.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">Sem dados.</p>
              ) : (
                <div className="space-y-2">
                  {topPages.map((p, i) => (
                    <div key={p.productId} className="flex items-center justify-between text-sm py-1.5 border-b border-border/50 last:border-0">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground w-5 text-right">{i + 1}.</span>
                        <span className="truncate max-w-[200px]">{p.productName}</span>
                      </div>
                      <span className="font-medium text-primary">{p.views} views</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Traffic sources */}
        <motion.div {...fadeIn} transition={{ delay: 0.25 }}>
          <Card>
            <CardHeader><CardTitle className="text-base">Fontes de Tráfego</CardTitle></CardHeader>
            <CardContent>
              {trafficSources.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">Sem dados UTM.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="text-left py-2 font-medium">Fonte</th>
                        <th className="text-left py-2 font-medium">Meio</th>
                        <th className="text-right py-2 font-medium">Sessões</th>
                        <th className="text-right py-2 font-medium">Conv.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trafficSources.map((s) => (
                        <tr key={`${s.source}-${s.medium}`} className="border-b border-border/30">
                          <td className="py-2">{s.source}</td>
                          <td className="py-2 text-muted-foreground">{s.medium}</td>
                          <td className="py-2 text-right font-medium">{s.sessions}</td>
                          <td className="py-2 text-right">{s.conversionRate.toFixed(0)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Referrers */}
        <motion.div {...fadeIn} transition={{ delay: 0.3 }}>
          <Card>
            <CardHeader><CardTitle className="text-base">Referrers</CardTitle></CardHeader>
            <CardContent>
              {referrers.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">Sem dados.</p>
              ) : (
                <div className="space-y-2">
                  {referrers.map((r) => (
                    <div key={r.referrer} className="flex items-center justify-between text-sm py-1.5 border-b border-border/50 last:border-0">
                      <div className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="truncate max-w-[200px]">{r.referrer}</span>
                      </div>
                      <span className="font-medium">{r.sessions}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Scroll Depth & Exit Pages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scroll Depth */}
        <motion.div {...fadeIn} transition={{ delay: 0.35 }}>
          <Card className="h-full">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><ArrowDown className="h-4 w-4 text-muted-foreground" /> Profundidade de Scroll</CardTitle></CardHeader>
            <CardContent>
              <div className="mb-3 text-sm text-muted-foreground">Scroll médio: <span className="font-medium text-foreground">{kpis.avgScrollDepth.toFixed(0)}%</span></div>
              {scrollDepthDistribution.every((b) => b.count === 0) ? (
                <p className="text-muted-foreground text-sm text-center py-8">Sem dados de scroll.</p>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={scrollDepthDistribution}>
                    <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: any) => [`${v} sessões`, 'Sessões']} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]} fill="hsl(var(--primary))" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Exit Pages */}
        <motion.div {...fadeIn} transition={{ delay: 0.4 }}>
          <Card className="h-full">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><LogOut className="h-4 w-4 text-muted-foreground" /> Páginas de Saída</CardTitle></CardHeader>
            <CardContent>
              {exitPages.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">Sem dados.</p>
              ) : (
                <div className="space-y-2 max-h-[250px] overflow-y-auto">
                  {exitPages.map((e, i) => (
                    <div key={e.page} className="flex items-center justify-between text-sm py-1.5 border-b border-border/50 last:border-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-muted-foreground w-5 text-right shrink-0">{i + 1}.</span>
                        <span className="truncate">{e.page}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        <span className="font-medium">{e.exits}</span>
                        <span className="text-xs text-muted-foreground">({e.percentage.toFixed(0)}%)</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Consent & Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GDPR Consent Breakdown */}
        <motion.div {...fadeIn} transition={{ delay: 0.45 }}>
          <Card className="h-full">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-muted-foreground" /> Consentimento GDPR</CardTitle></CardHeader>
            <CardContent>
              {consentBreakdown.totalWithConsent === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">Sem dados de consentimento.</p>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg bg-muted/50 p-3 text-center">
                      <p className="text-lg font-bold text-primary">{consentBreakdown.analyticsRate.toFixed(0)}%</p>
                      <p className="text-xs text-muted-foreground">Analytics Aceite</p>
                      <p className="text-[11px] text-muted-foreground">{consentBreakdown.analyticsGranted} de {consentBreakdown.totalWithConsent}</p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3 text-center">
                      <p className="text-lg font-bold text-primary">{consentBreakdown.marketingRate.toFixed(0)}%</p>
                      <p className="text-xs text-muted-foreground">Marketing Aceite</p>
                      <p className="text-[11px] text-muted-foreground">{consentBreakdown.marketingGranted} de {consentBreakdown.totalWithConsent}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Sessões com consent registado</span>
                      <span className="font-medium">{consentBreakdown.totalWithConsent}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Sem consent registado</span>
                      <span className="font-medium">{kpis.uniqueSessions - consentBreakdown.totalWithConsent}</span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Events Breakdown */}
        <motion.div {...fadeIn} transition={{ delay: 0.5 }}>
          <Card className="h-full">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Activity className="h-4 w-4 text-muted-foreground" /> Eventos de Interação ({totalEvents})</CardTitle></CardHeader>
            <CardContent>
              {eventTypes.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">Sem eventos registados.</p>
              ) : (
                <div className="space-y-2 max-h-[250px] overflow-y-auto">
                  {eventTypes.map((e) => (
                    <div key={e.eventType} className="flex items-center justify-between text-sm py-1.5 border-b border-border/50 last:border-0">
                      <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded-xs">{e.eventType}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{e.count}</span>
                        <span className="text-xs text-muted-foreground">({e.percentage.toFixed(0)}%)</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* AI Intent — always show */}
      <motion.div {...fadeIn} transition={{ delay: 0.55 }}>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Brain className="h-4 w-4 text-muted-foreground" />
                Intenção do Visitante (AI)
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px]">
                  {classifiedSessions} de {kpis.uniqueSessions} classificadas
                </Badge>
                <div className="w-16">
                  <Progress value={classificationRate} className="h-1.5" />
                </div>
                <span className="text-[10px] text-muted-foreground">{classificationRate.toFixed(0)}%</span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {aiIntents.length === 0 ? (
              <div className="py-6 text-center">
                <Brain className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
                <p className="text-sm text-muted-foreground">Nenhuma sessão classificada</p>
                <p className="text-xs text-muted-foreground mt-1">A classificação AI é feita automaticamente em sessões com actividade suficiente.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Intent cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {aiIntents.map((a) => {
                    const cfg = INTENT_CONFIG[a.intent] || { label: a.intent, icon: Brain, color: "text-foreground", bg: "bg-muted/50 border-border/50" };
                    const IntentIcon = cfg.icon;
                    return (
                      <div key={a.intent} className={`rounded-lg border p-3 ${cfg.bg}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <IntentIcon className={`h-4 w-4 ${cfg.color}`} />
                          <span className={`text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
                        </div>
                        <p className="text-2xl font-bold">{a.count}</p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[10px] text-muted-foreground">{a.percentage.toFixed(0)}%</span>
                          {a.avgScore > 0 && (
                            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                              <BarChart3 className="h-2.5 w-2.5" />
                              Score: {a.avgScore}
                            </span>
                          )}
                        </div>
                        <div className="w-full h-1 rounded-full bg-background/30 mt-1.5 overflow-hidden">
                          <div className="h-full rounded-full bg-current opacity-40" style={{ width: `${a.percentage}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* AI Recommendations */}
                {aiRecommendations.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                      <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
                      Recomendações AI Recentes
                    </p>
                    <div className="space-y-1.5">
                      {aiRecommendations.slice(0, 5).map((r, i) => (
                        <div key={i} className="flex items-start gap-2 px-3 py-2 rounded-lg bg-accent/30 border border-accent/50">
                          <Lightbulb className="h-3 w-3 text-amber-400 mt-0.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs">{r.recommendation}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">{r.count} {r.count === 1 ? "sessão" : "sessões"}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Active Visitors */}
      <motion.div {...fadeIn} transition={{ delay: 0.6 }}>
        <ActiveVisitorsList />
      </motion.div>
    </div>
  );
});
