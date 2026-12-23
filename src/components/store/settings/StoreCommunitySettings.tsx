import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Save } from "lucide-react";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  useCommunityClicks,
  useProductPageConfig,
  useUpdateCommunity,
} from "@/hooks/store/useProductPageConfig";
import {
  COMMUNITY_LIMITS,
  COMMUNITY_LOCATION_LABELS,
  COMMUNITY_LOCATIONS,
  DEFAULT_COMMUNITY,
  parseTelegramUrl,
  type CommunityConfig,
} from "@/lib/store/community";

const TEXT_FIELDS = [
  { key: "name", label: "Nome da comunidade" },
  { key: "headline", label: "Título" },
  { key: "cta", label: "Texto do botão" },
] as const;

const COLOR_FIELDS = [
  { key: "background_color", label: "Cor de fundo" },
  { key: "accent_color", label: "Cor do botão" },
] as const;

/** Comunidade no Telegram: ligação, textos, cores e pontos da loja onde aparece. */
export function StoreCommunitySettings() {
  const { currentWorkspace } = useWorkspace();
  const wsId = currentWorkspace?.id;
  const { data, isPlaceholderData, isError, refetch } =
    useProductPageConfig(wsId);
  const { data: clicks } = useCommunityClicks(wsId);
  const save = useUpdateCommunity(wsId);
  const [form, setForm] = useState<CommunityConfig>(DEFAULT_COMMUNITY);

  useEffect(() => {
    if (data && !isPlaceholderData) setForm(data.community);
  }, [data, isPlaceholderData]);

  const url = parseTelegramUrl(form.url);
  const urlError = url
    ? null
    : form.url.trim()
      ? "Ligação inválida. Use a ligação de convite do Telegram (https://t.me/…)."
      : form.enabled
        ? "Indique a ligação para a comunidade aparecer na loja."
        : null;
  const set = (patch: Partial<CommunityConfig>) =>
    setForm((f) => ({ ...f, ...patch }));

  return (
    <IXCard
      title="Comunidade no Telegram"
      description="Convide os clientes para a comunidade da loja. Todos os botões abrem diretamente a ligação de adesão."
    >
      {isError ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar a comunidade.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : !data || isPlaceholderData ? (
        <Skeleton className="h-48 w-full rounded-xl" />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="community-enabled">Mostrar na loja</Label>
            <Switch
              id="community-enabled"
              checked={form.enabled}
              onCheckedChange={(enabled) => set({ enabled })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="community-url">Ligação de adesão</Label>
            <Input
              id="community-url"
              type="url"
              placeholder="https://t.me/…"
              value={form.url}
              aria-invalid={!!urlError}
              aria-describedby={urlError ? "community-url-error" : undefined}
              onChange={(e) => set({ url: e.target.value })}
            />
            {urlError && (
              <p id="community-url-error" className="text-xs text-destructive">
                {urlError}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {TEXT_FIELDS.map(({ key, label }) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={`community-${key}`}>{label}</Label>
                <Input
                  id={`community-${key}`}
                  maxLength={COMMUNITY_LIMITS[key]}
                  value={form[key]}
                  onChange={(e) => set({ [key]: e.target.value })}
                />
              </div>
            ))}
            <div className="flex gap-6">
              {COLOR_FIELDS.map(({ key, label }) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={`community-${key}`}>{label}</Label>
                  <Input
                    id={`community-${key}`}
                    type="color"
                    className="w-16 cursor-pointer p-1"
                    value={form[key]}
                    onChange={(e) => set({ [key]: e.target.value })}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="community-message">Mensagem</Label>
            <Textarea
              id="community-message"
              rows={2}
              maxLength={COMMUNITY_LIMITS.message}
              value={form.message}
              onChange={(e) => set({ message: e.target.value })}
            />
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Onde aparece</legend>
            {COMMUNITY_LOCATIONS.map((location) => (
              <div
                key={location}
                className="flex items-center justify-between gap-3"
              >
                <Label
                  htmlFor={`community-at-${location}`}
                  className="font-normal"
                >
                  {COMMUNITY_LOCATION_LABELS[location]}
                </Label>
                <div className="flex shrink-0 items-center gap-3">
                  {clicks && (
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {clicks[location]}{" "}
                      {clicks[location] === 1 ? "clique" : "cliques"}
                    </span>
                  )}
                  <Switch
                    id={`community-at-${location}`}
                    checked={form.locations[location]}
                    onCheckedChange={(on) =>
                      set({ locations: { ...form.locations, [location]: on } })
                    }
                  />
                </div>
              </div>
            ))}
            <p className="text-xs text-muted-foreground">
              Cliques dos últimos 30 dias, só de visitantes que aceitaram as
              estatísticas no aviso de cookies.
            </p>
          </fieldset>

          <div className="flex flex-wrap justify-end gap-2">
            {url && (
              <Button variant="outline" asChild>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gap-2"
                >
                  <ExternalLink className="h-4 w-4" /> Testar ligação
                </a>
              </Button>
            )}
            <Button
              onClick={() => save.mutate({ ...form, url })}
              disabled={save.isPending || !wsId || !!urlError}
              className="gap-2"
            >
              {save.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Guardar comunidade
            </Button>
          </div>
        </div>
      )}
    </IXCard>
  );
}
