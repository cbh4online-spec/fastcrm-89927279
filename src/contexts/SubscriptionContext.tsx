import React, { createContext, useContext, useCallback, ReactNode } from "react";
import { useWorkspace } from "./WorkspaceContext";
import { useWorkspaceInstance } from "./WorkspaceInstanceContext";
import { useAuth } from "./AuthContext";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";

// Plan definitions
export type SubscriptionPlan = "starter" | "growth" | "scale";

export interface PlanLimits {
  max_users: number;
  max_workspaces: number;
  dashboard_customization: boolean;
  sidebar_customization: boolean;
  user_layout_overrides: boolean;
  ai_suggestions: boolean;
  ai_insights: boolean;
  automation_custom_fields: boolean;
  max_automations: number;
  multi_conditions: boolean;
  multi_actions: boolean;
  monthly_ai_calls: number;
  templates: boolean;
  white_label: boolean;
  multi_pipeline: boolean;
  marketplace_access: boolean;
  api_access: boolean;
  advanced_roles: boolean;
  priority_support: boolean;
}

export interface SubscriptionState {
  plan: SubscriptionPlan;
  limits: PlanLimits;
  subscribed: boolean;
  subscriptionEnd: string | null;
  cancelAtPeriodEnd: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface SubscriptionContextType extends SubscriptionState {
  checkSubscription: () => Promise<void>;
  createCheckout: (plan: SubscriptionPlan) => Promise<void>;
  openCustomerPortal: () => Promise<void>;
  canUseFeature: (feature: keyof PlanLimits) => boolean;
  getUpgradeMessage: (feature: keyof PlanLimits) => string;
}

// Default starter plan limits
const STARTER_LIMITS: PlanLimits = {
  max_users: 3,
  max_workspaces: 1,
  dashboard_customization: false,
  sidebar_customization: false,
  user_layout_overrides: false,
  ai_suggestions: false,
  ai_insights: false,
  automation_custom_fields: false,
  max_automations: 5,
  multi_conditions: false,
  multi_actions: false,
  monthly_ai_calls: 0,
  templates: false,
  white_label: false,
  multi_pipeline: false,
  marketplace_access: false,
  api_access: false,
  advanced_roles: false,
  priority_support: false,
};

// Plan display info
export const PLAN_INFO: Record<SubscriptionPlan, {
  name: string;
  price: number;
  description: string;
  features: string[];
}> = {
  starter: {
    name: "Starter",
    price: 0,
    description: "For getting started",
    features: [
      "1-3 users",
      "CRM core (Objects + Inbox)",
      "Basic health score",
      "1 pipeline",
      "Up to 5 automations",
      "1 condition per rule",
      "1 action per rule",
    ],
  },
  growth: {
    name: "Growth",
    price: 49,
    description: "For growing teams",
    features: [
      "Up to 10 users",
      "Multi-pipeline",
      "Up to 50 automations",
      "Multiple conditions (AND)",
      "Stage benchmarks",
      "Advanced automation templates",
      "Marketplace active",
      "AI suggestions & insights",
      "500 AI calls/month",
    ],
  },
  scale: {
    name: "Scale",
    price: 149,
    description: "For scaling companies",
    features: [
      "Unlimited users",
      "Unlimited automations",
      "Multiple actions per rule",
      "Advanced Intelligence",
      "API access",
      "Advanced roles",
      "Priority support",
      "White-label branding",
      "5,000 AI calls/month",
    ],
  },
};

// Feature to plan mapping for upgrade messages
const FEATURE_REQUIRED_PLAN: Record<keyof PlanLimits, SubscriptionPlan> = {
  max_users: "growth",
  max_workspaces: "scale",
  dashboard_customization: "growth",
  sidebar_customization: "growth",
  user_layout_overrides: "growth",
  ai_suggestions: "growth",
  ai_insights: "growth",
  automation_custom_fields: "growth",
  max_automations: "growth",
  multi_conditions: "growth",
  multi_actions: "scale",
  monthly_ai_calls: "growth",
  templates: "scale",
  white_label: "scale",
  multi_pipeline: "growth",
  marketplace_access: "growth",
  api_access: "scale",
  advanced_roles: "scale",
  priority_support: "scale",
};

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, isLoading: instanceLoading } = useWorkspaceInstance();
  const { user, session } = useAuth();
  
  const enabled = !!currentWorkspace?.id && !!session?.access_token && !instanceLoading;
  const subscriptionQuery = useQuery({
    queryKey: ["workspace-subscription", user?.id, currentWorkspace?.id],
    enabled,
    staleTime: 55_000,
    refetchInterval: enabled ? 60_000 : false,
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: async ({ signal }) => {
      const timeout = new AbortController();
      const abort = () => timeout.abort();
      signal.addEventListener("abort", abort, { once: true });
      if (signal.aborted) abort();
      const timer = setTimeout(abort, 20_000);
      try {
        const { data, error } = await workspaceClient.functions.invoke("check-subscription", {
          body: { workspaceId: currentWorkspace!.id },
          signal: timeout.signal,
        });
        if (error) throw error;
        // A temporary service failure is not evidence of a downgrade.
        if (!data || data.internal_error || data.error) {
          throw new Error("Não foi possível verificar a subscrição. Tente novamente.");
        }
        return data;
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
      }
    },
  });
  const data = enabled ? subscriptionQuery.data : undefined;
  const state: SubscriptionState = {
    plan: data?.plan || "starter",
    limits: data?.limits || STARTER_LIMITS,
    subscribed: data?.subscribed || false,
    subscriptionEnd: data?.subscription_end || null,
    cancelAtPeriodEnd: data?.cancel_at_period_end || false,
    isLoading: instanceLoading || (enabled && subscriptionQuery.isLoading),
    error: subscriptionQuery.error ? "Não foi possível verificar a subscrição. Tente novamente." : null,
  };
  const checkSubscription = useCallback(async () => {
    if (enabled) await subscriptionQuery.refetch({ cancelRefetch: false });
  }, [enabled, subscriptionQuery.refetch]);

  const createCheckout = useCallback(async (plan: SubscriptionPlan) => {
    if (!currentWorkspace?.id || plan === "starter") return;

    try {
      const { data, error } = await workspaceClient.functions.invoke("create-checkout", {
        body: { plan, workspaceId: currentWorkspace.id },
      });

      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (error) {
      console.error("Error creating checkout:", error);
      toast.error("Error creating payment session");
    }
  }, [currentWorkspace?.id, workspaceClient]);

  const openCustomerPortal = useCallback(async () => {
    try {
      const { data, error } = await workspaceClient.functions.invoke("customer-portal");

      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (error) {
      console.error("Error opening customer portal:", error);
      toast.error("Error opening management portal");
    }
  }, [workspaceClient]);

  const canUseFeature = useCallback((feature: keyof PlanLimits): boolean => {
    const value = state.limits[feature];
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
    return false;
  }, [state.limits]);

  const getUpgradeMessage = useCallback((feature: keyof PlanLimits): string => {
    const requiredPlan = FEATURE_REQUIRED_PLAN[feature];
    const planInfo = PLAN_INFO[requiredPlan];
    return `This feature requires the ${planInfo.name} plan or higher.`;
  }, []);

  return (
    <SubscriptionContext.Provider
      value={{
        ...state,
        checkSubscription,
        createCheckout,
        openCustomerPortal,
        canUseFeature,
        getUpgradeMessage,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (context === undefined) {
    throw new Error("useSubscription must be used within a SubscriptionProvider");
  }
  return context;
}
