import { useState } from "react";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Target, TrendingUp, Shield } from "lucide-react";
import { Lead } from "@/hooks/useLeads";
import { useUpdateLeadScores } from "@/hooks/useLeadScores";
import { cn } from "@/lib/utils";

interface LeadScoresCardProps {
  lead: Lead;
  editable?: boolean | undefined;
}

function ScoreItem({
  label,
  icon: Icon,
  value,
  editable,
  onChange,
}: {
  label: string;
  icon: React.ElementType;
  value: number;
  editable?: boolean | undefined;
  onChange?: ((v: number) => void) | undefined;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
        </div>
        {editable && editing ? (
          <Input
            type="number"
            min={0}
            max={100}
            aria-label={`${label} (0 a 100)`}
            className="h-6 w-16 text-xs text-right"
            defaultValue={value}
            autoFocus
            onBlur={(e) => {
              setEditing(false);
              const v = Math.max(0, Math.min(100, parseInt(e.target.value) || 0));
              if (v !== value) onChange?.(v);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") setEditing(false);
            }}
          />
        ) : editable ? (
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`Editar ${label}`}
            className="text-sm font-semibold text-foreground hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-xs"
          >
            {value}%
          </button>
        ) : (
          <span className="text-sm font-semibold text-foreground">{value}%</span>
        )}
      </div>
      <Progress value={value} className="h-2" />
    </div>
  );
}

export function LeadScoresCard({ lead, editable = true }: LeadScoresCardProps) {
  const updateScores = useUpdateLeadScores();

  return (
    <IXCard title="Scores">
      <div className={cn("space-y-4")}>
        <ScoreItem
          label="ICP Fit"
          icon={Target}
          value={lead.icp_fit_score ?? 0}
          editable={editable}
          onChange={(v) => updateScores.mutate({ leadId: lead.id, scores: { icp_fit_score: v } })}
        />
        <ScoreItem
          label="Engagement"
          icon={TrendingUp}
          value={lead.engagement_score ?? 0}
          editable={editable}
          onChange={(v) => updateScores.mutate({ leadId: lead.id, scores: { engagement_score: v } })}
        />
        <ScoreItem
          label="PARE"
          icon={Shield}
          value={lead.pare_score ?? 0}
          editable={editable}
          onChange={(v) => updateScores.mutate({ leadId: lead.id, scores: { pare_score: v } })}
        />
      </div>
    </IXCard>
  );
}
