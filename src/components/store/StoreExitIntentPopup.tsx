import { useCallback, useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Copy, Gift } from "lucide-react";
import { safeStorageGet, safeStorageSet } from "@/lib/browser/safeBrowser";
import { exitPopupHasContent, type ExitPopupConfig } from "@/lib/store/productPageConfig";

interface StoreExitIntentPopupProps {
  /** Identifica a loja na chave de frequência, para lojas diferentes não partilharem o estado. */
  storeKey: string;
  config: ExitPopupConfig;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function exitPopupStorageKey(storeKey: string): string {
  return `store_exit_popup_${storeKey}`;
}

/** Já foi mostrado dentro do período configurado? (0 dias = só nesta sessão do browser) */
export function exitPopupRecentlyShown(storeKey: string, frequencyDays: number, now = Date.now()): boolean {
  const key = exitPopupStorageKey(storeKey);
  if (frequencyDays <= 0) return safeStorageGet("session", key) !== null;
  const raw = safeStorageGet("local", key);
  const at = raw ? Number(raw) : NaN;
  return Number.isFinite(at) && now - at < frequencyDays * DAY_MS;
}

function rememberShown(storeKey: string, frequencyDays: number) {
  const key = exitPopupStorageKey(storeKey);
  if (frequencyDays <= 0) safeStorageSet("session", key, "1");
  else safeStorageSet("local", key, String(Date.now()));
}

/**
 * Pop-up promocional da loja. Tudo vem da configuração da loja (store_settings.product_page_config.exit_popup):
 * gatilho, páginas, texto, código e frequência. Não pede email nem mostra contagens decrescentes.
 */
export function StoreExitIntentPopup({ storeKey, config }: StoreExitIntentPopupProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const active = exitPopupHasContent(config);

  const trigger = useCallback(() => {
    if (exitPopupRecentlyShown(storeKey, config.frequency_days)) return;
    rememberShown(storeKey, config.frequency_days);
    setOpen(true);
  }, [storeKey, config.frequency_days]);

  // Após N segundos
  useEffect(() => {
    if (!active || config.trigger !== "delay") return;
    const t = window.setTimeout(trigger, config.delay_seconds * 1000);
    return () => window.clearTimeout(t);
  }, [active, config.trigger, config.delay_seconds, trigger]);

  // Ao tentar sair: rato sai pelo topo (computador) ou subida rápida repetida (telemóvel)
  useEffect(() => {
    if (!active || config.trigger !== "exit_intent") return;
    const onLeave = (e: MouseEvent) => {
      if (e.clientY <= 5) trigger();
    };
    let lastY = window.scrollY;
    let rapid = 0;
    const onScroll = () => {
      const delta = lastY - window.scrollY;
      rapid = delta > 100 ? rapid + 1 : 0;
      if (rapid >= 2) trigger();
      lastY = window.scrollY;
    };
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, [active, config.trigger, trigger]);

  if (!active) return null;

  const copy = async () => {
    try {
      await navigator.clipboard?.writeText(config.discount_code);
      setCopied(true);
    } catch {
      /* sem acesso à área de transferência: o código continua visível */
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-sm text-center" data-testid="store-promo-popup">
        <DialogHeader>
          <DialogTitle className="flex flex-col items-center gap-2">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Gift className="h-6 w-6 text-primary" aria-hidden="true" />
            </span>
            <span className="text-xl font-bold">{config.headline}</span>
          </DialogTitle>
          {config.message && (
            <DialogDescription className="text-sm text-muted-foreground">{config.message}</DialogDescription>
          )}
        </DialogHeader>

        {config.discount_code && (
          <div className="mt-2 space-y-2">
            <p className="text-xs text-muted-foreground">Use este código no checkout:</p>
            <div className="flex items-center justify-center gap-2 rounded-lg bg-muted/50 p-3">
              <span className="font-mono text-lg font-bold tracking-widest text-primary">{config.discount_code}</span>
              <Button variant="ghost" size="icon" onClick={copy} aria-label="Copiar código">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        )}

        <Button onClick={() => setOpen(false)} className="mt-2 w-full">
          Continuar a comprar
        </Button>
      </DialogContent>
    </Dialog>
  );
}
