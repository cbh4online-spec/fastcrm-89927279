import { useState, useEffect } from "react";
import { Link, useLocation } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Cookie } from "lucide-react";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { usePublicStorePolicies } from "@/hooks/useStorePolicies";
import {
  EMPTY_STORE_POLICIES,
  storeLegalLinks,
} from "@/lib/store/storePolicies";
import {
  onOpenStoreCookiePreferences,
  readStoreConsent,
  storeConsentKey,
  writeStoreConsent,
  type StoreConsent,
} from "@/lib/store/storeConsent";

function storeConsent(state: StoreConsent) {
  writeStoreConsent(state);
  if (state.analytics) {
    (window as unknown as { __fcLoadGA?: (() => void) | undefined }).__fcLoadGA?.();
  }
  // Se o Google Analytics já estava carregado, passa a respeitar a nova escolha sem recarregar a página.
  (
    window as unknown as { gtag?: ((...args: unknown[]) => void) | undefined }
  ).gtag?.("consent", "update", {
    analytics_storage: state.analytics ? "granted" : "denied",
  });
}

/** `storeSlug`: loja que mostra o aviso; sem ela (página da plataforma) as ligações são as da plataforma. */
export function StoreCookieConsent({
  storeSlug,
}: {
  storeSlug?: string | undefined;
}) {
  const { workspaceId } = useResolveStoreWorkspace(storeSlug);
  const { data: policyData } = usePublicStorePolicies(
    storeSlug ? workspaceId : null,
  );
  const legalLinks = storeLegalLinks(
    storeSlug,
    policyData?.policies ?? EMPTY_STORE_POLICIES,
  );
  const consentKey = storeConsentKey(useLocation().pathname);
  const [visible, setVisible] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    setVisible(!readStoreConsent());
    // «Gerir cookies»: reabre o aviso com a escolha atual para a poder mudar ou retirar.
    return onOpenStoreCookiePreferences(() => {
      const current = readStoreConsent();
      setAnalytics(current?.analytics ?? false);
      setMarketing(current?.marketing ?? false);
      setShowCustom(true);
      setVisible(true);
    });
  }, [consentKey]);

  const handleAcceptAll = () => {
    storeConsent({ value: "accepted", analytics: true, marketing: true });
    setVisible(false);
  };

  const handleRejectAll = () => {
    storeConsent({ value: "rejected", analytics: false, marketing: false });
    setVisible(false);
  };

  const handleSaveCustom = () => {
    storeConsent({ value: "custom", analytics, marketing });
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-[60] p-4 pointer-events-none">
      <div className="container mx-auto max-w-2xl pointer-events-auto">
        <div className="bg-background border rounded-xl shadow-lg p-5 space-y-4">
          <div className="flex items-start gap-3">
            <Cookie className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div className="flex-1 space-y-2">
              <p className="text-sm font-semibold text-foreground">
                Utilizamos cookies
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Este site utiliza cookies essenciais para o seu funcionamento e
                cookies opcionais para análise e marketing. Pode aceitar todos,
                rejeitar os opcionais ou personalizar as suas preferências.
                Consulte a nossa{" "}
                <Link
                  to={legalLinks.cookies}
                  className="underline hover:text-foreground"
                >
                  Política de Cookies
                </Link>{" "}
                e{" "}
                <Link
                  to={legalLinks.privacy}
                  className="underline hover:text-foreground"
                >
                  Política de Privacidade
                </Link>
                .
              </p>
            </div>
          </div>

          {showCustom && (
            <div className="border rounded-lg p-3 space-y-3 bg-muted/30">
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked disabled className="accent-primary" />
                <span className="font-medium text-foreground">Necessários</span>
                <span className="text-muted-foreground">(sempre ativos)</span>
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="accent-primary"
                />
                <span className="font-medium text-foreground">Analytics</span>
                <span className="text-muted-foreground">— análise de utilização</span>
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={marketing}
                  onChange={(e) => setMarketing(e.target.checked)}
                  className="accent-primary"
                />
                <span className="font-medium text-foreground">Marketing</span>
                <span className="text-muted-foreground">— anúncios relevantes</span>
              </label>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={handleAcceptAll}>
              Aceitar Todos
            </Button>
            <Button size="sm" variant="outline" onClick={handleRejectAll}>
              Rejeitar Opcionais
            </Button>
            {!showCustom ? (
              <Button size="sm" variant="ghost" onClick={() => setShowCustom(true)}>
                Personalizar
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={handleSaveCustom}>
                Guardar Preferências
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
