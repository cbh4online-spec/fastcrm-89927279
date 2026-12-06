import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useProductTrustedSources } from "@/hooks/useProductTrustedSources";
import { addResults, EMPTY_TOTALS, PAUSE_REASON_LABELS, type EnrichmentTotals } from "@/lib/products/enrichmentRun";

// As RPCs do motor de produtos ainda não constam dos tipos gerados.
const sb = supabase as any;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productIds: string[];
}

type Phase = "idle" | "running" | "done" | "stopped" | "paused" | "error";

export function BulkSourcedFillDialog({ open, onOpenChange, productIds }: Props) {
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  const sources = useProductTrustedSources();
  const [phase, setPhase] = useState<Phase>("idle");
  const [enqueued, setEnqueued] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [totals, setTotals] = useState<EnrichmentTotals>(EMPTY_TOTALS);
  const [message, setMessage] = useState<string | null>(null);
  const cancelRef = useRef(false);

  useEffect(() => {
    if (open) {
      cancelRef.current = false;
      setPhase("idle");
      setEnqueued(0);
      setSkipped(0);
      setTotals(EMPTY_TOTALS);
      setMessage(null);
    } else {
      cancelRef.current = true;
    }
  }, [open]);

  const activeSources = (sources.data ?? []).filter((s) => s.is_active);
  const ws = currentWorkspace?.id;

  const start = async () => {
    if (!ws || productIds.length === 0) return;
    cancelRef.current = false;
    setPhase("running");
    setMessage(null);
    let running = EMPTY_TOTALS;
    try {
      let total = 0;
      let notQueued = 0;
      for (let i = 0; i < productIds.length; i += 1000) {
        const chunk = productIds.slice(i, i + 1000);
        const { data, error } = await sb.rpc("product_enrichment_enqueue", {
          _workspace_id: ws, _product_ids: chunk, _filter: {}, _priority: 50, _limit: chunk.length, _force: true,
        });
        if (error) throw error;
        total += data?.enqueued ?? 0;
        notQueued += chunk.length - (data?.enqueued ?? 0);
      }
      setEnqueued(total);
      setSkipped(notQueued);
      if (total === 0) {
        setPhase("done");
        setMessage("Nenhum dos produtos selecionados entrou na fila: não têm SKU ou já estão a ser tratados.");
        return;
      }

      let idleRounds = 0;
      while (!cancelRef.current) {
        const { data, error } = await supabase.functions.invoke("product-enrich-worker", { body: { workspace_id: ws, limit: 6 } });
        if (error) throw error;
        if (data?.ok === false) throw new Error(data.error ?? "Erro no servidor");
        running = addResults(running, data?.results ?? []);
        setTotals(running);

        const settings = data?.summary?.settings;
        if (settings?.paused) {
          setPhase("paused");
          setMessage(PAUSE_REASON_LABELS[settings.pause_reason] ?? "O preenchimento ficou em pausa.");
          return;
        }
        const pending = (data?.summary?.queue?.pending ?? 0) + (data?.summary?.queue?.processing ?? 0);
        if (running.processed >= total || pending === 0) break;
        if ((data?.claimed ?? 0) === 0) {
          idleRounds += 1;
          if (idleRounds >= 3) {
            setPhase("stopped");
            setMessage("Os restantes produtos ficam em fila para nova tentativa dentro de alguns minutos. Volte a carregar em «Preencher com fonte» para continuar.");
            return;
          }
          await new Promise((resolve) => setTimeout(resolve, 5000));
        } else {
          idleRounds = 0;
        }
      }
      setPhase(cancelRef.current ? "stopped" : "done");
    } catch (error: any) {
      setPhase("error");
      setMessage(error?.code === "42501" ? "Só gestores e administradores podem preencher fichas em massa." : (error?.message ?? "Erro desconhecido"));
    } finally {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      if (running.filled > 0) toast.success(`${running.filled} fichas preenchidas com dados de fonte verificada`);
    }
  };

  const stop = () => { cancelRef.current = true; };
  const percent = enqueued > 0 ? Math.min(100, Math.round((totals.processed / enqueued) * 100)) : 0;

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) cancelRef.current = true; onOpenChange(next); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" /> Preencher fichas com fonte
          </DialogTitle>
          <DialogDescription>
            O FastCRM procura cada SKU nas fontes de confiança e preenche nome, marca, modelo, EAN, descrição,
            especificações e textos de AI Commerce. Só entram dados que existam na página da fonte; o que não tiver
            fonte fica vazio. Os campos já preenchidos não são alterados.
          </DialogDescription>
        </DialogHeader>

        {sources.isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> A carregar fontes…</div>
        ) : activeSources.length === 0 ? (
          <Alert variant="destructive">
            <AlertDescription>
              Não há fontes de confiança ativas. Adicione o site do distribuidor ou do fabricante em Produtos → Configurações → Fontes de confiança.
            </AlertDescription>
          </Alert>
        ) : (
          <p className="text-sm text-muted-foreground">
            Fontes: {activeSources.map((s) => s.domain).join(", ")}
          </p>
        )}

        {phase === "idle" ? (
          <p className="text-sm">{productIds.length.toLocaleString("pt-PT")} produtos selecionados.</p>
        ) : (
          <div className="space-y-3">
            <Progress value={percent} />
            <p className="text-sm">
              {phase === "running" ? "A preencher " : "Tratados "}
              {totals.processed.toLocaleString("pt-PT")} de {enqueued.toLocaleString("pt-PT")}
              {skipped > 0 ? ` · ${skipped.toLocaleString("pt-PT")} fora da fila` : ""}
            </p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Fichas preenchidas</div><div className="text-lg font-semibold tabular-nums">{totals.filled}</div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Campos preenchidos</div><div className="text-lg font-semibold tabular-nums">{totals.appliedFields}</div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Sem fonte encontrada</div><div className="text-lg font-semibold tabular-nums">{totals.noSource}</div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Propostas por rever</div><div className="text-lg font-semibold tabular-nums">{totals.forReview}</div></div>
            </div>
            {totals.failed > 0 && <p className="text-sm text-destructive">{totals.failed} com erro; ficam em fila para nova tentativa.</p>}
            {phase === "running" && (
              <p className="text-xs text-muted-foreground">Pode fechar esta janela: os produtos em fila ficam guardados e o preenchimento retoma quando voltar a carregar no botão.</p>
            )}
          </div>
        )}

        {message && (
          <Alert variant={phase === "error" ? "destructive" : "default"}>
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          {phase === "running" ? (
            <Button variant="outline" onClick={stop}>Parar</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
              {phase !== "done" && (
                <Button onClick={start} disabled={productIds.length === 0 || activeSources.length === 0 || sources.isLoading} className="gap-2">
                  <ShieldCheck className="h-4 w-4" /> {phase === "idle" ? "Preencher" : "Continuar"}
                </Button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
