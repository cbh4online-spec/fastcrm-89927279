import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  EMAIL_REVIEW_TABLE,
  type EmailReviewStatus,
} from "@/lib/email/reviewQueue";

export interface EmailToValidate {
  id: string;
  entityType: "lead" | "contact";
  entityId: string;
  name: string;
  toEmail: string;
  subject: string;
  body: string;
  status: EmailReviewStatus;
  taskId: string | null;
  lastError: string | null;
  createdAt: string;
}

export const EMAILS_TO_VALIDATE_KEY = "emails-to-validate";

/**
 * Emails à espera de revisão (por validar, a enviar ou falhados), dos mais antigos para os mais recentes.
 * Só leitura: o envio é sempre o clique da pessoa na página.
 */
export function useEmailsToValidate() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  return useQuery({
    queryKey: [EMAILS_TO_VALIDATE_KEY, workspaceId],
    enabled: !!workspaceId,
    staleTime: 15_000,
    refetchInterval: 60_000,
    queryFn: async (): Promise<EmailToValidate[]> => {
      // A tabela ainda não está nos tipos gerados.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any)
        .from(EMAIL_REVIEW_TABLE)
        .select(
          `id, lead_id, contact_id, task_id, to_email, subject, body, status, last_error, created_at,
           lead:leads(id, name),
           contact:contacts(id, name)`,
        )
        .eq("workspace_id", workspaceId)
        .in("status", ["pending", "sending", "failed"])
        .order("created_at", { ascending: true })
        .limit(100);
      if (error) throw error;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return ((data ?? []) as any[]).map((r) => ({
        id: r.id,
        entityType: r.lead_id ? "lead" : "contact",
        entityId: r.lead_id ?? r.contact_id,
        name: r.lead?.name || r.contact?.name || r.to_email,
        toEmail: r.to_email,
        subject: r.subject,
        body: r.body,
        status: r.status,
        taskId: r.task_id ?? null,
        lastError: r.last_error ?? null,
        createdAt: r.created_at,
      }));
    },
  });
}
