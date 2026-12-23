import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { useNavigate } from "@/lib/router-compat";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export interface AskResultItem {
  id: string;
  title: string;
  subtitle?: string | undefined;
  value?: number | undefined;
  health_label?: string | undefined;
  stage?: string | undefined;
  link: string;
}

export interface AskResultAction {
  id: string;
  label: string;
  icon: string;
  type: "bulk_task" | "navigate" | "automation" | "bulk_move_stage" | "bulk_assign_owner" | "create_saved_view" | "send_followup" | "open_filtered_view";
  payload?: Record<string, any> | undefined;
}

export interface AskResultMetric {
  label: string;
  value: string;
  trend?: "up" | "down" | "neutral" | undefined;
}

export interface AskResultSuggestion {
  text: string;
  action: AskResultAction;
}

export interface AskStructuredQuery {
  filters: { field: string; op: string; value: any }[];
  sort: { field: string; dir: "asc" | "desc" }[];
  limit: number;
}

export interface AutomationPreview {
  name: string;
  object_type: "deal" | "contact" | "invoice";
  trigger: string;
  trigger_config?: Record<string, any> | undefined;
  trigger_label: string;
  conditions: Array<{ field_name: string; operator: string; value: string | null }>;
  conditions_labels: string[];
  actions: Array<{ action_type: string; config: Record<string, any> }>;
  actions_labels: string[];
}

export interface AskResult {
  version: string;
  routed_via: "deterministic" | "llm";
  confidence: number;
  intent: string;
  object_type: "deals" | "contacts" | "companies";
  query: AskStructuredQuery;
  answer: {
    headline: string;
    subtext?: string | undefined;
  };
  actions_available: string[];
  items: AskResultItem[];
  actions: AskResultAction[];
  metric?: AskResultMetric | undefined;
  suggestion?: AskResultSuggestion | undefined;
  did_you_mean?: string[] | undefined;
  automation_preview?: AutomationPreview | undefined;
  // Backward compat
  header?: string | undefined;
}

const BULK_CONFIRM_THRESHOLD = 10;

export function useAskFastCRM() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AskResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<AskResultAction | null>(null);
  const [isConfirmingAutomation, setIsConfirmingAutomation] = useState(false);
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const { user } = useAuth();
  const { limits, plan } = useSubscription();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const fetchCrmSummary = useCallback(async () => {
    if (!currentWorkspace?.id) return undefined;
    try {
      const [contactsRes, companiesRes, leadsRes] = await Promise.all([
        supabase
          .from("contacts")
          .select("id, first_name, last_name, email, updated_at")
          .eq("workspace_id", currentWorkspace.id)
          .order("updated_at", { ascending: false })
          .limit(5),
        supabase
          .from("companies")
          .select("id, name")
          .eq("workspace_id", currentWorkspace.id)
          .limit(5),
        supabase
          .from("leads")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", currentWorkspace.id),
      ]);
      return {
        top_contacts: (contactsRes.data || []).map(c => ({ name: [c.first_name, c.last_name].filter(Boolean).join(" "), email: c.email })),
        top_companies: (companiesRes.data || []).map(c => c.name),
        active_leads_count: leadsRes.count ?? 0,
      };
    } catch {
      return undefined;
    }
  }, [currentWorkspace?.id]);

  const ask = useCallback(
    async (question: string, conversationHistory?: { role: string; content: string }[], conversationContext?: Record<string, any>) => {
      if (!currentWorkspace?.id || !question.trim()) return;
      setIsLoading(true);
      setError(null);
      setResult(null);
      setPendingAction(null);

      try {
        // Consume credit for AI copilot
        const userId = user?.id;
        if (userId && currentWorkspace?.id) {
          // eslint-disable-next-line no-restricted-syntax -- baseline: docs/security/credits-frontend-hardening.md (migrar para edge `ask-fastcrm`)
          const { data: creditResult } = await (supabase as any).rpc("consume_funnel_credits", {
            p_workspace_id: currentWorkspace.id,
            p_user_id: userId,
            p_action_key: "ai_copilot_chat",
            p_idempotency_key: null,
            p_reference_type: null,
            p_reference_id: null,
            p_metadata: {},
          });
          const cr = (creditResult as any)?.[0];
          if (cr && !cr.success) {
            throw new Error(cr.message || "Créditos insuficientes");
          }
        }

        // Fetch lightweight CRM context
        const crmSummary = await fetchCrmSummary();

        // Limit history to last 20 messages
        const history = conversationHistory
          ? conversationHistory.slice(-20)
          : undefined;

        const { data, error: fnError } = await supabase.functions.invoke(
          "ask-fastcrm",
          {
            body: {
              question: question.trim(),
              conversation_history: history,
              conversation_context: conversationContext || undefined,
              crm_summary: crmSummary,
            },
            headers: { "X-Workspace-Id": currentWorkspace.id },
          }
        );

        if (fnError) throw fnError;
        if (data?.error) throw new Error(data.error);

        setResult(data as AskResult);
      } catch (e: any) {
        const msg = e?.message || "Failed to process question";
        setError(msg);
        toast.error(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [currentWorkspace?.id, fetchCrmSummary]
  );

  const clear = useCallback(() => {
    setResult(null);
    setError(null);
    setPendingAction(null);
  }, []);

  const confirmPendingAction = useCallback(() => {
    if (pendingAction) {
      executeActionInternal(pendingAction, true);
      setPendingAction(null);
    }
  }, [pendingAction]);

  const cancelPendingAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  const executeActionInternal = useCallback(
    async (action: AskResultAction, skipConfirmation = false) => {
      if (!currentWorkspace?.id || !user?.id) return;

      // Emit kernel event for every quick action
      try {
        await supabase.from("kernel_events").insert({
          workspace_id: currentWorkspace.id,
          type: "COMMAND_CENTER.QUICK_ACTION_CLICKED",
          actor_type: "user",
          actor_id: user.id,
          entity_kind: action.type,
          entity_id: action.id || "unknown",
          payload: { action_label: action.label, action_type: action.type, payload: action.payload },
        });
      } catch {
        // Non-blocking telemetry
      }

      if (!skipConfirmation) {
        const dealIds: string[] = action.payload?.["deal_ids"] || [];
        const needsConfirmation =
          dealIds.length > BULK_CONFIRM_THRESHOLD &&
          ["bulk_task", "bulk_move_stage", "bulk_assign_owner"].includes(action.type);

        if (needsConfirmation) {
          setPendingAction(action);
          return;
        }
      }

      switch (action.type) {
        case "navigate": {
          const link = action.payload?.["link"] || "/dashboard/opportunities";
          navigate(link);
          break;
        }
        case "automation": {
          const link = action.payload?.["link"] || "/dashboard/automations?create=true";
          navigate(link);
          break;
        }
        case "send_followup": {
          const entityIds: string[] = action.payload?.["entity_ids"] || [];
          const entityType = action.payload?.["entity_type"] || "opportunity";
          const taskTitle = action.payload?.["task_title"] || "Fazer follow-up";

          if (entityIds.length === 0) {
            toast.info("Nenhuma entidade para follow-up.");
            return;
          }

          try {
            const tasks = entityIds.map((entityId) => ({
              workspace_id: currentWorkspace.id,
              assigned_to: user.id,
              created_by: user.id,
              title: taskTitle,
              priority: "high",
              status: "pending",
              related_type: entityType,
              related_id: entityId,
              due_at: new Date(Date.now() + 86400000).toISOString(), // tomorrow
            }));

            const { error: insertError } = await supabase.from("tasks").insert(tasks);
            if (insertError) throw insertError;

            queryClient.invalidateQueries({ queryKey: ["tasks"] });
            toast.success(`${entityIds.length} follow-up${entityIds.length !== 1 ? "s" : ""} criado${entityIds.length !== 1 ? "s" : ""}.`);
          } catch (e: any) {
            toast.error(e?.message || "Erro ao criar follow-up");
          }
          break;
        }
        case "open_filtered_view": {
          const path = action.payload?.["path"] || "/dashboard/opportunities";
          const params = action.payload?.["query_params"] || {};
          const queryStr = new URLSearchParams(params).toString();
          navigate(queryStr ? `${path}?${queryStr}` : path);
          break;
        }
        case "bulk_task": {
          const dealIds: string[] = action.payload?.["deal_ids"] || [];
          const taskTitle = action.payload?.["task_title"] || "Follow up on deal";
          const priority = action.payload?.["priority"] || "MEDIUM";

          if (dealIds.length === 0) {
            toast.info("No deals to create tasks for.");
            return;
          }

          try {
            const tasks = dealIds.map((dealId) => ({
              workspace_id: currentWorkspace.id,
              assigned_to: user.id,
              created_by: user.id,
              title: taskTitle,
              priority: priority.toLowerCase(),
              status: "pending",
              related_type: "opportunity",
              related_id: dealId,
              due_at: new Date(Date.now() + 2 * 86400000).toISOString(),
            }));

            const { error: insertError } = await supabase
              .from("tasks")
              .insert(tasks);

            if (insertError) throw insertError;

            toast.success(
              `${dealIds.length} task${dealIds.length !== 1 ? "s" : ""} created.`
            );
          } catch (e: any) {
            toast.error(e?.message || "Failed to create tasks");
          }
          break;
        }
        case "bulk_move_stage": {
          const dealIds: string[] = action.payload?.["deal_ids"] || [];
          const targetStageId = action.payload?.["target_stage_id"];

          if (dealIds.length === 0) {
            toast.info("No deals to move.");
            return;
          }

          if (!targetStageId) {
            navigate("/dashboard/opportunities");
            toast.info("Select a target stage in the pipeline view.");
            return;
          }

          try {
            const { error: updateError } = await supabase
              .from("opportunities")
              .update({ stage_id: targetStageId })
              .in("id", dealIds);

            if (updateError) throw updateError;

            toast.success(`${dealIds.length} deal${dealIds.length !== 1 ? "s" : ""} moved.`);
          } catch (e: any) {
            toast.error(e?.message || "Failed to move deals");
          }
          break;
        }
        case "bulk_assign_owner": {
          const dealIds: string[] = action.payload?.["deal_ids"] || [];
          const ownerId = action.payload?.["owner_id"];

          if (dealIds.length === 0) {
            toast.info("No deals to assign.");
            return;
          }

          if (!ownerId) {
            navigate("/dashboard/opportunities");
            toast.info("Select an owner in the pipeline view.");
            return;
          }

          try {
            const { error: updateError } = await supabase
              .from("opportunities")
              .update({ owner_id: ownerId })
              .in("id", dealIds);

            if (updateError) throw updateError;

            toast.success(`${dealIds.length} deal${dealIds.length !== 1 ? "s" : ""} reassigned.`);
          } catch (e: any) {
            toast.error(e?.message || "Failed to assign deals");
          }
          break;
        }
        case "create_saved_view": {
          try {
            const { error: insertError } = await supabase
              .from("core_object_views")
              .insert({
                workspace_id: currentWorkspace.id,
                object_id: action.payload?.["object_type_id"] || "opportunity",
                name: action.payload?.["view_name"] || "Ask FastCRM View",
                filters: action.payload?.["filters"] || {},
                visible_fields: action.payload?.["columns"] || [],
              });

            if (insertError) throw insertError;

            toast.success("View saved.");
          } catch (e: any) {
            toast.error(e?.message || "Failed to save view");
          }
          break;
        }
      }
    },
    [currentWorkspace?.id, user?.id, navigate, queryClient]
  );

  const executeAction = useCallback(
    (action: AskResultAction) => executeActionInternal(action, false),
    [executeActionInternal]
  );

  const confirmAutomation = useCallback(
    async (preview: AutomationPreview) => {
      if (!currentWorkspace?.id || !user?.id) return;
      setIsConfirmingAutomation(true);

      try {
        // --- Quota enforcement ---
        const maxAutomations = limits.max_automations;
        if (maxAutomations !== -1) {
          const { count } = await workspaceClient
            .from("automation_rules")
            .select("*", { count: "exact", head: true })
            .eq("workspace_id", currentWorkspace.id)
            .eq("is_active", true);

          if (count !== null && count >= maxAutomations) {
            toast.error(`You've reached the limit of ${maxAutomations} automations on the ${plan.charAt(0).toUpperCase() + plan.slice(1)} plan. Upgrade for more.`);
            setIsConfirmingAutomation(false);
            return;
          }
        }

        // --- Multi-condition gating ---
        if (preview.conditions.length > 1 && !limits.multi_conditions) {
          toast.error("Multiple conditions require the Growth plan or higher.");
          setIsConfirmingAutomation(false);
          return;
        }

        // --- Multi-action gating ---
        if (preview.actions.length > 1 && !limits.multi_actions) {
          toast.error("Multiple actions require the Scale plan.");
          setIsConfirmingAutomation(false);
          return;
        }
        // Map trigger_config to the format expected by automation_rules
        const triggerConfig: Record<string, any> = {};
        if (preview.trigger === "lead_no_response" && preview.trigger_config?.["delay_days"]) {
          triggerConfig["no_response_hours"] = (preview.trigger_config["delay_days"] as number) * 24;
        }
        if (preview.trigger === "opportunity_stage_changed" && preview.trigger_config?.["stage_name"]) {
          triggerConfig["stage_name"] = preview.trigger_config["stage_name"];
        }
        // Contact triggers
        if (preview.trigger === "contact_no_activity" && preview.trigger_config?.["delay_days"]) {
          triggerConfig["no_activity_days"] = preview.trigger_config["delay_days"];
        }
        // Invoice triggers
        if (preview.trigger === "invoice_overdue" && preview.trigger_config?.["days_overdue"]) {
          triggerConfig["days_overdue"] = preview.trigger_config["days_overdue"];
        }
        if (preview.trigger === "due_date_approaching" && preview.trigger_config?.["days_before_due"]) {
          triggerConfig["days_before_due"] = preview.trigger_config["days_before_due"];
        }
        if (preview.trigger === "invoice_status_changed" && preview.trigger_config?.["status"]) {
          triggerConfig["status"] = preview.trigger_config["status"];
        }

        // Create rule
        const { data: rule, error: ruleError } = await workspaceClient
          .from("automation_rules")
          .insert({
            workspace_id: currentWorkspace.id,
            created_by: user.id,
            name: preview.name,
            description: `Created via Ask FastCRM: ${preview.trigger_label}`,
            trigger: preview.trigger as any,
            trigger_config: triggerConfig,
            is_active: true,
          } as any)
          .select()
          .single();

        if (ruleError) throw ruleError;

        // Create conditions
        if (preview.conditions.length > 0) {
          const { error: condError } = await workspaceClient
            .from("automation_conditions")
            .insert(
              preview.conditions.map((c, i) => ({
                rule_id: rule.id,
                field_name: c.field_name,
                operator: c.operator as any,
                value: c.value,
                position: i,
              }))
            );
          if (condError) throw condError;
        }

        // Create actions
        if (preview.actions.length > 0) {
          const { error: actError } = await workspaceClient
            .from("automation_actions")
            .insert(
              preview.actions.map((a, i) => ({
                rule_id: rule.id,
                action_type: a.action_type as any,
                config: a.config as Record<string, never>,
                position: i,
              }))
            );
          if (actError) throw actError;
        }

        queryClient.invalidateQueries({ queryKey: ["automation_rules", currentWorkspace.id] });
        toast.success("Rule activated — it will run automatically.");
        setResult(null);
      } catch (e: any) {
        toast.error(e?.message || "Failed to create automation rule");
      } finally {
        setIsConfirmingAutomation(false);
      }
    },
    [currentWorkspace?.id, user?.id, workspaceClient, queryClient, limits, plan]
  );

  const cancelAutomation = useCallback(() => {
    setResult(null);
  }, []);

  return {
    isLoading,
    result,
    error,
    ask,
    clear,
    executeAction,
    pendingAction,
    confirmPendingAction,
    cancelPendingAction,
    confirmAutomation,
    cancelAutomation,
    isConfirmingAutomation,
  };
}
