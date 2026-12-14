import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStoreTheme } from "./StoreThemeScope";

/**
 * Botão do visitante para alternar claro/escuro. Só aparece se a loja o permitir;
 * a escolha fica no browser do visitante, só para esta loja.
 */
export function StoreThemeToggle() {
  const theme = useStoreTheme();
  if (!theme?.canToggle) return null;
  const isDark = theme.mode === "dark";
  const label = isDark ? "Mudar para tema claro" : "Mudar para tema escuro";
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="h-9 w-9"
      onClick={theme.toggle}
      aria-label={label}
      title={label}
      data-testid="store-theme-toggle"
    >
      {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
    </Button>
  );
}
