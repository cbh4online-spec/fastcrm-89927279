import { useEffect, useState } from "react";
import { Loader2, Moon, Save, Sun } from "lucide-react";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useProductPageConfig, useUpdateStoreTheme } from "@/hooks/store/useProductPageConfig";
import { DEFAULT_STORE_THEME, type StoreThemeConfig, type StoreThemeMode } from "@/lib/store/storeTheme";

const OPTIONS: Array<{ value: StoreThemeMode; label: string; hint: string; Icon: typeof Sun }> = [
  { value: "light", label: "Claro", hint: "O aspeto atual da loja.", Icon: Sun },
  { value: "dark", label: "Escuro", hint: "Fundo escuro no catálogo, ficha, carrinho e checkout.", Icon: Moon },
];

/**
 * Tema claro/escuro da loja online desta loja (workspace). Não muda o tema da área CRM
 * de ninguém nem as outras lojas.
 */
export function StoreThemeSettingsCard({ workspaceId: wsProp }: { workspaceId?: string | undefined } = {}) {
  const { currentWorkspace } = useWorkspace();
  const wsId = wsProp || currentWorkspace?.id;
  const { data, isLoading, isPlaceholderData } = useProductPageConfig(wsId);
  const save = useUpdateStoreTheme(wsId);
  const [form, setForm] = useState<StoreThemeConfig>(DEFAULT_STORE_THEME);

  useEffect(() => {
    if (data && !isPlaceholderData) setForm(data.store_theme);
  }, [data, isPlaceholderData]);

  const loading = isLoading || isPlaceholderData;

  return (
    <IXCard
      title="Tema da loja online"
      description="Claro ou escuro para os visitantes desta loja. Independente do tema que usa no CRM."
    >
      {loading ? (
        <Skeleton className="h-28 w-full rounded-xl" />
      ) : (
        <div className="space-y-4">
          <RadioGroup
            value={form.default_mode}
            onValueChange={(v) => setForm((f) => ({ ...f, default_mode: v === "dark" ? "dark" : "light" }))}
            className="grid gap-3 sm:grid-cols-2"
            aria-label="Tema predefinido da loja"
          >
            {OPTIONS.map(({ value, label, hint, Icon }) => (
              <Label
                key={value}
                htmlFor={`store-theme-${value}`}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 has-[[data-state=checked]]:border-primary"
              >
                <RadioGroupItem id={`store-theme-${value}`} value={value} className="mt-0.5" />
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label}
                  </span>
                  <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{hint}</span>
                </span>
              </Label>
            ))}
          </RadioGroup>

          <div className="flex items-start justify-between gap-4 border-t border-border pt-3">
            <div className="min-w-0">
              <Label htmlFor="store-theme-visitor" className="text-sm font-medium">
                Deixar o visitante escolher
              </Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Mostra um botão claro/escuro no cabeçalho da loja. A escolha fica só no browser do visitante e só nesta loja.
              </p>
            </div>
            <Switch
              id="store-theme-visitor"
              checked={form.visitor_toggle}
              onCheckedChange={(v) => setForm((f) => ({ ...f, visitor_toggle: v }))}
            />
          </div>

          <div className="flex justify-end">
            <Button onClick={() => save.mutate(form)} disabled={save.isPending || !wsId} className="gap-2">
              {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Guardar tema
            </Button>
          </div>
        </div>
      )}
    </IXCard>
  );
}
