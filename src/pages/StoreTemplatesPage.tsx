import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { toast } from "sonner";
import { CheckCircle2, Eye, LayoutTemplate, Loader2, Rocket, Save, Undo2 } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useStoreCategoryTreeWithCounts } from "@/hooks/useStoreProducts";
import {
  publishErrorMessage,
  usePublishStoreTemplate,
  useSaveStoreTemplateDraft,
  useStoreTemplateAdmin,
  useStoreTemplateSampleProduct,
} from "@/hooks/store/useStoreTemplate";
import {
  PRODUCT_LAYOUT_OPTIONS,
  STORE_TEMPLATES,
  defaultTemplateConfig,
  getTemplate,
  parseTemplateConfig,
  publishState,
  publishSummary,
  sameConfig,
  switchTemplate,
  type ProductLayout,
  type StoreTemplateConfig,
  type StoreTemplateKey,
} from "@/lib/store/templates/storeTemplates";
import { uploadStoreSlideImage } from "@/lib/store/templates/uploadSlideImage";
import { buildStoreNavTree, hiddenSelections } from "@/lib/store/templates/storeNavigation";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ProductLayoutThumbnail, TemplateThumbnail } from "@/components/store/templates/admin/TemplateThumbnail";
import { TemplatePreviewDialog } from "@/components/store/templates/admin/TemplatePreviewDialog";
import { TemplateConfigEditor } from "@/components/store/templates/admin/TemplateConfigEditor";

const dateFmt = new Intl.DateTimeFormat("pt-PT", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Lisbon" });

export default function StoreTemplatesPage() {
  const { currentWorkspace } = useWorkspace();
  const wsId = currentWorkspace?.id;
  const { data: storeSettings } = useStoreSettings();
  const rowQ = useStoreTemplateAdmin(wsId);
  const { tree } = useStoreCategoryTreeWithCounts(wsId);
  const save = useSaveStoreTemplateDraft(wsId);
  const publish = usePublishStoreTemplate(wsId);

  const row = rowQ.data ?? null;
  const savedDraft = useMemo(
    () => (row?.draft ? parseTemplateConfig(row.draft) : row?.published ? parseTemplateConfig(row.published) : defaultTemplateConfig()),
    [row],
  );
  const [form, setForm] = useState<StoreTemplateConfig>(savedDraft);
  useEffect(() => setForm(savedDraft), [savedDraft]);

  const [previewOf, setPreviewOf] = useState<StoreTemplateKey | null>(null);
  const [previewLayout, setPreviewLayout] = useState<ProductLayout | null>(null);
  // Um produto publicado da loja, para pré-visualizar a página de produto.
  const sampleProductQ = useStoreTemplateSampleProduct(wsId);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const state = publishState(row);
  const dirty = !sameConfig(form, savedDraft);
  const navTree = useMemo(() => (tree && wsId ? buildStoreNavTree(tree, wsId) : []), [tree, wsId]);
  const hidden = useMemo(() => hiddenSelections(form, navTree), [form, navTree]);

  const storeSlugOrId = storeSettings?.store_slug?.trim() || wsId || "";
  const storePath = `/store/${storeSlugOrId}`;
  const sampleProductPath = sampleProductQ.data ? `${storePath}/product/${sampleProductQ.data}` : null;
  const activeProductLayout = (row?.published ? parseTemplateConfig(row.published) : defaultTemplateConfig()).productLayout;

  const doSave = async () => {
    try {
      await save.mutateAsync({ config: form, exists: !!row });
      toast.success("Rascunho guardado. A loja pública não mudou.");
      return true;
    } catch (e) {
      toast.error("Não foi possível guardar o rascunho: " + ((e as { message?: string | undefined })?.message || "tente novamente"));
      return false;
    }
  };

  const doPublish = async () => {
    try {
      const at = await publish.mutateAsync(row?.published_at ?? null);
      toast.success(`Template «${getTemplate(form.template).name}» publicado em ${dateFmt.format(new Date(at))}.`);
    } catch (e) {
      toast.error(publishErrorMessage(e));
    } finally {
      setConfirmPublish(false);
    }
  };

  const doDiscard = async () => {
    const base = row?.published ? parseTemplateConfig(row.published) : defaultTemplateConfig();
    try {
      await save.mutateAsync({ config: base, exists: !!row });
      toast.success("Rascunho reposto com a versão publicada.");
    } catch (e) {
      toast.error("Não foi possível repor: " + ((e as { message?: string | undefined })?.message || "tente novamente"));
    } finally {
      setConfirmDiscard(false);
    }
  };

  if (!wsId || rowQ.isLoading) {
    return (
      <DashboardLayout>
        <div className="mx-auto w-full max-w-5xl space-y-4 p-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-64 w-full" />
        </div>
      </DashboardLayout>
    );
  }

  if (rowQ.isError) {
    return (
      <DashboardLayout>
        <div className="mx-auto w-full max-w-5xl p-6">
          <IXCard title="Templates da loja">
            <p className="text-sm text-muted-foreground">
              Não foi possível carregar os templates. Se acabou de atualizar o FastCRM, confirme que a migração 0247 foi aplicada.
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => rowQ.refetch()}>
              Tentar novamente
            </Button>
          </IXCard>
        </div>
      </DashboardLayout>
    );
  }

  const activeName = getTemplate(state.activeKey).name;
  const canPublish = !!row && !dirty && (state.hasUnpublishedChanges || !state.hasPublished);

  return (
    <>
      <Helmet>
        <title>Templates da loja | FastCRM</title>
      </Helmet>
      <DashboardLayout>
        <div className="mx-auto w-full max-w-5xl px-4 pb-10 sm:px-6">
          <div className="sticky top-0 z-20 -mx-4 mb-6 border-b bg-background/95 px-4 py-4 backdrop-blur-sm supports-[backdrop-filter]:bg-background/75 sm:-mx-6 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight sm:text-2xl">
                  <LayoutTemplate className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  Templates da loja
                </h1>
                <p className="mt-0.5 text-sm text-muted-foreground" aria-live="polite">
                  Ativo na loja: <strong>{activeName}</strong>
                  {row?.published_at ? ` · publicado em ${dateFmt.format(new Date(row.published_at))}` : " · aspeto atual (nunca publicado)"}
                  {dirty ? " · alterações por guardar" : state.hasUnpublishedChanges ? " · rascunho por publicar" : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setPreviewOf(form.template)} className="gap-1.5">
                  <Eye className="h-4 w-4" aria-hidden="true" /> Pré-visualizar
                </Button>
                <Button variant="outline" onClick={doSave} disabled={!dirty || save.isPending} className="gap-1.5">
                  {save.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  Guardar rascunho
                </Button>
                <Button onClick={() => setConfirmPublish(true)} disabled={!canPublish || publish.isPending} className="gap-1.5">
                  {publish.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" aria-hidden="true" />}
                  Publicar
                </Button>
              </div>
            </div>
            {dirty && (
              <p className="mt-2 text-xs text-muted-foreground">Guarde o rascunho para o poder pré-visualizar com estas alterações e publicar.</p>
            )}
          </div>

          <section aria-labelledby="templates-disponiveis" className="space-y-3">
            <h2 id="templates-disponiveis" className="text-base font-semibold">
              Templates disponíveis
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {STORE_TEMPLATES.map((t) => {
                const isActive = state.activeKey === t.key;
                const isChosen = form.template === t.key;
                return (
                  <li key={t.key}>
                    <article
                      aria-labelledby={`tpl-${t.key}`}
                      data-testid={`template-card-${t.key}`}
                      className={`flex h-full flex-col overflow-hidden rounded-2xl border bg-card ${isChosen ? "ring-2 ring-primary" : ""}`}
                    >
                      <TemplateThumbnail
                        template={t.key}
                        primaryColor={storeSettings?.primary_color}
                        accentColor={storeSettings?.accent_color}
                        className="aspect-[16/10] w-full border-b bg-muted"
                      />
                      <div className="flex flex-1 flex-col gap-2 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 id={`tpl-${t.key}`} className="font-semibold">
                            {t.name}
                          </h3>
                          {isActive && (
                            <Badge className="gap-1">
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />{" "}
                              Ativo na loja
                            </Badge>
                          )}
                          {isChosen && !isActive && (
                            <Badge variant="secondary">No rascunho</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {t.description}
                        </p>
                        {t.basis && (
                          <p className="text-xs text-muted-foreground">
                            Porquê: {t.basis}
                          </p>
                        )}
                        <ul className="flex flex-wrap gap-1.5">
                          {t.highlights.map((h) => (
                            <li
                              key={h}
                              className="rounded-full bg-muted px-2 py-0.5 text-xs"
                            >
                              {h}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-auto flex flex-wrap gap-2 pt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPreviewOf(t.key)}
                            aria-label={`Pré-visualizar ${t.name}`}
                          >
                            <Eye
                              className="mr-1.5 h-4 w-4"
                              aria-hidden="true"
                            />{" "}
                            Pré-visualizar
                          </Button>
                          <Button
                            size="sm"
                            variant={isChosen ? "secondary" : "default"}
                            disabled={isChosen}
                            aria-pressed={isChosen}
                            onClick={() =>
                              setForm((f) => switchTemplate(f, t.key))
                            }
                          >
                            {isChosen ? "Escolhido" : "Escolher"}
                          </Button>
                        </div>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="pagina-de-produto" className="mt-8 space-y-3">
            <h2 id="pagina-de-produto" className="text-base font-semibold">
              Página de produto
            </h2>
            <p className="text-sm text-muted-foreground">
              Como a informação de cada produto é arrumada na loja. Vale para qualquer template e só muda para os clientes
              depois de publicar.
            </p>
            <ul className="grid gap-4 sm:grid-cols-2">
              {PRODUCT_LAYOUT_OPTIONS.map((o) => {
                const isActive = activeProductLayout === o.key;
                const isChosen = form.productLayout === o.key;
                return (
                  <li key={o.key}>
                    <article
                      aria-labelledby={`layout-${o.key}`}
                      data-testid={`product-layout-card-${o.key}`}
                      className={`flex h-full flex-col overflow-hidden rounded-2xl border bg-card ${isChosen ? "ring-2 ring-primary" : ""}`}
                    >
                      <ProductLayoutThumbnail
                        layout={o.key}
                        primaryColor={storeSettings?.primary_color}
                        className="aspect-[16/10] w-full border-b bg-muted"
                      />
                      <div className="flex flex-1 flex-col gap-2 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 id={`layout-${o.key}`} className="font-semibold">
                            {o.name}
                          </h3>
                          {isActive && (
                            <Badge className="gap-1">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Ativo na loja
                            </Badge>
                          )}
                          {isChosen && !isActive && <Badge variant="secondary">No rascunho</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">{o.description}</p>
                        <ul className="flex flex-wrap gap-1.5">
                          {o.highlights.map((h) => (
                            <li key={h} className="rounded-full bg-muted px-2 py-0.5 text-xs">
                              {h}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-auto flex flex-wrap gap-2 pt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={!sampleProductPath}
                            onClick={() => setPreviewLayout(o.key)}
                            aria-label={`Pré-visualizar ${o.name}`}
                          >
                            <Eye className="mr-1.5 h-4 w-4" aria-hidden="true" /> Pré-visualizar
                          </Button>
                          <Button
                            size="sm"
                            variant={isChosen ? "secondary" : "default"}
                            disabled={isChosen}
                            aria-pressed={isChosen}
                            onClick={() => setForm((f) => ({ ...f, productLayout: o.key }))}
                          >
                            {isChosen ? "Escolhido" : "Escolher"}
                          </Button>
                        </div>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
            {!sampleProductPath && !sampleProductQ.isLoading && (
              <p className="text-xs text-muted-foreground">
                A pré-visualização da página de produto precisa de pelo menos um produto publicado na loja.
              </p>
            )}
          </section>

          <section aria-labelledby="configurar-template" className="mt-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="configurar-template" className="text-base font-semibold">
                Configurar «{getTemplate(form.template).name}»
              </h2>
              {state.hasPublished && (state.hasUnpublishedChanges || dirty) && (
                <Button variant="ghost" size="sm" onClick={() => setConfirmDiscard(true)} className="gap-1.5">
                  <Undo2 className="h-4 w-4" aria-hidden="true" /> Repor a versão publicada
                </Button>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Os slides criam-se aqui. Logótipo, banner, cores, nome e descrição
              vêm das Definições da Loja. Só aparecem categorias com «Mostrar na
              online» ligado (e cuja categoria superior também está visível).
            </p>
            <TemplateConfigEditor
              config={form}
              onChange={setForm}
              tree={navTree}
              hidden={hidden}
              onUploadSlideImage={(file) => uploadStoreSlideImage(wsId, file)}
            />
          </section>
        </div>

        {previewOf && (
          <TemplatePreviewDialog
            open={!!previewOf}
            onOpenChange={(o) => !o && setPreviewOf(null)}
            template={previewOf}
            storePath={storePath}
            hasUnsavedChanges={dirty}
          />
        )}

        {previewLayout && sampleProductPath && (
          <TemplatePreviewDialog
            open
            onOpenChange={(o) => !o && setPreviewLayout(null)}
            template={form.template}
            storePath={storePath}
            productLayout={previewLayout}
            productPath={sampleProductPath}
            hasUnsavedChanges={dirty}
          />
        )}

        <AlertDialog open={confirmPublish} onOpenChange={setConfirmPublish}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Publicar na loja online?</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-2">
                  {publishSummary(row).map((l) => (
                    <p key={l}>{l}</p>
                  ))}
                  <p>Os clientes passam a ver esta versão de imediato. Produtos, preços, stock e encomendas não mudam.</p>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  doPublish();
                }}
                disabled={publish.isPending}
              >
                Publicar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Repor a versão publicada?</AlertDialogTitle>
              <AlertDialogDescription>
                O rascunho e as alterações por guardar são substituídos pela configuração publicada. A loja pública não muda.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  doDiscard();
                }}
              >
                Repor
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DashboardLayout>
    </>
  );
}
