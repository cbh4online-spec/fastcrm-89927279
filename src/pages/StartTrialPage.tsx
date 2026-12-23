/**
 * /dashboard/comecar-teste — último passo do botão «Experimentar 14 dias grátis» do site.
 *
 * Lê o plano guardado em onboardingIntent (vindo de /auth?plano=…), procura-o em
 * billing_plans e abre o checkout Stripe com o teste do plano (sem cartão: ver
 * create-checkout). Se algo falhar, a pessoa pode tentar de novo ou seguir para o painel.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "@/lib/router-compat";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { supabase } from "@/integrations/supabase/client";
import { clearOnboardingIntent, parseTrialPlanParam, readOnboardingIntent } from "@/lib/onboardingIntent";

export default function StartTrialPage() {
  const { user, loading: authLoading } = useAuth();
  const { currentWorkspace, loading: workspaceLoading } = useWorkspace();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Voltou do Stripe sem concluir: não reabrir o checkout sozinho
  const canceled = searchParams.get("cancelado") === "1";
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);
  const [manualStart, setManualStart] = useState(false);
  // O plano vem do URL (regresso do Stripe) ou da intenção guardada em /auth?plano=…
  const trialPlan =
    parseTrialPlanParam(searchParams.get("plano")) ?? readOnboardingIntent()?.trialPlan ?? "growth";

  const startTrial = useCallback(async () => {
    if (!currentWorkspace?.id) return;
    setError(null);
    try {
      const { data: plan, error: planError } = await supabase
        .from("billing_plans")
        .select("id")
        .eq("code", trialPlan)
        .eq("is_active", true)
        .maybeSingle();
      if (planError || !plan) throw new Error("O plano do teste não está disponível neste momento.");

      const origin = window.location.origin;
      const { data, error: fnError } = await supabase.functions.invoke("create-checkout", {
        body: {
          workspaceId: currentWorkspace.id,
          billing_plan_id: plan.id,
          interval: "month",
          successUrl: `${origin}/dashboard?teste=iniciado`,
          cancelUrl: `${origin}/dashboard/comecar-teste?plano=${trialPlan}&cancelado=1`,
        },
      });
      if (fnError) throw fnError;
      if (!data?.url) throw new Error(data?.error || "Não foi possível abrir o teste grátis.");
      clearOnboardingIntent();
      window.location.assign(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível abrir o teste grátis.");
    }
  }, [currentWorkspace?.id, trialPlan]);

  useEffect(() => {
    if (canceled || started.current || authLoading || workspaceLoading || !currentWorkspace?.id) return;
    started.current = true;
    void startTrial();
  }, [canceled, authLoading, workspaceLoading, currentWorkspace?.id, startTrial]);

  if (!authLoading && !user) return <Navigate to={`/auth?plano=${trialPlan}`} replace />;
  if (!authLoading && !workspaceLoading && user && !currentWorkspace) return <Navigate to="/onboarding" replace />;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full text-center space-y-4">
        {canceled && !manualStart && !error ? (
          <>
            <h1 className="text-xl font-semibold">O teste grátis ainda não começou</h1>
            <p className="text-sm text-muted-foreground">Pode começar agora os 14 dias, sem cartão, ou seguir para o painel.</p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <Button
                onClick={() => {
                  setManualStart(true);
                  void startTrial();
                }}
              >
                Começar o teste grátis
              </Button>
              <Button variant="outline" onClick={() => navigate("/dashboard", { replace: true })}>
                Ir para o painel
              </Button>
            </div>
          </>
        ) : error ? (
          <>
            <h1 className="text-xl font-semibold">Não conseguimos abrir o teste grátis</h1>
            <p className="text-sm text-muted-foreground">{error}</p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <Button onClick={() => void startTrial()}>Tentar novamente</Button>
              <Button
                variant="outline"
                onClick={() => {
                  clearOnboardingIntent();
                  navigate("/dashboard", { replace: true });
                }}
              >
                Ir para o painel
              </Button>
            </div>
          </>
        ) : (
          <>
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
            <p className="text-sm text-muted-foreground">A preparar o seu teste grátis de 14 dias, sem cartão…</p>
          </>
        )}
      </div>
    </div>
  );
}
