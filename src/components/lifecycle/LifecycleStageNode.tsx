import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";

interface LifecycleNodeData {
  label: string;
  count: number;
  icon: string;
  color: string;
  avgDays?: number | null | undefined;
  isFirst?: boolean | undefined;
  isLast?: boolean | undefined;
}

function LifecycleStageNodeComponent({ data }: NodeProps) {
  const { label, count, icon, color, avgDays, isFirst, isLast } = data as unknown as LifecycleNodeData;

  return (
    <div
      className="relative rounded-xl border-2 bg-card shadow-md px-6 py-5 min-w-[160px] text-center transition-shadow hover:shadow-lg"
      style={{ borderColor: color }}
    >
      {!isFirst && <Handle type="target" position={Position.Left} className="!bg-muted-foreground !w-2 !h-2" />}
      {!isLast && <Handle type="source" position={Position.Right} className="!bg-muted-foreground !w-2 !h-2" />}

      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
        {label}
      </div>
      <div className="text-3xl font-bold text-foreground">{count}</div>
      <div className="text-[10px] text-muted-foreground mt-1">
        {avgDays != null ? `~${avgDays}d avg` : '—'}
      </div>
    </div>
  );
}

export const LifecycleStageNode = memo(LifecycleStageNodeComponent);
