import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase as _supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const supabase = _supabase as any;

export const SAAS_PLAN_OPTIONS = [
  { value: "starter", label: "Starter (Free)" },
  { value: "basic", label: "Basic" },
  { value: "pro", label: "Pro" },
  { value: "agency", label: "Agency" },
] as const;

export const SAAS_STATUS_OPTIONS = [
  { value: "active", label: "Ativo" },
  { value: "trialing", label: "Trial (14 dias)" },
  { value: "past_due", label: "Past due" },
  { value: "canceled", label: "Cancelado" },
] as const;

export interface ChangePlanInput {
  workspaceId: string;
  plan: string;
  subStatus?: string | undefined;
  /** ISO string */
  trialEnd?: string | undefined;
  /** ISO string */
  periodEnd?: string | undefined;
}

export interface AssignCreditsInput {
  workspaceId: string;
  amount: number;
  description: string;
}

/**
 * Ações administrativas de SaaS partilhadas entre o backoffice clássico
 * (/super-admin) e o Backoffice V2 (/super-admin-v2).
 *
 * Segurança: as escritas dependem de RLS + is_super_admin no backend;
 * o frontend apenas expõe as ações dentro de ecrãs protegidos.
 */
export function useSaasAdminActions() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["super-admin-workspaces"] });
    queryClient.invalidateQueries({ queryKey: ["backoffice-v2", "billing"] });
    queryClient.invalidateQueries({ queryKey: ["backoffice-v2", "workspaces"] });
    queryClient.invalidateQueries({ queryKey: ["backoffice-v2"] });
  };

  const changePlan = useMutation({
    mutationFn: async ({ workspaceId, plan, subStatus, trialEnd, periodEnd }: ChangePlanInput) => {
      const { data: existingSub } = await supabase
        .from("workspace_subscriptions")
        .select("id")
        .eq("workspace_id", workspaceId)
        .maybeSingle();

      const updateData: Record<string, any> = {
        plan,
        updated_at: new Date().toISOString(),
      };
      if (subStatus) updateData["status"] = subStatus;
      if (subStatus === "trialing") {
        updateData["trial_started_at"] = new Date().toISOString();
        updateData["trial_ends_at"] =
          trialEnd || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
        updateData["current_period_end"] = updateData["trial_ends_at"];
      } else {
        if (trialEnd === "") {
          updateData["trial_ends_at"] = null;
          updateData["trial_started_at"] = null;
        }
        if (periodEnd) updateData["current_period_end"] = periodEnd;
      }

      if (existingSub) {
        const { error } = await supabase
          .from("workspace_subscriptions")
          .update(updateData)
          .eq("workspace_id", workspaceId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("workspace_subscriptions").insert([
          {
            workspace_id: workspaceId,
            plan,
            status: subStatus || "active",
            current_period_start: new Date().toISOString(),
            current_period_end:
              periodEnd || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            trial_started_at: subStatus === "trialing" ? new Date().toISOString() : null,
            trial_ends_at:
              subStatus === "trialing"
                ? trialEnd || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
                : null,
          },
        ]);
        if (error) throw error;
      }

      await supabase.rpc("log_admin_action", {
        p_action_type: "plan_changed",
        p_target_type: "workspace",
        p_target_id: workspaceId,
        p_workspace_id: workspaceId,
        p_details: {
          new_plan: plan,
          new_status: subStatus,
          trial_end: trialEnd,
          period_end: periodEnd,
        },
      });
    },
    onSuccess: () => {
      invalidate();
      toast.success("Plano alterado com sucesso");
    },
    onError: (error: any) => {
      toast.error("Erro ao alterar plano: " + (error?.message ?? "desconhecido"));
    },
  });

  const assignCredits = useMutation({
    mutationFn: async ({ workspaceId, amount, description }: AssignCreditsInput) => {
      if (!user) throw new Error("Não autenticado");
      // Só pela edge function: o super admin é validado no servidor a partir da sessão
      // (docs/security/credits-frontend-hardening.md).
      const { data, error } = await supabase.functions.invoke("admin-assign-credits", {
        body: {
          workspace_id: workspaceId,
          amount,
          description: description || "Créditos atribuídos manualmente pelo admin",
        },
      });
      if (error) {
        let message = error.message;
        try {
          const ctx = await (error as { context?: Response | undefined }).context?.json?.();
          if (ctx?.message) message = ctx.message;
          else if (ctx?.error === "forbidden") message = "Permissão negada: apenas super admins podem atribuir créditos";
          else if (ctx?.error === "invalid_amount") message = "Quantidade de créditos inválida";
        } catch {
          /* mantém a mensagem original */
        }
        throw new Error(message || "Erro ao atribuir créditos");
      }
      const result = data as { success: boolean; new_balance: number; message: string } | null;
      if (!result?.success) throw new Error(result?.message || "Erro ao atribuir créditos");
      return result;
    },
    onSuccess: (result) => {
      invalidate();
      toast.success(result?.message ?? "Créditos atualizados");
    },
    onError: (error: any) => {
      toast.error("Erro ao atribuir créditos: " + (error?.message ?? "desconhecido"));
    },
  });

  return { changePlan, assignCredits };
}

/**
 * Snapshot leve (plano/estado/saldo de créditos) de um workspace,
 * usado pelos diálogos administrativos do Backoffice V2.
 */
export function useWorkspaceSaasSnapshot(workspaceId: string | null | undefined) {
  return useQuery({
    queryKey: ["backoffice-v2", "workspace-saas-snapshot", workspaceId],
    enabled: !!workspaceId,
    staleTime: 30_000,
    queryFn: async () => {
      const [subRes, walletRes] = await Promise.all([
        supabase
          .from("workspace_subscriptions")
          .select("plan, status, current_period_end, trial_ends_at")
          .eq("workspace_id", workspaceId)
          .maybeSingle(),
        supabase
          .from("credit_wallets")
          .select("balance")
          .eq("workspace_id", workspaceId)
          .maybeSingle(),
      ]);

      return {
        plan: (subRes.data?.plan as string | undefined) ?? "free",
        status: (subRes.data?.status as string | undefined) ?? "active",
        creditBalance: Number(walletRes.data?.balance ?? 0),
      };
    },
  });
}
