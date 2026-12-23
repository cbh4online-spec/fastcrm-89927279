import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useAuth } from "@/contexts/AuthContext";
import { trackOpportunityWon } from "@/modules/growth-seo/lib/gtmEvents";

export type OpportunityStatus = "open" | "won" | "lost";

// Simplified lead type for opportunity relations (only selected fields from query)
export interface OpportunityLead {
  id: string;
  name: string;
  email: string | null;
  phone?: string | null | undefined;
}

export interface Opportunity {
  id: string;
  workspace_id: string;
  lead_id: string | null;
  contact_id: string | null;
  company_id: string | null;
  title: string;
  value: number;
  stage_id: string;
  owner_id: string;
  status: OpportunityStatus;
  expected_close_date: string | null;
  lost_reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  lead?: OpportunityLead | null | undefined;
}

export interface CreateOpportunityInput {
  title: string;
  lead_id?: string | undefined;
  contact_id?: string | undefined;
  company_id?: string | undefined;
  value?: number | undefined;
  stage_id: string;
  status?: OpportunityStatus | undefined;
  expected_close_date?: string | undefined;
  notes?: string | undefined;
}

export interface UpdateOpportunityInput extends Partial<Omit<CreateOpportunityInput, "stage_id">> {
  id: string;
  stage_id?: string | undefined;
  lost_reason?: string | undefined;
}

export function useOpportunities() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useQuery({
    queryKey: ["opportunities", currentWorkspace?.id],
    queryFn: async () => {
      if (!currentWorkspace) return [];

      const { data, error } = await workspaceClient
        .from("opportunities")
        .select(`
          *,
          lead:leads(id, name, email)
        `)
        .eq("workspace_id", currentWorkspace.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Opportunity[];
    },
    enabled: !!currentWorkspace,
  });
}

export function useOpportunity(id: string | undefined) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useQuery({
    queryKey: ["opportunity", id],
    queryFn: async () => {
      if (!id || !currentWorkspace) return null;

      const { data, error } = await workspaceClient
        .from("opportunities")
        .select(`
          *,
          lead:leads(id, name, email, phone)
        `)
        .eq("id", id)
        .eq("workspace_id", currentWorkspace.id)
        .maybeSingle();

      if (error) throw error;
      return data as Opportunity | null;
    },
    enabled: !!id && !!currentWorkspace,
  });
}

export function useCreateOpportunity() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (input: CreateOpportunityInput) => {
      if (!currentWorkspace || !user) throw new Error("Not authenticated");

      const { data, error } = await workspaceClient
        .from("opportunities")
        .insert({
          workspace_id: currentWorkspace.id,
          owner_id: user.id,
          title: input.title,
          lead_id: input.lead_id || null,
          contact_id: input.contact_id || null,
          company_id: input.company_id || null,
          value: input.value || 0,
          stage_id: input.stage_id,
          status: input.status || "open",
        })
        .select()
        .single();

      if (error) throw error;
      return data as Opportunity;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["opportunities", currentWorkspace?.id] });
    },
  });
}

export function useUpdateOpportunity() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async (input: UpdateOpportunityInput) => {
      const { id, ...updates } = input;

      // Get current status before update to detect status change
      const { data: currentOpportunity } = await workspaceClient
        .from("opportunities")
        .select("status")
        .eq("id", id)
        .single();

      const { data, error } = await workspaceClient
        .from("opportunities")
        .update(updates as never)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      
      // Return both current and updated data for onSuccess to determine if status changed
      return { 
        ...data as Opportunity, 
        _previousStatus: currentOpportunity?.status 
      };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["opportunities", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["opportunity", data.id] });
      
      // Track opportunity won in GTM when status changes to 'won'
      if (data.status === 'won' && data._previousStatus !== 'won') {
        trackOpportunityWon({
          opportunity_id: data.id,
          opportunity_title: data.title,
          value: data.value || 0,
          currency: 'EUR',
          lead_id: data.lead_id || undefined,
          workspace_id: data.workspace_id,
        });
      }
    },
  });
}

export function useDeleteOpportunity() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await workspaceClient.from("opportunities").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["opportunities", currentWorkspace?.id] });
    },
  });
}

export function useMoveOpportunity() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async ({ id, stage_id }: { id: string; stage_id: string }) => {
      const { data, error } = await workspaceClient
        .from("opportunities")
        .update({ stage_id })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Opportunity;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["opportunities", currentWorkspace?.id] });
    },
  });
}
