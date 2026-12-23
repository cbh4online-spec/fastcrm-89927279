import { useEffect, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useR360Model, useR360SaveModel } from "@/hooks/useR360";
import { DEFAULT_WEIGHTS, DIMENSION_LABEL, ENTITY_TITLE, type R360EntityType } from "@/lib/r360/model";

/** Afinar pesos e limites da avaliação mostrada (só owner/admin; validado no servidor). */
export function R360ModelDialog({ type }: { type: R360EntityType }) {
  const { currentWorkspace } = useWorkspace();
  const { data: model } = useR360Model(type);
  const save = useR360SaveModel();
  const [open, setOpen] = useState(false);
  const [weights, setWeights] = useState<Record<string, number>>(DEFAULT_WEIGHTS[type]);
  const [healthy, setHealthy] = useState(75);
  const [attention, setAttention] = useState(50);

  useEffect(() => {
    if (!open) return;
    setWeights({ ...DEFAULT_WEIGHTS[type], ...(model?.weights ?? {}) });
    setHealthy(model?.healthy_min ?? 75);
    setAttention(model?.attention_min ?? 50);
  }, [open, model, type]);

  const isAdmin = currentWorkspace?.role === "owner" || currentWorkspace?.role === "admin";
  if (!isAdmin) return null;

  const total = Object.values(weights).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
  const invalid = total <= 0 || attention >= healthy || healthy > 100 || attention < 0
    || Object.values(weights).some((w) => !Number.isFinite(w) || w < 0 || w > 100);
  const clamp = (v: string) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><SlidersHorizontal className="mr-1 h-4 w-4" /> Afinar</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Afinar a avaliação — {ENTITY_TITLE[type]}</DialogTitle>
          <DialogDescription>
            Quanto pesa cada dimensão na nota e a partir de que nota se considera saudável ou a precisar de atenção.
            Vale para toda a organização; as notas são recalculadas a seguir.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {Object.keys(DEFAULT_WEIGHTS[type]).map((k) => (
            <div key={k} className="flex items-center gap-3">
              <Label htmlFor={`w-${k}`} className="flex-1 text-sm">{DIMENSION_LABEL[k] ?? k}</Label>
              <Input id={`w-${k}`} type="number" min={0} max={100} className="w-20 text-right"
                value={weights[k] ?? 0} onChange={(e) => setWeights((cur) => ({ ...cur, [k]: clamp(e.target.value) }))} />
              <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">
                {total > 0 ? `${Math.round(((weights[k] ?? 0) / total) * 100)}%` : "—"}
              </span>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Os pesos são relativos: a percentagem à direita é a parte de cada dimensão na nota.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label htmlFor="r360-healthy" className="text-sm">Saudável a partir de</Label>
            <Input id="r360-healthy" type="number" min={1} max={100} value={healthy} onChange={(e) => setHealthy(clamp(e.target.value))} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="r360-attention" className="text-sm">Atenção a partir de</Label>
            <Input id="r360-attention" type="number" min={0} max={99} value={attention} onChange={(e) => setAttention(clamp(e.target.value))} />
          </div>
        </div>
        {attention >= healthy && <p className="text-xs text-destructive">«Atenção» tem de ser menor do que «Saudável».</p>}

        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={() => { setWeights(DEFAULT_WEIGHTS[type]); setHealthy(75); setAttention(50); }}>
            Repor valores de partida
          </Button>
          <Button disabled={invalid || save.isPending}
            onClick={() => save.mutate({ type, weights, healthy, attention }, { onSuccess: () => setOpen(false) })}>
            Guardar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
