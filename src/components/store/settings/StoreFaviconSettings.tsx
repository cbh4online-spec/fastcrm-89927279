import { useEffect, useRef, useState } from "react";
import { Globe, Loader2, Save, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  useProductPageConfig,
  useUpdateStoreFavicon,
} from "@/hooks/store/useProductPageConfig";
import { imageToFaviconPng } from "@/lib/store/storeFavicon";

const ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/svg+xml",
  "image/webp",
];
const MAX_BYTES = 2 * 1024 * 1024;

/** Ícone do separador do browser (favicon) desta loja. */
export function StoreFaviconSettings({ storeName }: { storeName: string }) {
  const { currentWorkspace } = useWorkspace();
  const wsId = currentWorkspace?.id;
  const { data, isPlaceholderData, isError, refetch } =
    useProductPageConfig(wsId);
  const save = useUpdateStoreFavicon(wsId);
  const inputRef = useRef<HTMLInputElement>(null);
  /** undefined = sem alterações por guardar; null = remover. */
  const [draft, setDraft] = useState<Blob | null | undefined>(undefined);
  const [draftUrl, setDraftUrl] = useState("");

  useEffect(() => setDraft(undefined), [wsId]);

  useEffect(() => {
    if (!draft) {
      setDraftUrl("");
      return;
    }
    const url = URL.createObjectURL(draft);
    setDraftUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [draft]);

  const saved = data?.favicon_url ?? "";
  const shown = draft === undefined ? saved : draftUrl;

  const pick = async (file: File) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error("Escolha uma imagem PNG, JPG, SVG ou WebP");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Ficheiro demasiado grande. Máximo: 2MB");
      return;
    }
    try {
      setDraft(await imageToFaviconPng(file));
    } catch {
      toast.error("Não foi possível ler esta imagem. Experimente um PNG.");
    }
  };

  return (
    <IXCard
      title="Ícone do separador (favicon)"
      description="O ícone pequeno que aparece no separador do browser, nos favoritos e nos resultados do Google."
    >
      {isError ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar o ícone.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : !data || isPlaceholderData ? (
        <Skeleton className="h-28 w-full rounded-xl" />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-border bg-muted/50">
              {shown ? (
                <img
                  src={shown}
                  alt="Ícone da loja"
                  className="h-12 w-12 object-contain"
                />
              ) : (
                <Globe
                  className="h-6 w-6 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </div>
            <div
              aria-hidden="true"
              className="flex w-56 max-w-full items-center gap-2 rounded-t-lg border border-b-0 border-border bg-muted px-3 py-2"
            >
              {shown ? (
                <img
                  src={shown}
                  alt=""
                  className="h-4 w-4 shrink-0 object-contain"
                />
              ) : (
                <Globe className="h-4 w-4 shrink-0 text-muted-foreground" />
              )}
              <span className="truncate text-xs">
                {storeName || "A sua loja"}
              </span>
              <X className="ml-auto h-3 w-3 shrink-0 text-muted-foreground" />
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Use uma imagem quadrada e simples, de preferência só o símbolo. PNG,
            JPG, SVG ou WebP. Máx: 2MB. Sem ícone, aparece o do FastCRM.
          </p>

          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(",")}
            aria-label="Escolher ícone da loja"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void pick(file);
              e.target.value = "";
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={save.isPending}
              className="gap-1.5"
            >
              <Upload className="h-3.5 w-3.5" /> Escolher ficheiro
            </Button>
            {shown && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDraft(saved ? null : undefined)}
                disabled={save.isPending}
                className="gap-1.5 text-destructive hover:text-destructive"
              >
                <X className="h-3.5 w-3.5" /> Remover
              </Button>
            )}
            <Button
              onClick={() => {
                if (draft !== undefined)
                  save.mutate(draft, { onSuccess: () => setDraft(undefined) });
              }}
              disabled={draft === undefined || save.isPending || !wsId}
              className="ml-auto gap-2"
            >
              {save.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Guardar ícone
            </Button>
          </div>
        </div>
      )}
    </IXCard>
  );
}
