import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Loader2, Play, RefreshCw, Sparkles, Truck, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useProductCategoriesList } from "@/hooks/useProductCategories";
import { RELATION_SOURCE_LABEL, RELATION_TYPE_LABEL } from "@/lib/products/productRelationsBulk";
import {
  cancelRelationRun, categoryDescendants, evidenceLines,
  fetchRelationCounts, fetchReviewPage, isActiveRun, listRelationRuns, reviewRelations, runProgress,
  startRelationRun, type RelationRun, type RelationRunKind, type ReviewFilters,
} from "@/lib/products/productRelationsBulkApi";

const ALL = "__all";
const PAGE_SIZE = 50;
const STATUS_LABEL: Record<string, string> = { pending: "Pendente", approved: "Aprovada", rejected: "Rejeitada" };
const RUN_STATUS_LABEL: Record<RelationRun["status"], string> = {
  queued: "Na fila", running: "A correr", done: "Concluída", failed: "Parou", cancelled: "Cancelada",
};
const fmt = (n: number | null | undefined) => (typeof n === "number" ? n.toLocaleString("pt-PT") : "—");
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("pt-PT", { dateStyle: "short", timeStyle: "short" }) : "—");

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BulkRelationsDialog({ open, onOpenChange }: Props) {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const [tab, setTab] = useState("run");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Gerir relações em massa</DialogTitle>
          <DialogDescription>
            Relações do fornecedor e sugestões da IA para todo o catálogo. Tudo o que é novo fica pendente e só aparece na loja depois de aprovado.
          </DialogDescription>
        </DialogHeader>
        {workspaceId ? (
          <Tabs value={tab} onValueChange={setTab} className="flex-1 min-h-0 flex flex-col">
            <TabsList className="self-start">
              <TabsTrigger value="run">Executar</TabsTrigger>
              <TabsTrigger value="review">Rever</TabsTrigger>
              <TabsTrigger value="history">Histórico</TabsTrigger>
            </TabsList>
            <TabsContent value="run" className="flex-1 min-h-0 overflow-auto"><RunTab workspaceId={workspaceId} onReview={() => setTab("review")} /></TabsContent>
            <TabsContent value="review" className="flex-1 min-h-0 overflow-auto"><ReviewTab workspaceId={workspaceId} /></TabsContent>
            <TabsContent value="history" className="flex-1 min-h-0 overflow-auto"><HistoryTab workspaceId={workspaceId} /></TabsContent>
          </Tabs>
        ) : (
          <p className="text-sm text-muted-foreground">Escolha um workspace.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ── Execuções (partilhado pelos separadores) ─────────────────────────────────

function useRuns(workspaceId: string) {
  return useQuery({
    queryKey: ["product-relation-runs", workspaceId],
    queryFn: () => listRelationRuns(workspaceId),
    refetchInterval: (q) => ((q.state.data as RelationRun[] | undefined)?.some(isActiveRun) ? 3000 : false),
  });
}

function sameScope(run: RelationRun, scope: { category_ids: string[]; published_only: boolean; reanalyse?: boolean | undefined }) {
  const a = [...(run.scope?.category_ids ?? [])].sort().join(",");
  const b = [...scope.category_ids].sort().join(",");
  return a === b && !!run.scope?.published_only === scope.published_only && (scope.reanalyse === undefined || !!run.scope?.reanalyse === scope.reanalyse);
}

// ── Executar ────────────────────────────────────────────────────────────────

function RunTab({ workspaceId, onReview }: { workspaceId: string; onReview: () => void }) {
  const qc = useQueryClient();
  const { data: categories = [] } = useProductCategoriesList();
  const { data: runs = [] } = useRuns(workspaceId);
  const { data: feeds = [] } = useQuery({
    queryKey: ["product-relations-feeds", workspaceId],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any).from("supplier_feeds").select("id, feed_name").eq("workspace_id", workspaceId).eq("is_active", true).order("created_at");
      if (error) throw error;
      return (data ?? []) as { id: string; feed_name: string | null }[];
    },
  });

  const [scopeMode, setScopeMode] = useState<"all" | "categories">("all");
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [publishedOnly, setPublishedOnly] = useState(false);
  const [feedId, setFeedId] = useState<string>("");
  const [incremental, setIncremental] = useState(true);
  const [reanalyse, setReanalyse] = useState(false);
  const [confirmAI, setConfirmAI] = useState(false);

  const effectiveFeed = feedId || feeds.find((f) => /visiotech/i.test(f.feed_name || ""))?.id || feeds[0]?.id || "";
  const scope = { category_ids: scopeMode === "categories" ? selectedCats : [], published_only: publishedOnly };
  const roots = categories.filter((c) => !c.parent_id);
  const childrenOf = (id: string) => categories.filter((c) => c.parent_id === id);

  const latest = (kind: RelationRunKind, dry: boolean) => runs.find((r) => r.kind === kind && r.dry_run === dry);
  const activeSupplier = runs.find((r) => r.kind === "supplier_feed" && isActiveRun(r));
  const activeAI = runs.find((r) => r.kind === "ai" && !r.dry_run && isActiveRun(r));
  const aiEstimate = runs.find((r) => r.kind === "ai" && r.dry_run && r.status === "done" && sameScope(r, { ...scope, reanalyse }));

  const start = useMutation({
    mutationFn: (input: { kind: RelationRunKind; dryRun: boolean }) =>
      startRelationRun({
        workspaceId, kind: input.kind, dryRun: input.dryRun,
        feedId: input.kind === "supplier_feed" ? effectiveFeed : null,
        incremental,
        scope: input.kind === "ai" ? { ...scope, reanalyse } : scope,
      }),
    onSuccess: (_d, v) => {
      toast.success(v.dryRun ? "Simulação iniciada" : "Execução iniciada em segundo plano");
      qc.invalidateQueries({ queryKey: ["product-relation-runs", workspaceId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleCat = (id: string, checked: boolean) =>
    setSelectedCats((prev) => (checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)));

  const scopeInvalid = scopeMode === "categories" && selectedCats.length === 0;
  const supplierSim = latest("supplier_feed", true);
  const supplierRun = latest("supplier_feed", false);
  const aiRun = latest("ai", false);
  const aiSummary = aiEstimate?.summary ?? {};
  const remaining = aiSummary["credits_remaining"] as number | null | undefined;
  const creditsNeeded = (aiSummary["credits_needed_max"] as number | undefined) ?? 0;

  return (
    <div className="space-y-4 py-2">
      <section className="rounded-lg border p-4 space-y-3">
        <h3 className="font-medium">Âmbito</h3>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="radio" checked={scopeMode === "all"} onChange={() => setScopeMode("all")} /> Catálogo completo</label>
          <label className="flex items-center gap-2"><input type="radio" checked={scopeMode === "categories"} onChange={() => setScopeMode("categories")} /> Por categoria</label>
          <label className="flex items-center gap-2"><Checkbox checked={publishedOnly} onCheckedChange={(v) => setPublishedOnly(v === true)} /> Só produtos publicados na loja</label>
        </div>
        {scopeMode === "categories" && (
          <ScrollArea className="h-48 rounded-xs border p-2">
            {roots.map((root) => (
              <div key={root.id} className="py-0.5">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <Checkbox checked={selectedCats.includes(root.id)} onCheckedChange={(v) => toggleCat(root.id, v === true)} /> {root.name}
                </label>
                {childrenOf(root.id).map((c) => (
                  <label key={c.id} className="ml-6 flex items-center gap-2 text-sm text-muted-foreground">
                    <Checkbox checked={selectedCats.includes(c.id) || selectedCats.includes(root.id)} disabled={selectedCats.includes(root.id)} onCheckedChange={(v) => toggleCat(c.id, v === true)} /> {c.name}
                  </label>
                ))}
              </div>
            ))}
          </ScrollArea>
        )}
      </section>

      <section className="rounded-lg border p-4 space-y-3">
        <div className="flex items-center gap-2"><Truck className="h-4 w-4" /><h3 className="font-medium">Fonte 1 — Fornecedor (produtos relacionados do feed)</h3></div>
        <p className="text-sm text-muted-foreground">
          Lê a coluna «related_products» do feed e liga cada referência ao produto com o mesmo SKU neste workspace. Fica «Compatível» quando a ficha do fornecedor refere o outro produto; caso contrário «Relacionado». Pares que já existem (manuais, aprovados ou rejeitados) nunca são recriados.
        </p>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Select value={effectiveFeed} onValueChange={setFeedId}>
            <SelectTrigger className="w-64"><SelectValue placeholder="Escolha o feed" /></SelectTrigger>
            <SelectContent>{feeds.map((f) => <SelectItem key={f.id} value={f.id}>{f.feed_name || "Feed sem nome"}</SelectItem>)}</SelectContent>
          </Select>
          <label className="flex items-center gap-2"><Checkbox checked={incremental} onCheckedChange={(v) => setIncremental(v === true)} /> Incremental (só referências que mudaram desde a última importação)</label>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={!effectiveFeed || scopeInvalid || start.isPending || !!activeSupplier} onClick={() => start.mutate({ kind: "supplier_feed", dryRun: true })}>
            <RefreshCw className="h-4 w-4 mr-2" /> Simular
          </Button>
          <Button size="sm" disabled={!effectiveFeed || scopeInvalid || start.isPending || !!activeSupplier || supplierSim?.status !== "done"} onClick={() => start.mutate({ kind: "supplier_feed", dryRun: false })}>
            <Play className="h-4 w-4 mr-2" /> Importar como pendentes
          </Button>
        </div>
        {supplierSim && <RunCard run={supplierSim} />}
        {supplierRun && <RunCard run={supplierRun} onReview={onReview} />}
      </section>

      <section className="rounded-lg border p-4 space-y-3">
        <div className="flex items-center gap-2"><Sparkles className="h-4 w-4" /><h3 className="font-medium">Fonte 2 — Sugestões com IA</h3></div>
        <p className="text-sm text-muted-foreground">
          Para cada produto, escolhe até 60 candidatos em todo o catálogo por sinais reais (fornecedor, ficha, vendas, família da referência, categoria, marca) e pede à IA alternativas, versões superiores, complementos e relacionados. Compatível e obrigatório só com documentação explícita na ficha. Cada sugestão guarda a evidência e a justificação. Produtos sem candidatos não gastam créditos.
        </p>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={reanalyse} onCheckedChange={(v) => setReanalyse(v === true)} /> Voltar a analisar produtos já analisados</label>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={scopeInvalid || start.isPending} onClick={() => start.mutate({ kind: "ai", dryRun: true })}>
            <RefreshCw className="h-4 w-4 mr-2" /> Estimar créditos
          </Button>
          <Button size="sm" disabled={scopeInvalid || start.isPending || !!activeAI || !aiEstimate} onClick={() => setConfirmAI(true)}>
            <Play className="h-4 w-4 mr-2" /> Iniciar sugestões
          </Button>
          {activeAI && (
            <Button variant="ghost" size="sm" onClick={() => cancelRelationRun(activeAI.id).then(() => qc.invalidateQueries({ queryKey: ["product-relation-runs", workspaceId] }))}>
              <X className="h-4 w-4 mr-2" /> Parar
            </Button>
          )}
        </div>
        {!aiEstimate && <p className="text-xs text-muted-foreground">Estime primeiro os créditos para este âmbito.</p>}
        {latest("ai", true) && <RunCard run={latest("ai", true)!} />}
        {aiRun && <RunCard run={aiRun} onReview={onReview} />}
      </section>

      <AlertDialog open={confirmAI} onOpenChange={setConfirmAI}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Iniciar sugestões com IA?</AlertDialogTitle>
            <AlertDialogDescription>
              Até {fmt(creditsNeeded)} créditos de IA (1 por produto com candidatos) para {fmt(aiSummary["products_to_analyse"])} produtos.
              {typeof remaining === "number" && ` Créditos disponíveis no plano: ${fmt(remaining)}.`}
              {typeof remaining === "number" && remaining < creditsNeeded && " Os créditos não chegam para todo o âmbito: a execução para quando acabarem e os restantes ficam na fila."}
              {" "}Corre no servidor em segundo plano; as sugestões ficam pendentes para revisão.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => start.mutate({ kind: "ai", dryRun: false })}>Iniciar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function RunCard({ run, onReview }: { run: RelationRun; onReview?: (() => void) | undefined }) {
  const s = run.summary ?? {};
  const st = s["stats"] ?? {};
  return (
    <div className="rounded-md bg-muted/40 p-3 text-sm space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{run.dry_run ? "Simulação" : "Execução"}</Badge>
        <Badge variant={run.status === "failed" ? "destructive" : "secondary"}>{RUN_STATUS_LABEL[run.status]}</Badge>
        <span className="text-muted-foreground">{when(run.created_at)}</span>
        {isActiveRun(run) && <Loader2 className="h-4 w-4 animate-spin" />}
      </div>
      {isActiveRun(run) && run.total > 0 && (
        <div className="space-y-1"><Progress value={runProgress(run)} /><p className="text-xs text-muted-foreground">{fmt(run.processed)} de {fmt(run.total)}</p></div>
      )}
      {run.error && <p className="text-destructive">{run.error}</p>}
      {run.kind === "supplier_feed" && st.feed_rows !== undefined && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5">
          <li>Referências do feed com relacionados: <b>{fmt(st.rows_with_related)}</b></li>
          <li>Produtos do catálogo abrangidos: <b>{fmt(st.products_covered)}</b></li>
          <li>Produtos que recebem relações novas: <b>{fmt(st.products_with_new)}</b></li>
          <li>Relações novas: <b>{fmt(st.pairs_new)}</b> ({fmt(st.new_compatible_documented)} compatíveis com ficha, {fmt(st.new_related)} relacionadas)</li>
          <li>Já existentes (preservadas): {fmt(st.pairs_existing)}</li>
          <li>Referência relacionada fora do catálogo: {fmt(st.pairs_target_missing)}</li>
          <li>Produto do feed fora do catálogo: {fmt(st.sources_missing)}</li>
          <li>SKU repetido no catálogo (ignorado): {fmt(st.sources_ambiguous + st.pairs_target_ambiguous)}</li>
          {st.rows_unchanged > 0 && <li>Sem alterações desde a última importação: {fmt(st.rows_unchanged)}</li>}
          {st.stale_pending > 0 && <li>Pendentes que saíram do feed: {fmt(st.stale_pending)}</li>}
          {!run.dry_run && <li>Relações criadas: <b>{fmt(run.relations_created)}</b></li>}
        </ul>
      )}
      {run.kind === "ai" && run.dry_run && s["products_in_scope"] !== undefined && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5">
          <li>Produtos no âmbito: <b>{fmt(s["products_in_scope"])}</b></li>
          <li>Já analisados (saltados): {fmt(s["products_already_analysed"])}</li>
          <li>Produtos com candidatos (estimativa): <b>{fmt(s["products_with_candidates_estimate"])}</b></li>
          <li>Candidatos por produto: {s["avg_candidates_per_product"]} (com sinal forte: {s["avg_strong_candidates_per_product"]})</li>
          <li>Sugestões possíveis: até {fmt(s["max_suggestions"])}</li>
          <li>Dados de vendas em conjunto: {s["sales_pairs"] ? `${fmt(s["sales_pairs"])} pares` : "ainda não há"}</li>
          <li>Créditos necessários: até <b>{fmt(s["credits_needed_max"])}</b></li>
          <li>Créditos disponíveis: {s["credits_remaining"] == null ? "—" : fmt(s["credits_remaining"])}</li>
        </ul>
      )}
      {run.kind === "ai" && !run.dry_run && (
        <p>Produtos analisados: <b>{fmt(run.processed)}</b> de {fmt(run.total)} · sugestões criadas: <b>{fmt(run.relations_created)}</b> · créditos usados: {fmt(run.credits_used)}{run.failed ? ` · falhas: ${fmt(run.failed)}` : ""}</p>
      )}
      {!run.dry_run && run.relations_created > 0 && onReview && (
        <Button variant="link" size="sm" className="px-0" onClick={onReview}>Rever as relações pendentes</Button>
      )}
    </div>
  );
}

// ── Rever ───────────────────────────────────────────────────────────────────

function ReviewTab({ workspaceId }: { workspaceId: string }) {
  const qc = useQueryClient();
  const { data: categories = [] } = useProductCategoriesList();
  const [filters, setFilters] = useState<ReviewFilters>({ validation_status: "pending" });
  const [category, setCategory] = useState<string>(ALL);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<null | { action: "approve" | "reject"; all: boolean }>(null);

  const tree = useMemo(() => (category === ALL ? null : categoryDescendants(categories, [category])), [categories, category]);
  const { data: counts = [] } = useQuery({ queryKey: ["product-relation-counts", workspaceId], queryFn: () => fetchRelationCounts(workspaceId) });
  const { data, isLoading } = useQuery({
    queryKey: ["product-relation-review", workspaceId, filters, category, page],
    queryFn: () => fetchReviewPage(workspaceId, filters, page, PAGE_SIZE, tree),
  });
  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const pendingTotal = counts.filter((c) => c.validation_status === "pending").reduce((s, c) => s + c.count, 0);

  const setFilter = (k: keyof ReviewFilters, v: string) => {
    setFilters((f) => ({ ...f, [k]: v === ALL ? undefined : v }));
    setPage(0);
    setSelected([]);
  };

  const review = useMutation({
    mutationFn: ({ action, all }: { action: "approve" | "reject"; all: boolean }) =>
      reviewRelations(workspaceId, action, all ? { filters: { ...filters, category_ids: category === ALL ? undefined : [category] } } : { ids: selected }),
    onSuccess: (n, v) => {
      toast.success(`${fmt(n)} relações ${v.action === "approve" ? "aprovadas" : "rejeitadas"}`);
      setSelected([]);
      qc.invalidateQueries({ queryKey: ["product-relation-review", workspaceId] });
      qc.invalidateQueries({ queryKey: ["product-relation-counts", workspaceId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const pendingView = filters.validation_status === "pending";
  const allOnPage = rows.length > 0 && rows.every((r) => selected.includes(r.id));

  return (
    <div className="space-y-3 py-2">
      <p className="text-sm text-muted-foreground">Pendentes no workspace: <b>{fmt(pendingTotal)}</b>. A aprovação ativa a relação na loja; a rejeição impede que volte a ser sugerida.</p>
      <div className="flex flex-wrap gap-2">
        <Select value={filters.validation_status ?? ALL} onValueChange={(v) => setFilter("validation_status", v)}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos os estados</SelectItem>
            {Object.entries(STATUS_LABEL).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filters.source ?? ALL} onValueChange={(v) => setFilter("source", v)}>
          <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todas as origens</SelectItem>
            {Object.entries(RELATION_SOURCE_LABEL).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filters.relation_type ?? ALL} onValueChange={(v) => setFilter("relation_type", v)}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos os tipos</SelectItem>
            {Object.entries(RELATION_TYPE_LABEL).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={(v) => { setCategory(v); setPage(0); setSelected([]); }}>
          <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todas as categorias</SelectItem>
            {categories.filter((c) => !c.parent_id).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {pendingView && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={!selected.length || review.isPending} onClick={() => review.mutate({ action: "approve", all: false })}><Check className="h-4 w-4 mr-1" /> Aprovar selecionadas ({selected.length})</Button>
          <Button size="sm" variant="outline" disabled={!selected.length || review.isPending} onClick={() => review.mutate({ action: "reject", all: false })}><X className="h-4 w-4 mr-1" /> Rejeitar selecionadas</Button>
          <Button size="sm" variant="secondary" disabled={!total || review.isPending} onClick={() => setConfirm({ action: "approve", all: true })}>Aprovar todas as {fmt(total)} do filtro</Button>
          <Button size="sm" variant="ghost" disabled={!total || review.isPending} onClick={() => setConfirm({ action: "reject", all: true })}>Rejeitar todas do filtro</Button>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            {pendingView && <TableHead className="w-8"><Checkbox checked={allOnPage} onCheckedChange={(v) => setSelected(v === true ? rows.map((r) => r.id) : [])} /></TableHead>}
            <TableHead>Produto</TableHead>
            <TableHead>Relação</TableHead>
            <TableHead>Produto relacionado</TableHead>
            <TableHead>Origem</TableHead>
            <TableHead>Evidência e justificação</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <TableRow><TableCell colSpan={6}><Loader2 className="h-4 w-4 animate-spin" /></TableCell></TableRow>}
          {!isLoading && rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">Sem relações para estes filtros.</TableCell></TableRow>}
          {rows.map((r) => (
            <TableRow key={r.id}>
              {pendingView && <TableCell><Checkbox checked={selected.includes(r.id)} onCheckedChange={(v) => setSelected((s) => (v === true ? [...s, r.id] : s.filter((x) => x !== r.id)))} /></TableCell>}
              <TableCell className="text-sm"><div className="font-medium">{r.source_product?.name || "—"}</div><div className="font-mono text-xs text-muted-foreground">{r.source_product?.sku}</div></TableCell>
              <TableCell><Badge variant="outline">{RELATION_TYPE_LABEL[r.relation_type as keyof typeof RELATION_TYPE_LABEL] ?? r.relation_type}</Badge>{!pendingView && <div className="text-xs text-muted-foreground mt-1">{STATUS_LABEL[r.validation_status ?? "pending"]}</div>}</TableCell>
              <TableCell className="text-sm"><div className="font-medium">{r.target_product?.name || "—"}</div><div className="font-mono text-xs text-muted-foreground">{r.target_product?.sku}</div></TableCell>
              <TableCell className="text-xs">{RELATION_SOURCE_LABEL[r.source ?? "manual"] ?? r.source}{r.confidence && <div className="text-muted-foreground">confiança {r.confidence}</div>}</TableCell>
              <TableCell className="text-xs max-w-sm">
                {r.reason && <div className="font-medium">{r.reason}</div>}
                <ul className="list-disc ml-4 text-muted-foreground">{evidenceLines(r.evidence).slice(0, 4).map((e, i) => <li key={i}>{e}</li>)}</ul>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{fmt(total)} relações</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={page === 0} onClick={() => { setPage((p) => p - 1); setSelected([]); }}>Anterior</Button>
          <Button size="sm" variant="outline" disabled={(page + 1) * PAGE_SIZE >= total} onClick={() => { setPage((p) => p + 1); setSelected([]); }}>Seguinte</Button>
        </div>
      </div>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.action === "approve" ? "Aprovar" : "Rejeitar"} {fmt(total)} relações pendentes?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.action === "approve"
                ? "Passam a aparecer na loja nas páginas dos produtos."
                : "Ficam rejeitadas e não voltam a ser sugeridas."}{" "}
              Só são afetadas relações pendentes que correspondem aos filtros atuais.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirm && review.mutate(confirm)}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ── Histórico ───────────────────────────────────────────────────────────────

function HistoryTab({ workspaceId }: { workspaceId: string }) {
  const qc = useQueryClient();
  const { data: runs = [], isLoading } = useRuns(workspaceId);
  if (isLoading) return <Loader2 className="h-4 w-4 animate-spin" />;
  if (!runs.length) return <p className="text-sm text-muted-foreground py-4">Ainda não há execuções.</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Data</TableHead>
          <TableHead>Fonte</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>Progresso</TableHead>
          <TableHead>Relações criadas</TableHead>
          <TableHead>Créditos</TableHead>
          <TableHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {runs.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="text-xs">{when(r.created_at)}</TableCell>
            <TableCell className="text-xs">{r.kind === "ai" ? "IA" : "Fornecedor"}{r.scope?.category_ids?.length ? ` · ${r.scope.category_ids.length} categorias` : " · catálogo"}</TableCell>
            <TableCell className="text-xs">{r.dry_run ? "Simulação" : "Execução"}</TableCell>
            <TableCell className="text-xs">{RUN_STATUS_LABEL[r.status]}{r.error && <div className="text-destructive">{r.error}</div>}</TableCell>
            <TableCell className="text-xs w-40">{r.total ? <><Progress value={runProgress(r)} /><span>{fmt(r.processed)}/{fmt(r.total)}</span></> : "—"}</TableCell>
            <TableCell className="text-xs">{r.dry_run ? `${fmt(r.summary?.["stats"]?.pairs_new ?? r.summary?.["max_suggestions"])} possíveis` : fmt(r.relations_created)}</TableCell>
            <TableCell className="text-xs">{r.kind === "ai" ? (r.dry_run ? `até ${fmt(r.credits_estimated)}` : fmt(r.credits_used)) : "—"}</TableCell>
            <TableCell>{isActiveRun(r) && !r.dry_run && <Button size="sm" variant="ghost" onClick={() => cancelRelationRun(r.id).then(() => qc.invalidateQueries({ queryKey: ["product-relation-runs", workspaceId] }))}>Parar</Button>}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
