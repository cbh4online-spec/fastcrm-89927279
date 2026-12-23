import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { InboxView } from "@/components/inbox/InboxView";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useConversations } from "@/hooks/useConversations";

/** A mesma leitura que a lista faz ao abrir: quando ela aparece, os dados já vêm a caminho. */
function StartReading() {
  useConversations({ status: "open" }, { fastFirstPage: true });
  return null;
}

export default function Inbox() {
  const { isLoading, workspaceStatus } = useWorkspaceInstance();
  // Só depois de se saber em que base estão os dados do workspace e que ele está ativo.
  const canRead = !isLoading && workspaceStatus === "active";
  return (
    <>
      {canRead && <StartReading />}
      <DashboardLayout>
        <InboxView />
      </DashboardLayout>
    </>
  );
}
