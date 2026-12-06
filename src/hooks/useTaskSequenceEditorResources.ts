import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { z } from "zod";

export const DEFAULT_SEQUENCE_WINDOW = { window_start: "08:00", window_end: "22:00", timezone: "Europe/Lisbon", active_weekdays: [1, 2, 3, 4, 5, 6, 7] };
export type SequenceSendWindow = typeof DEFAULT_SEQUENCE_WINDOW;
export interface SequencePreviewLead { id: string; name: string | null }
export interface SequenceMetaTemplate { id: string; meta_name: string; language: string; body: string }
const componentsSchema = z.array(z.object({ type: z.string(), text: z.string().optional() }));

/** Editor-only reads. No lead-list scan, provider call, enrollment or send mutation. */
export function useTaskSequenceEditorResources() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, isLoading, error } = useWorkspaceInstance();
  const workspaceId = currentWorkspace?.id;
  const ready = Boolean(workspaceId) && !isLoading && !error;
  const window = useQuery({
    queryKey: ["task-sequence-send-window", workspaceId], enabled: ready,
    queryFn: async () => {
      if (!workspaceId) throw new Error("Workspace indisponível");
      const result = await workspaceClient.from("workspace_send_windows").select("window_start,window_end,timezone,active_weekdays").eq("workspace_id", workspaceId).limit(1).maybeSingle();
      if (result.error) throw result.error;
      return result.data ?? DEFAULT_SEQUENCE_WINDOW;
    },
  });
  const templates = useQuery({
    queryKey: ["task-sequence-approved-meta-templates", workspaceId], enabled: ready,
    queryFn: async (): Promise<SequenceMetaTemplate[]> => {
      if (!workspaceId) return [];
      const rows: SequenceMetaTemplate[] = [];
      for (let offset = 0; ; offset += 500) {
        const result = await workspaceClient.from("whatsapp_meta_templates").select("id,meta_name,language,components").eq("workspace_id", workspaceId).eq("status", "APPROVED").is("deleted_at", null).order("meta_name").order("id").range(offset, offset + 499);
        if (result.error) throw result.error;
        for (const row of result.data ?? []) {
          const parsed = componentsSchema.safeParse(row.components);
          rows.push({ id: row.id, meta_name: row.meta_name, language: row.language, body: parsed.success ? parsed.data.find((component) => component.type.toUpperCase() === "BODY")?.text ?? "" : "" });
        }
        if ((result.data?.length ?? 0) < 500) return rows;
      }
    },
  });
  return { window, templates };
}

export function useSequenceEnrollmentCounts() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, isLoading, error } = useWorkspaceInstance();
  const workspaceId = currentWorkspace?.id;
  return useQuery({
    queryKey: ["task-sequence-enrollment-counts", workspaceId], enabled: Boolean(workspaceId) && !isLoading && !error,
    queryFn: async () => {
      if (!workspaceId) return {} as Record<string, number>;
      const leads = new Map<string, Set<string>>();
      const add = (sequenceId: string | null, leadId: string | null) => {
        if (!sequenceId || !leadId) return;
        const set = leads.get(sequenceId) ?? new Set<string>(); set.add(leadId); leads.set(sequenceId, set);
      };
      for (let offset = 0; ; offset += 1000) {
        const result = await workspaceClient.from("task_sequence_enrollments").select("id,sequence_id,lead_id").eq("workspace_id", workspaceId).eq("status", "active").not("lead_id", "is", null).order("id").range(offset, offset + 999);
        if (result.error) throw result.error;
        for (const row of result.data ?? []) add(row.sequence_id, row.lead_id);
        if ((result.data?.length ?? 0) < 1000) break;
      }
      // Historical enrollments are still represented by unlinked pending tasks.
      for (let offset = 0; ; offset += 1000) {
        const result = await workspaceClient.from("tasks").select("id,sequence_id,related_id").eq("workspace_id", workspaceId).eq("related_type", "lead").eq("status", "pending").is("sequence_enrollment_id", null).is("sequence_stopped_at", null).not("sequence_id", "is", null).order("id").range(offset, offset + 999);
        if (result.error) throw result.error;
        for (const row of result.data ?? []) add(row.sequence_id, row.related_id);
        if ((result.data?.length ?? 0) < 1000) break;
      }
      return Object.fromEntries([...leads].map(([id, set]) => [id, set.size]));
    },
  });
}

export function useSequencePreviewLeads(search: string) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, isLoading, error } = useWorkspaceInstance();
  const [term, setTerm] = useState(search);
  useEffect(() => { const timer = setTimeout(() => setTerm(search.trim()), 250); return () => clearTimeout(timer); }, [search]);
  const workspaceId = currentWorkspace?.id;
  return useQuery({
    queryKey: ["task-sequence-preview-leads", workspaceId, term], enabled: Boolean(workspaceId) && !isLoading && !error,
    placeholderData: (previous) => previous,
    queryFn: async (): Promise<SequencePreviewLead[]> => {
      if (!workspaceId) return [];
      let query = workspaceClient.from("leads").select("id,name").eq("workspace_id", workspaceId).is("archived_at", null).order("created_at", { ascending: false }).order("id").limit(20);
      if (term) query = query.ilike("name", `%${term.replace(/[\\%_]/g, "\\$&")}%`);
      const result = await query;
      if (result.error) throw result.error;
      return result.data ?? [];
    },
  });
}