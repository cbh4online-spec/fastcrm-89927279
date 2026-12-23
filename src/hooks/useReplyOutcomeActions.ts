import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { OUTCOME_LABEL, outcomeEffects } from "@/lib/leads/nextStep";
import { invalidateTaskQueries } from "@/lib/tasks/taskSequence";
import { REPLIES_TO_VALIDATE_KEY } from "@/hooks/useRepliesToValidate";

/**
 * Para as sequências em curso de um registo, uma a uma e sempre pelo identificador (RPC
 * `task_sequence_stop`). Lança se alguma paragem falhar: quem chama não regista mais nada.
 */
async function stopRunningSequences(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client: any,
  workspaceId: string,
  relatedType: "lead" | "contact",
  relatedId: string,
): Promise<number> {
  const { data, error } = await client
    .from("tasks")
    .select("sequence_id")
    .eq("workspace_id", workspaceId)
    .eq("related_type", relatedType)
    .eq("related_id", relatedId)
    .eq("status", "pending")
    .not("sequence_id", "is", null);
  if (error)
    throw new Error("Não foi possível ler as sequências deste registo.");
  const ids = [
    ...new Set(
      ((data ?? []) as { sequence_id: string }[]).map((t) => t.sequence_id),
    ),
  ];
  for (const sequenceId of ids) {
    const stop = await client.rpc("task_sequence_stop", {
      p_workspace_id: workspaceId,
      p_related_type: relatedType,
      p_related_id: relatedId,
      p_sequence_id: sequenceId,
    });
    if (stop.error)
      throw new Error(
        "Não foi possível parar a sequência deste registo (exige gestor ou responsável).",
      );
  }
  return ids.length;
}

/** «Sem interesse» a partir da lista «Respostas para validar»: mesmo efeito da faixa «Próximo passo». */
export function useMarkLeadNotInterested() {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const queryClient = useQueryClient();
  const workspaceId = currentWorkspace?.id;
  return useMutation({
    mutationFn: async ({
      leadId,
      reason,
    }: {
      leadId: string;
      reason?: string;
    }) => {
      if (!workspaceId || !user?.id) throw new Error("Workspace indisponível");
      const lead = await workspaceClient
        .from("leads")
        .select("id, status")
        .eq("workspace_id", workspaceId)
        .eq("id", leadId)
        .maybeSingle();
      if (lead.error || !lead.data)
        throw new Error("Não foi possível ler a lead.");
      // Primeiro parar as sequências, para não nascer um novo passo.
      const stopped = await stopRunningSequences(
        workspaceClient,
        workspaceId,
        "lead",
        leadId,
      );
      const note = await supabase.from("entity_notes").insert([
        {
          workspace_id: workspaceId,
          entity_type: "lead",
          entity_id: leadId,
          content: `Contacto: ${OUTCOME_LABEL.not_interested}${reason ? ` — ${reason}` : ""}`,
          note_type: "text",
          attachments: JSON.stringify([]),
          created_by: user.id,
        },
      ]);
      if (note.error)
        throw new Error("Não foi possível guardar a nota na ficha.");
      const { newStatus } = outcomeEffects(
        "not_interested",
        (lead.data as { status: string | null }).status,
      );
      if (newStatus) {
        const updated = await workspaceClient
          .from("leads")
          .update({ status: newStatus })
          .eq("workspace_id", workspaceId)
          .eq("id", leadId);
        if (updated.error)
          throw new Error(
            "A nota ficou guardada, mas não foi possível mudar o estado da lead.",
          );
      }
      return stopped;
    },
    onSettled: () => {
      invalidateTaskQueries(queryClient, workspaceId);
      ["leads", "lead", "entity-notes", REPLIES_TO_VALIDATE_KEY].forEach(
        (key) => queryClient.invalidateQueries({ queryKey: [key] }),
      );
    },
  });
}

/** Regista a oposição a WhatsApp de um número e para as sequências do registo. Nunca envia. */
export function useRegisterWhatsAppOptout() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const queryClient = useQueryClient();
  const workspaceId = currentWorkspace?.id;
  return useMutation({
    mutationFn: async (input: {
      phone: string;
      reason: string;
      entityType: "lead" | "contact" | null;
      entityId: string | null;
    }) => {
      if (!workspaceId) throw new Error("Workspace indisponível");
      const digits = input.phone.replace(/\D/g, "");
      if (digits.length < 9) throw new Error("Número de telefone inválido.");
      const { error } = await supabase
        .from("whatsapp_optouts" as never)
        .insert({
          workspace_id: workspaceId,
          phone: digits,
          source: "manual",
          reason: input.reason.slice(0, 300),
        } as never);
      // Chave única (workspace + telefone): já estava registada, o que serve o mesmo fim.
      if (error && (error as { code?: string }).code !== "23505")
        throw new Error("Não foi possível registar a oposição.");
      let sequencesStopped = true;
      if (input.entityType && input.entityId) {
        try {
          await stopRunningSequences(
            workspaceClient,
            workspaceId,
            input.entityType,
            input.entityId,
          );
        } catch {
          sequencesStopped = false;
        }
      }
      return { sequencesStopped };
    },
    onSettled: () => {
      invalidateTaskQueries(queryClient, workspaceId);
      [
        "whatsapp-optouts",
        "whatsapp-stop-signals",
        REPLIES_TO_VALIDATE_KEY,
      ].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
    },
  });
}
