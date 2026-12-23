import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Brain,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Zap,
  Plus,
  ArrowRight,
  Clock,
  Lightbulb,
  Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CreateTaskFromIntelligence } from "./CreateTaskFromIntelligence";
import { ScoreBreakdownChart } from "./ScoreBreakdownChart";
import { useCRMAnalytics } from "@/hooks/useCRMAnalytics";
import { useDealScore } from "@/hooks/useDealScores";
import type { DealIntelligencePayload, APIHealthLabel, APIRiskSeverity } from "@/types/dealIntelligence";

interface DealIntelligencePanelProps {
  intelligence: DealIntelligencePayload | null | undefined;
  dealId: string;
  isLoading?: boolean | undefined;
}

const STORAGE_KEY = "deal-intelligence-panel-open";

const healthConfig: Record<APIHealthLabel, { label: string; color: string; icon: typeof CheckCircle2; bg: string }> = {
  HEALTHY: { label: "Healthy", color: "text-green-600", icon: CheckCircle2, bg: "bg-green-500/10 border-green-500/20" },
  WATCH: { label: "Watch", color: "text-amber-600", icon: Eye, bg: "bg-amber-500/10 border-amber-500/20" },
  AT_RISK: { label: "At Risk", color: "text-red-600", icon: AlertTriangle, bg: "bg-red-500/10 border-red-500/20" },
};

const severityConfig: Record<APIRiskSeverity, { label: string; className: string }> = {
  HIGH: { label: "High", className: "bg-red-100 text-red-700 border-red-200" },
  MEDIUM: { label: "Média", className: "bg-amber-100 text-amber-700 border-amber-200" },
  LOW: { label: "Low", className: "bg-blue-100 text-blue-700 border-blue-200" },
};

const insightBorderColors: Record<string, string> = {
  HIGH: "border-l-red-500",
  MEDIUM: "border-l-amber-500",
  LOW: "border-l-blue-500",
};

export function DealIntelligencePanel({ intelligence, dealId, isLoading }: DealIntelligencePanelProps) {
  const { trackIntelligencePanelOpened, trackNBAClicked } = useCRMAnalytics();
  const { data: dealScore } = useDealScore(dealId);
  const [isOpen, setIsOpen] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored !== null ? stored === "true" : true;
  });
  const [showTaskForm, setShowTaskForm] = useState(false);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open && intelligence) {
      trackIntelligencePanelOpened({
        health_label: intelligence.health_label,
        health_score: intelligence.health_score,
      });
    }
  };

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(isOpen));
  }, [isOpen]);

  if (isLoading) {
    return (
      <Card className="border">
        <CardHeader className="py-3 px-4">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Brain className="w-4 h-4 text-primary animate-pulse" />
            Intelligence
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  if (!intelligence) return null;

  const { health_score, health_label, risk_drivers, next_best_action, data_completeness, benchmarks, historical_insights, automation_suggestions } = intelligence;
  const config = healthConfig[health_label];
  const HealthIcon = config.icon;

  const showCreateTask = next_best_action.type === "FOLLOW_UP" || next_best_action.type === "CREATE_TASK";

  return (
    <Card className="border">
      <Collapsible open={isOpen} onOpenChange={handleOpenChange}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer py-3 px-4 hover:bg-muted/50 transition-colors">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Brain className="w-4 h-4 text-primary" />
                Intelligence
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className={cn("text-[10px] h-5 px-1.5 font-semibold", config.bg, config.color)}>
                  <HealthIcon className="w-3 h-3 mr-1" />
                  {health_score} · {config.label}
                </Badge>
                {isOpen ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="px-4 pb-4 pt-0 space-y-4">
            {/* Risk Drivers */}
            {risk_drivers.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Riscos</p>
                {risk_drivers.map((risk, i) => {
                  const sev = severityConfig[risk.severity];
                  return (
                    <div key={i} className="flex items-start gap-2 text-xs">
                      <Badge variant="outline" className={cn("text-[9px] h-4 px-1 shrink-0 mt-0.5", sev.className)}>
                        {sev.label}
                      </Badge>
                      <span className="text-foreground/80">{risk.reason}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Next Best Action */}
            <div className="space-y-2">
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Próxima Ação</p>
              <div className="flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="text-xs text-foreground">{next_best_action.title}</span>
              </div>
              {showCreateTask && !showTaskForm && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs gap-1 w-full"
                  onClick={() => {
                    trackNBAClicked({ nba_type: next_best_action.type, health_label, action: 'create_task' });
                    setShowTaskForm(true);
                  }}
                >
                  <Plus className="w-3 h-3" />
                  Criar tarefa
                </Button>
              )}
              {!showCreateTask && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs gap-1 w-full"
                  onClick={() => trackNBAClicked({ nba_type: next_best_action.type, health_label, action: 'execute' })}
                >
                  <ArrowRight className="w-3 h-3" />
                  Executar
                </Button>
              )}
              {showTaskForm && (
                <CreateTaskFromIntelligence
                  dealId={dealId}
                  prefilledTitle={next_best_action.payload?.suggested_title || next_best_action.title}
                  suggestedDueDays={next_best_action.payload?.suggested_due_days}
                  nbaType={next_best_action.type}
                  healthLabel={health_label}
                  onClose={() => setShowTaskForm(false)}
                />
              )}
            </div>

            {/* Benchmarks */}
            {benchmarks && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Benchmarks
                </p>
                <div className="text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Esperado</span>
                    <span className="font-medium">{benchmarks.expected_stage_days}d</span>
                  </div>
                  {benchmarks.avg_stage_days !== null && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Média histórica</span>
                      <span className="font-medium">{benchmarks.avg_stage_days}d</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Atual</span>
                    <span className={cn(
                      "font-medium",
                      benchmarks.deal_stage_days > benchmarks.expected_stage_days * 2 ? "text-red-600" :
                      benchmarks.deal_stage_days > benchmarks.expected_stage_days ? "text-amber-600" :
                      "text-foreground"
                    )}>
                      {benchmarks.deal_stage_days}d
                    </span>
                  </div>
                  {/* Mini progress bar */}
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-1">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        benchmarks.deal_stage_days > benchmarks.expected_stage_days * 2 ? "bg-red-500" :
                        benchmarks.deal_stage_days > benchmarks.expected_stage_days ? "bg-amber-500" :
                        "bg-green-500"
                      )}
                      style={{ width: `${Math.min(100, (benchmarks.deal_stage_days / (benchmarks.expected_stage_days * 2)) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Historical Insights */}
            {historical_insights && historical_insights.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Lightbulb className="w-3 h-3" />
                  Insights
                </p>
                {historical_insights.map((insight, i) => (
                  <div
                    key={i}
                    className={cn(
                      "text-xs text-foreground/80 pl-2 border-l-2 py-0.5",
                      insightBorderColors[insight.severity] || "border-l-muted"
                    )}
                  >
                    {insight.text}
                  </div>
                ))}
              </div>
            )}

            {/* Automation Suggestions */}
            {automation_suggestions && automation_suggestions.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Workflow className="w-3 h-3" />
                  Automações Sugeridas
                </p>
                {automation_suggestions.map((suggestion, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 p-2 rounded-md bg-muted/50 border border-border"
                  >
                    <Zap className="w-3 h-3 text-primary shrink-0" />
                    <span className="text-xs text-foreground flex-1">{suggestion.title}</span>
                    <Button variant="outline" size="sm" className="h-6 text-[10px] px-2 shrink-0">
                      Apply
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Score Breakdown */}
            {dealScore?.score_breakdown && (
              <ScoreBreakdownChart breakdown={dealScore.score_breakdown} />
            )}

            {/* Data Completeness */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Dados</p>
                <span className="text-[11px] text-muted-foreground">{data_completeness.percent}%</span>
              </div>
              <Progress value={data_completeness.percent} className="h-1.5" />
              {data_completeness.missing_fields.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {data_completeness.missing_fields.map((field) => (
                    <Badge key={field} variant="outline" className="text-[10px] h-4 px-1.5 text-muted-foreground">
                      + {field}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
