import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  useProductPageConfig,
  useUpdateStoreHomeTitle,
} from "@/hooks/store/useProductPageConfig";
import {
  STORE_HOME_TITLE_MAX,
  storeHomePageTitle,
} from "@/lib/store/storeSeoTitle";

/** Título da página inicial desta loja no Google e no separador do browser. */
export function StoreHomeTitleSettings({
  storeName,
  description,
}: {
  storeName: string;
  description: string;
}) {
  const { currentWorkspace } = useWorkspace();
  const wsId = currentWorkspace?.id;
  const { data, isPlaceholderData, isError, refetch } =
    useProductPageConfig(wsId);
  const save = useUpdateStoreHomeTitle(wsId);
  /** undefined = sem alterações por guardar. */
  const [draft, setDraft] = useState<string | undefined>(undefined);

  useEffect(() => setDraft(undefined), [wsId]);

  const saved = data?.seo_home_title ?? "";
  const value = draft ?? saved;

  return (
    <IXCard
      title="Título no Google"
      description="O título da página inicial nos resultados do Google e no separador do browser."
    >
      {isError ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar o título.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : !data || isPlaceholderData ? (
        <Skeleton className="h-28 w-full rounded-xl" />
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft !== undefined)
              save.mutate(draft, { onSuccess: () => setDraft(undefined) });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="store-home-title">Título da página inicial</Label>
            <Input
              id="store-home-title"
              value={value}
              maxLength={STORE_HOME_TITLE_MAX}
              placeholder={storeName || "Nome da loja"}
              onChange={(e) => setDraft(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Diga primeiro o que vende. O nome da loja é acrescentado no fim.
              Vazio mostra só o nome da loja. {value.length}/
              {STORE_HOME_TITLE_MAX}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-muted/50 p-3">
            <p className="truncate text-sm font-medium text-primary">
              {storeHomePageTitle(value, storeName || "A sua loja")}
            </p>
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {description.trim() ||
                "Preencha a descrição da loja para aparecer aqui."}
            </p>
          </div>
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={
                draft === undefined ||
                draft.trim() === saved ||
                save.isPending ||
                !wsId
              }
              className="gap-2"
            >
              {save.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Guardar título
            </Button>
          </div>
        </form>
      )}
    </IXCard>
  );
}
