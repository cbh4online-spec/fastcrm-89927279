import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  useSaveStoreMetaTracking,
  useStoreMetaTracking,
} from "@/hooks/store/useStoreMetaTracking";

const PIXEL_ID = /^\d{10,20}$/;

/** Pixel da Meta e API de conversões desta loja. */
export function StoreMetaPixelSettings() {
  const { currentWorkspace } = useWorkspace();
  const wsId = currentWorkspace?.id;
  const { data, isError, refetch } = useStoreMetaTracking(wsId);
  const save = useSaveStoreMetaTracking(wsId);
  const [pixelId, setPixelId] = useState("");
  const [token, setToken] = useState("");

  const savedPixel = data?.pixel_id ?? "";
  useEffect(() => {
    setPixelId(savedPixel);
    setToken("");
  }, [wsId, savedPixel]);

  const id = pixelId.trim();
  const invalid = id !== "" && !PIXEL_ID.test(id);
  const changed = id !== savedPixel || token.trim() !== "";
  const submit = (capiToken: string | null) =>
    save.mutate(
      { pixelId: capiToken === "" ? savedPixel : id, capiToken },
      { onSuccess: () => setToken("") },
    );

  return (
    <IXCard
      title="Pixel da Meta"
      description="Mede as visitas, os carrinhos e as compras da loja para os anúncios no Facebook e no Instagram."
    >
      {isError ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar a medição da loja.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : !data ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (changed && !invalid) submit(token.trim() || null);
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="store-meta-pixel">ID do pixel</Label>
            <Input
              id="store-meta-pixel"
              inputMode="numeric"
              autoComplete="off"
              value={pixelId}
              onChange={(e) => setPixelId(e.target.value)}
              aria-invalid={invalid}
              aria-describedby="store-meta-pixel-help"
            />
            <p
              id="store-meta-pixel-help"
              className={`text-xs ${invalid ? "text-destructive" : "text-muted-foreground"}`}
            >
              {invalid
                ? "O ID só tem números, entre 10 e 20 dígitos."
                : "Está no Gestor de Eventos da Meta. Só mede quem aceita os cookies de marketing. Sem ID, a loja não envia nada à Meta."}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="store-meta-token">
              Token da API de conversões (opcional)
            </Label>
            <Input
              id="store-meta-token"
              type="password"
              autoComplete="new-password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder={
                data.has_capi_token
                  ? "Token guardado. Escreva outro para o substituir."
                  : ""
              }
              aria-describedby="store-meta-token-help"
            />
            <p
              id="store-meta-token-help"
              className="text-xs text-muted-foreground"
            >
              Envia as compras pagas a partir do servidor, mesmo quando o
              cliente fecha a página antes de o pagamento ser confirmado. Depois
              de guardado, o token não volta a ser mostrado.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {data.has_capi_token && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => submit("")}
                disabled={save.isPending}
                className="text-destructive hover:text-destructive"
              >
                Remover token
              </Button>
            )}
            <Button
              type="submit"
              disabled={!changed || invalid || save.isPending}
              className="gap-2"
            >
              {save.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Guardar medição
            </Button>
          </div>
        </form>
      )}
    </IXCard>
  );
}
