import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useWorkspaceMembers } from "@/hooks/useWorkspaceMembers";

interface Props {
  leadId: string;
  assignedTo: string | null | undefined;
  onAssign: (userId: string | null) => Promise<unknown>;
}

/** Gestor da lead no cabeçalho: mostra quem é e muda num clique (as tarefas pendentes acompanham). */
export function LeadAssigneePicker({ leadId, assignedTo, onAssign }: Props) {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const { data: members = [] } = useWorkspaceMembers();
  const qc = useQueryClient();

  const nameOf = (uid: string | null | undefined) => {
    const m = members.find((x) => x.user_id === uid);
    return m?.profile?.full_name || m?.profile?.email || null;
  };
  const current = nameOf(assignedTo);

  const assign = async (uid: string | null) => {
    if (uid === (assignedTo ?? null)) return;
    try {
      await onAssign(uid);
      // As tarefas pendentes da lead passam para o novo gestor
      if (uid && currentWorkspace?.id) {
        await workspaceClient
          .from("tasks")
          .update({ assigned_to: uid })
          .eq("workspace_id", currentWorkspace.id)
          .eq("related_type", "lead")
          .eq("related_id", leadId)
          .eq("status", "pending");
        qc.invalidateQueries({ queryKey: ["tasks", currentWorkspace.id] });
      }
      if (currentWorkspace?.id && user?.id) {
        await supabase.from("entity_notes").insert([{
          workspace_id: currentWorkspace.id,
          entity_type: "lead",
          entity_id: leadId,
          content: uid ? `Gestor atribuído: ${nameOf(uid) ?? "membro"}` : "Gestor removido",
          note_type: "text",
          attachments: JSON.stringify([]),
          created_by: user.id,
        }]);
        qc.invalidateQueries({ queryKey: ["entity-notes", "lead", leadId] });
      }
      toast.success(uid ? `Lead atribuída a ${nameOf(uid) ?? "membro"}` : "Gestor removido");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível mudar o gestor");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={
            current
              ? "inline-flex items-center gap-1 font-medium text-foreground hover:underline"
              : "inline-flex items-center gap-1 font-medium text-destructive hover:underline"
          }
        >
          {current ?? (
            <>
              <UserPlus className="h-3.5 w-3.5" />
              Sem gestor · Atribuir
            </>
          )}
          <ChevronDown className="h-3 w-3 opacity-60" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
        <DropdownMenuLabel>Atribuir a</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {user?.id && (
          <DropdownMenuItem onClick={() => assign(user.id)}>Eu ({nameOf(user.id) ?? "eu"})</DropdownMenuItem>
        )}
        {members
          .filter((m) => m.user_id !== user?.id)
          .map((m) => (
            <DropdownMenuItem key={m.user_id} onClick={() => assign(m.user_id)}>
              {m.profile?.full_name || m.profile?.email || "Sem nome"}
            </DropdownMenuItem>
          ))}
        {assignedTo && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-muted-foreground" onClick={() => assign(null)}>Remover gestor</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
