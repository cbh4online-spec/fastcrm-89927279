import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, Save } from "lucide-react";
import {
  DEFAULT_BUSINESS_PAGE,
  parseBusinessPage,
  type BusinessPageConfig,
} from "../../../../supabase/functions/_shared/businessQuote";

// store_settings.business_page ainda não está nos tipos gerados do Supabase.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any;

const lines = (v: string[]) => v.join("\n");
const toList = (v: string) =>
  v
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

type ListKey = "reasons" | "steps" | "space_types" | "needs";
const emptyListText: Record<ListKey, string> = { reasons: "", steps: "", space_types: "", needs: "" };
const listsToText = (c: BusinessPageConfig): Record<ListKey, string> => ({
  reasons: lines(c.reasons),
  steps: lines(c.steps),
  space_types: lines(c.space_types),
  needs: lines(c.needs),
});

// Público-alvo: uma linha por bloco, "Título | texto".
const audiencesToText = (a: BusinessPageConfig["audiences"]) =>
  a.map((x) => (x.text ? `${x.title} | ${x.text}` : x.title)).join("\n");
const textToAudiences = (v: string) =>
  toList(v).map((l) => {
    const [title, ...rest] = l.split("|");
    return { title: title!.trim(), text: rest.join("|").trim() };
  });

/** Definições da página pública «Para empresas» (store_settings.business_page). */
export function StoreBusinessPageSettings({ storeUrl }: { storeUrl?: string | undefined }) {
  const { currentWorkspace } = useWorkspace();
  const wsId = currentWorkspace?.id;
  const qc = useQueryClient();
  const [form, setForm] = useState<BusinessPageConfig>(DEFAULT_BUSINESS_PAGE);
  const [audiencesText, setAudiencesText] = useState("");
  // Texto tal como escrito (uma opção por linha); só é limpo ao guardar.
  const [listText, setListText] = useState<Record<ListKey, string>>(emptyListText);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["store-business-page-admin", wsId],
    enabled: !!wsId,
    queryFn: async () => {
      const { data, error } = await sb
        .from("store_settings")
        .select("id, business_page")
        .eq("workspace_id", wsId)
        .maybeSingle();
      if (error) throw error;
      return { exists: !!data, config: parseBusinessPage(data?.business_page) };
    },
  });

  useEffect(() => {
    if (data) {
      setForm(data.config);
      setAudiencesText(audiencesToText(data.config.audiences));
      setListText(listsToText(data.config));
    }
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      const config = parseBusinessPage({
        ...form,
        audiences: textToAudiences(audiencesText),
        reasons: toList(listText.reasons),
        steps: toList(listText.steps),
        space_types: toList(listText.space_types),
        needs: toList(listText.needs),
      });
      const { error } = await sb.from("store_settings").update({ business_page: config }).eq("workspace_id", wsId);
      if (error) throw error;
      return config;
    },
    onSuccess: (config) => {
      setForm(config);
      setAudiencesText(audiencesToText(config.audiences));
      setListText(listsToText(config));
      qc.invalidateQueries({ queryKey: ["store-business-page-admin", wsId] });
      qc.invalidateQueries({ queryKey: ["store-business-page"] });
      toast.success("Página «Para empresas» guardada");
    },
    onError: (error: unknown) =>
      toast.error("Erro ao guardar: " + ((error as { message?: string | undefined } | null)?.message || "tente novamente")),
  });

  const set = <K extends keyof BusinessPageConfig>(key: K, value: BusinessPageConfig[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  if (isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />;

  if (isError) {
    return (
      <IXCard>
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">Não foi possível carregar a página «Para empresas».</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      </IXCard>
    );
  }

  const pageUrl = storeUrl ? `${storeUrl.replace(/\/$/, "")}/empresas` : undefined;

  return (
    <IXCard
      title="Página «Para empresas»"
      description="Página pública com pedido de orçamento. Cada pedido entra como lead com a origem «pagina_empresas»."
      actions={
        <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending || !data?.exists}>
          {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span className="ml-1.5">Guardar</span>
        </Button>
      }
    >
      {!data?.exists && (
        <p className="mb-3 text-xs text-muted-foreground">Guarde primeiro as definições gerais da loja.</p>
      )}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
          <div className="min-w-0">
            <Label htmlFor="bp-enabled" className="text-sm font-medium">
              Ativar página
            </Label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Mostra a ligação «Para empresas» no rodapé da loja.
              {pageUrl && form.enabled && (
                <>
                  {" "}
                  <a href={pageUrl} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">
                    Ver página
                  </a>
                </>
              )}
            </p>
          </div>
          <Switch id="bp-enabled" checked={form.enabled} onCheckedChange={(v) => set("enabled", v)} />
        </div>

        <Field id="bp-title" label="Título">
          <Input id="bp-title" value={form.title} maxLength={140} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field id="bp-subtitle" label="Subtítulo">
          <Textarea id="bp-subtitle" rows={2} value={form.subtitle} maxLength={400} onChange={(e) => set("subtitle", e.target.value)} />
        </Field>
        <Field id="bp-audiences" label="Para quem é" hint="Uma linha por bloco, no formato «Título | texto».">
          <Textarea id="bp-audiences" rows={4} value={audiencesText} onChange={(e) => setAudiencesText(e.target.value)} />
        </Field>
        <Field id="bp-reasons" label="Porque escolher-nos" hint="Uma razão por linha.">
          <Textarea id="bp-reasons" rows={4} value={listText.reasons} onChange={(e) => setListText((t) => ({ ...t, reasons: e.target.value }))} />
        </Field>
        <Field id="bp-steps" label="Como funciona" hint="Um passo por linha.">
          <Textarea id="bp-steps" rows={4} value={listText.steps} onChange={(e) => setListText((t) => ({ ...t, steps: e.target.value }))} />
        </Field>
        <Field id="bp-space" label="Tipos de espaço" hint="Uma opção por linha (lista no formulário).">
          <Textarea id="bp-space" rows={4} value={listText.space_types} onChange={(e) => setListText((t) => ({ ...t, space_types: e.target.value }))} />
        </Field>
        <Field id="bp-needs" label="Necessidades" hint="Uma opção por linha (caixas de seleção no formulário).">
          <Textarea id="bp-needs" rows={4} value={listText.needs} onChange={(e) => setListText((t) => ({ ...t, needs: e.target.value }))} />
        </Field>
        <Field id="bp-cta" label="Texto do botão">
          <Input id="bp-cta" value={form.cta_label} maxLength={60} onChange={(e) => set("cta_label", e.target.value)} />
        </Field>
        <Field id="bp-success" label="Mensagem após envio">
          <Textarea id="bp-success" rows={2} value={form.success_message} maxLength={300} onChange={(e) => set("success_message", e.target.value)} />
        </Field>
      </div>
    </IXCard>
  );
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string | undefined; children: React.ReactNode }) {
  return (
    <div>
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-1.5">{children}</div>
    </div>
  );
}
