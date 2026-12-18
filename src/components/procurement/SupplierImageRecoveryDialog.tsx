import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Download, FileUp, ImageIcon, Loader2, Pause, Play, RotateCcw } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { SupplierFeed } from "@/hooks/useSupplierFeeds";
import {
  DEFAULT_IMAGE_MAPPING, PRODUCT_KEY_FIELDS, mappingProblems, normalizeImageMapping,
  type ImageMapping, type ProductKeyField,
} from "../../../supabase/functions/_shared/supplierImageRecovery";
import {
  supplierImageRecovery, type CataloguePreview, type RecoveryMode, type RecoverySummary, type SnapshotInfo,
} from "@/lib/products/supplierImageRecoveryApi";
import {
  MATCH_FIELD_LABELS, RECOVERY_BATCH_SIZE, RECOVERY_STATUS_LABELS, recoveryReportCsv, runImageRecovery,
  type RecoveryReportItem,
} from "@/lib/products/imageRecoveryRunner";

interface Props {
  feed: SupplierFeed | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Step = "mapping" | "simulation" | "run";
const NONE = "__none__";
const FIELD_LABELS: Record<ProductKeyField, string> = {
  sku: "SKU do produto",
  mpn: "MPN do produto",
  supplier_sku: "Referência do fornecedor ligada ao produto",
};
const nf = new Intl.NumberFormat("pt-PT");

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SupplierImageRecoveryDialog({ feed, open, onOpenChange }: Props) {
  const [step, setStep] = useState<Step>("mapping");
  const [preview, setPreview] = useState<CataloguePreview | null>(null);
  const [mapping, setMapping] = useState<ImageMapping>(DEFAULT_IMAGE_MAPPING);
  const [mode, setMode] = useState<RecoveryMode>("missing");
  const [snapshot, setSnapshot] = useState<SnapshotInfo | null>(null);
  const [summary, setSummary] = useState<RecoverySummary | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [sample, setSample] = useState<RecoveryReportItem[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [concurrency, setConcurrency] = useState(2);
  const abortRef = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setStep("mapping"); setPreview(null); setSnapshot(null); setSummary(null); setJobId(null);
    setSample([]); setBusy(null); setRunning(false); setUploadProgress(null);
  }, []);

  const loadSample = useCallback(async (id: string) => {
    setSample(await supplierImageRecovery.items(id, ["pending", "done", "failed"], 12));
  }, []);

  // Ao abrir: retoma uma execução por concluir ou lê o cabeçalho do catálogo para sugerir o mapeamento.
  useEffect(() => {
    if (!open || !feed) return;
    reset();
    setMapping(normalizeImageMapping({ ...DEFAULT_IMAGE_MAPPING, ...(feed as SupplierFeed & { image_mapping?: unknown }).image_mapping as object }));
    let cancelled = false;
    (async () => {
      try {
        const active = await supplierImageRecovery.activeJob(feed.id);
        if (cancelled) return;
        if (active) {
          const s = await supplierImageRecovery.summary(active.id);
          if (cancelled) return;
          setJobId(active.id); setSummary(s); setMode(active.mode);
          setStep(active.status === "running" ? "run" : "simulation");
          void loadSample(active.id);
          return;
        }
        setBusy("A ler o cabeçalho do catálogo…");
        const p = await supplierImageRecovery.preview(feed.id);
        if (cancelled) return;
        setPreview(p);
        setMapping(p.suggested_mapping);
      } catch (error) {
        if (!cancelled) toast.error((error as Error).message);
      } finally {
        if (!cancelled) setBusy(null);
      }
    })();
    return () => { cancelled = true; };
  }, [open, feed, reset, loadSample]);

  const problems = mappingProblems(mapping, preview?.headers);
  const headers = preview?.headers ?? [];

  const simulate = async (snap: SnapshotInfo) => {
    setSnapshot(snap);
    setBusy("A comparar o catálogo com os produtos…");
    const result = await supplierImageRecovery.simulate(snap.snapshot_id, mode, mapping.product_fields);
    setSummary(result);
    setJobId(result.job_id ?? null);
    if (result.job_id) await loadSample(result.job_id);
    setStep("simulation");
  };

  const loadAndSimulate = async (force = false) => {
    if (!feed) return;
    try {
      setBusy(force ? "A descarregar o catálogo do fornecedor…" : "A preparar o catálogo do fornecedor…");
      const snap = await supplierImageRecovery.loadFromFeed(feed.id, mapping, force);
      await simulate(snap);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const uploadAndSimulate = async (file: File) => {
    if (!feed) return;
    try {
      setBusy("A ler o ficheiro no computador…");
      setUploadProgress(0);
      const snap = await supplierImageRecovery.loadFromFile(feed.id, file, mapping, feed.csv_encoding, setUploadProgress);
      if (snap.status !== "ready") throw new Error(snap.error ?? "O ficheiro não tem linhas com referência e imagem.");
      await simulate(snap);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(null);
      setUploadProgress(null);
    }
  };

  const start = async () => {
    if (!jobId) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setStep("run");
    setRunning(true);
    try {
      const outcome = await runImageRecovery({
        runBatch: () => supplierImageRecovery.runBatch(jobId, RECOVERY_BATCH_SIZE),
        concurrency,
        signal: controller.signal,
        onBatch: () => { void supplierImageRecovery.summary(jobId).then(setSummary).catch(() => undefined); },
      });
      const s = await supplierImageRecovery.summary(jobId);
      setSummary(s);
      if (outcome === "completed") toast.success(`Imagens gravadas em ${nf.format(s.done)} produtos.`);
      if (outcome === "busy") toast.info("Outra sessão está a gravar esta execução. Volte a abrir daqui a pouco.");
    } catch (error) {
      toast.error("A gravação parou: " + (error as Error).message + ". Pode retomar quando quiser.");
      setSummary(await supplierImageRecovery.summary(jobId).catch(() => summary));
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const retryFailed = async () => {
    if (!jobId) return;
    try {
      const n = await supplierImageRecovery.retryFailed(jobId);
      toast.info(`${nf.format(n)} produto(s) voltaram à fila.`);
      await start();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const exportReport = async (statuses?: string[], name = "registo") => {
    if (!jobId) return;
    try {
      const items = await supplierImageRecovery.items(jobId, statuses);
      download(`imagens-${name}-${new Date().toISOString().slice(0, 10)}.csv`, recoveryReportCsv(items));
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const discard = async () => {
    if (!jobId) return;
    await supplierImageRecovery.cancel(jobId).catch(error => toast.error((error as Error).message));
    reset();
    onOpenChange(false);
  };

  const handled = summary ? summary.done + summary.failed + summary.skipped : 0;
  const toProcess = summary ? handled + summary.pending : 0;
  const pct = toProcess ? Math.round((handled / toProcess) * 100) : 0;

  const setColumn = (key: "cover_column" | "gallery_column", value: string) =>
    setMapping(m => ({ ...m, [key]: value === NONE ? "" : value }));
  const toggleReference = (column: string, checked: boolean) =>
    setMapping(m => ({
      ...m,
      reference_columns: checked ? [...m.reference_columns, column] : m.reference_columns.filter(c => c !== column),
    }));
  const toggleField = (field: ProductKeyField, checked: boolean) =>
    setMapping(m => ({
      ...m,
      product_fields: checked
        ? PRODUCT_KEY_FIELDS.filter(f => f === field || m.product_fields.includes(f))
        : m.product_fields.filter(f => f !== field),
    }));

  return (
    <Dialog open={open} onOpenChange={value => { if (!running) onOpenChange(value); }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5" /> Recuperar imagens · {feed?.feed_name}
          </DialogTitle>
          <DialogDescription>
            Procura no catálogo do fornecedor as fotografias dos produtos que já existem. Primeiro vê a simulação;
            só grava quando confirmar. Preços, stock, descrições e imagens já existentes não mudam.
          </DialogDescription>
        </DialogHeader>

        {busy && (
          <div className="flex items-center gap-2 rounded-md border p-3 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" /> {busy}
            {uploadProgress !== null && <Progress value={uploadProgress * 100} className="ml-2 h-2 flex-1" />}
          </div>
        )}

        {step === "mapping" && (
          <div className="space-y-5">
            <section className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Imagem principal (capa)</Label>
                <Select value={mapping.cover_column || NONE} onValueChange={v => setColumn("cover_column", v)} disabled={!headers.length}>
                  <SelectTrigger><SelectValue placeholder="Coluna" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Nenhuma</SelectItem>
                    {headers.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Galeria (imagens adicionais)</Label>
                <Select value={mapping.gallery_column || NONE} onValueChange={v => setColumn("gallery_column", v)} disabled={!headers.length}>
                  <SelectTrigger><SelectValue placeholder="Coluna" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Nenhuma</SelectItem>
                    {headers.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </section>

            <section className="space-y-2">
              <Label>Referência do fornecedor (colunas a comparar)</Label>
              <ScrollArea className="h-28 rounded-md border p-2">
                <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                  {headers.map(h => (
                    <label key={h} className="flex items-center gap-2 text-sm">
                      <Checkbox checked={mapping.reference_columns.includes(h)} onCheckedChange={c => toggleReference(h, c === true)} />
                      <span className="truncate" title={h}>{h}</span>
                    </label>
                  ))}
                </div>
              </ScrollArea>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={mapping.extract_codes} onCheckedChange={v => setMapping(m => ({ ...m, extract_codes: v }))} />
                Aproveitar códigos com formato de SKU dentro do texto (ex.: «Hub 2 AJ-HUB2-W»)
              </label>
            </section>

            <section className="space-y-2">
              <Label>Comparar com</Label>
              <div className="flex flex-wrap gap-4">
                {PRODUCT_KEY_FIELDS.map(f => (
                  <label key={f} className="flex items-center gap-2 text-sm">
                    <Checkbox checked={mapping.product_fields.includes(f)} onCheckedChange={c => toggleField(f, c === true)} />
                    {FIELD_LABELS[f]}
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Primeiro procura a referência exata; se não houver, ignora espaços e hífenes. Quando a mesma referência
                aparece em artigos do catálogo com imagens diferentes, o produto fica de fora como «ambíguo».
              </p>
            </section>

            <section className="space-y-1.5">
              <Label>Endereço base para caminhos relativos (opcional)</Label>
              <Input value={mapping.base_url} placeholder="https://…" onChange={e => setMapping(m => ({ ...m, base_url: e.target.value.trim() }))} />
            </section>

            <section className="space-y-2">
              <Label>Produtos a tratar</Label>
              <RadioGroup value={mode} onValueChange={v => setMode(v as RecoveryMode)} className="space-y-1">
                <label className="flex items-start gap-2 text-sm">
                  <RadioGroupItem value="missing" className="mt-0.5" />
                  <span>Só produtos sem nenhuma imagem (recomendado). Recebem a capa e a galeria do fornecedor.</span>
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <RadioGroupItem value="complete_gallery" className="mt-0.5" />
                  <span>Também completar a galeria de produtos que já têm imagens. A capa atual não muda; só se acrescentam fotografias em falta.</span>
                </label>
              </RadioGroup>
            </section>

            {problems.length > 0 && headers.length > 0 && (
              <p className="flex items-center gap-2 text-sm text-destructive"><AlertTriangle className="h-4 w-4" /> {problems[0]}</p>
            )}
            {preview?.samples?.[0] && mapping.cover_column && (
              <p className="truncate text-xs text-muted-foreground">
                Exemplo: {mapping.reference_columns.map(c => preview.samples[0]![c]).filter(Boolean).join(" · ")} → {preview.samples[0][mapping.cover_column]}
              </p>
            )}
          </div>
        )}

        {step !== "mapping" && summary && (
          <div className="space-y-4">
            {snapshot?.reused && step === "simulation" && (
              <p className="text-xs text-muted-foreground">
                Catálogo reutilizado ({nf.format(snapshot.row_count ?? 0)} artigos), lido{" "}
                {snapshot.ready_at ? new Date(snapshot.ready_at).toLocaleString("pt-PT") : "recentemente"}.{" "}
                <button className="underline" onClick={() => void loadAndSimulate(true)} disabled={!!busy}>Voltar a descarregar</button>
              </p>
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="Produtos analisados" value={summary.eligible} />
              <Stat label="Com correspondência" value={summary.matched} tone="good" />
              <Stat label="Sem correspondência" value={summary.no_match} />
              <Stat label="Ambíguos (não gravados)" value={summary.ambiguous} tone={summary.ambiguous ? "warn" : undefined} />
            </div>
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span>{nf.format(summary.planned_covers)} capas e {nf.format(summary.planned_gallery)} imagens de galeria a importar.</span>
              {Object.entries(summary.by_field).map(([key, n]) => {
                const [field, kind] = key.split(":");
                return <Badge key={key} variant="secondary">{MATCH_FIELD_LABELS[field!] ?? field}{kind === "compact" ? " (sem separadores)" : ""}: {nf.format(n)}</Badge>;
              })}
            </div>

            {step === "run" && (
              <div className="space-y-2 rounded-md border p-3">
                <div className="flex items-center justify-between text-sm">
                  <span>{nf.format(handled)} de {nf.format(toProcess)} produtos tratados</span>
                  <span>{pct}%</span>
                </div>
                <Progress value={pct} />
                <div className="flex flex-wrap gap-3 text-xs">
                  <span className="text-emerald-600">{nf.format(summary.done)} gravados ({nf.format(summary.inserted_images)} imagens)</span>
                  <span>{nf.format(summary.skipped)} ignorados</span>
                  {summary.failed > 0 && <span className="text-destructive">{nf.format(summary.failed)} falharam</span>}
                  <span>{nf.format(summary.pending)} por gravar</span>
                </div>
                {summary.status === "completed" && (
                  <p className="flex items-center gap-1 text-sm text-emerald-600"><CheckCircle2 className="h-4 w-4" /> Concluído.</p>
                )}
              </div>
            )}

            {sample.length > 0 && step === "simulation" && (
              <div className="space-y-1">
                <p className="text-sm font-medium">Exemplos do que vai ser gravado</p>
                <div className="divide-y rounded-md border">
                  {sample.map((item, index) => (
                    <div key={index} className="flex items-center gap-3 p-2 text-sm">
                      {item.cover_url
                        ? <img src={item.cover_url} alt="" loading="lazy" className="h-10 w-10 rounded-xs object-contain bg-muted" />
                        : <div className="h-10 w-10 rounded-xs bg-muted" />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate">{item.product_name ?? "Produto"}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.product_sku} ↔ {item.supplier_ref} · {MATCH_FIELD_LABELS[item.match_field ?? ""] ?? item.match_field}
                          {item.match_kind === "compact" ? " (sem separadores)" : ""}
                        </p>
                      </div>
                      <Badge variant="outline">1 + {item.gallery_urls?.length ?? 0} imagens</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => void exportReport(undefined, "registo")}>
                <Download className="mr-1 h-3.5 w-3.5" /> Registo completo
              </Button>
              <Button size="sm" variant="outline" onClick={() => void exportReport(["no_match", "ambiguous"], "sem-correspondencia")}>
                <Download className="mr-1 h-3.5 w-3.5" /> {RECOVERY_STATUS_LABELS["no_match"]} e ambíguos
              </Button>
              {summary.failed > 0 && (
                <Button size="sm" variant="outline" onClick={() => void exportReport(["failed"], "falhas")}>
                  <Download className="mr-1 h-3.5 w-3.5" /> Falhas
                </Button>
              )}
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          {step === "mapping" ? (
            <>
              <div>
                <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void uploadAndSimulate(f); }} />
                <Button variant="ghost" size="sm" disabled={!!busy || problems.length > 0} onClick={() => fileRef.current?.click()}>
                  <FileUp className="mr-1 h-4 w-4" /> Usar ficheiro do computador
                </Button>
              </div>
              <Button disabled={!!busy || problems.length > 0} onClick={() => void loadAndSimulate(false)}>
                Simular
              </Button>
            </>
          ) : step === "simulation" ? (
            <>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => void discard()} disabled={!!busy}>Descartar</Button>
                <Button variant="ghost" onClick={() => { setStep("mapping"); if (!preview && feed) void supplierImageRecovery.preview(feed.id).then(p => setPreview(p)).catch(() => undefined); }} disabled={!!busy}>
                  Alterar mapeamento
                </Button>
              </div>
              <Button disabled={!!busy || !summary?.pending} onClick={() => void start()}>
                Gravar imagens em {nf.format(summary?.pending ?? 0)} produtos
              </Button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                Pedidos em paralelo
                <Select value={String(concurrency)} onValueChange={v => setConcurrency(Number(v))} disabled={running}>
                  <SelectTrigger className="h-8 w-16"><SelectValue /></SelectTrigger>
                  <SelectContent>{[1, 2, 3, 4].map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                {summary && summary.failed > 0 && !running && (
                  <Button variant="outline" onClick={() => void retryFailed()}><RotateCcw className="mr-1 h-4 w-4" /> Repetir falhas</Button>
                )}
                {running ? (
                  <Button variant="outline" onClick={() => abortRef.current?.abort()}><Pause className="mr-1 h-4 w-4" /> Pausar</Button>
                ) : summary && summary.pending > 0 ? (
                  <Button onClick={() => void start()}><Play className="mr-1 h-4 w-4" /> Retomar</Button>
                ) : (
                  <Button onClick={() => onOpenChange(false)}>Fechar</Button>
                )}
              </div>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: "good" | "warn" | undefined }) {
  const color = tone === "good" ? "text-emerald-600" : tone === "warn" ? "text-amber-600" : "";
  return (
    <div className="rounded-md border p-2">
      <p className={`text-lg font-semibold ${color}`}>{nf.format(value)}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
