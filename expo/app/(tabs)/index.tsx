import { useCallback } from "react";
import { FlatList, RefreshControl, View } from "react-native";

import { LeadRow } from "@/components/crm/LeadRow";
import { ScreenTitle, SectionTitle } from "@/components/crm/ScreenTitle";
import { LoadFailed, Quiet, RowsSkeleton, SignedOut } from "@/components/crm/States";
import { TaskRow } from "@/components/crm/TaskRow";
import { getToday } from "@/lib/api.gen";
import { todayHeading } from "@/lib/crm-labels";
import { readable } from "@/lib/layout";
import { useAppSession } from "@/lib/session";
import { useTabInsets } from "@/lib/tab-insets";
import { useLoad } from "@/lib/useLoad";
import { useWorkspace } from "@/lib/workspace";

export default function TodayScreen() {
  const insets = useTabInsets();
  const session = useAppSession();
  const workspace = useWorkspace();
  const workspaceId = session.status === "signedIn" ? (workspace.current?.id ?? null) : null;
  const load = useCallback(() => getToday({ workspaceId: workspaceId ?? "" }), [workspaceId]);
  const today = useLoad(workspaceId ? load : null, workspaceId ?? "none");

  const data = today.data;
  const waiting = session.status === "loading" || workspace.loading || (workspaceId !== null && today.loading && !data);

  const header = (
    <View>
      <ScreenTitle title="Hoje" kicker={todayHeading()} />
      {session.status === "signedOut" ? <SignedOut line="Entre para ver o que tem para tratar hoje." /> : null}
      {waiting ? <RowsSkeleton /> : null}
      {!waiting && workspace.failed ? <LoadFailed what="os seus espaços de trabalho" onRetry={workspace.reload} offline={workspace.offline} /> : null}
      {!waiting && today.failed && !data ? <LoadFailed what="o dia de hoje" onRetry={today.reload} offline={today.offline} /> : null}
      {!waiting && session.status === "signedIn" && !workspace.failed && !workspace.current ? (
        <Quiet line="A sua conta ainda não pertence a nenhum espaço de trabalho." />
      ) : null}
      {data ? <SectionTitle title="Por tratar" count={data.tasks.length} /> : null}
      {data && data.tasks.length === 0 ? <Quiet line="Nada atrasado nem marcado para hoje." /> : null}
    </View>
  );

  const footer = data ? (
    <View>
      {data.upcomingCount > 0 ? (
        <Quiet
          line={
            data.upcomingCount === 1
              ? "Tem mais 1 tarefa nos próximos dias."
              : `Tem mais ${data.upcomingCount} tarefas nos próximos dias.`
          }
        />
      ) : null}
      {data.newLeadsCount > 0 ? (
        <View className="pt-group">
          <SectionTitle title="Leads novas" count={data.newLeadsCount} />
          {data.newLeads.map((lead, index) => (
            <LeadRow key={lead.id} lead={lead} last={index === data.newLeads.length - 1} />
          ))}
        </View>
      ) : null}
    </View>
  ) : undefined;

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, insets]}
      data={data?.tasks ?? []}
      keyExtractor={(task) => task.id}
      renderItem={({ item, index }) => <TaskRow task={item} last={index === (data?.tasks.length ?? 0) - 1} />}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      refreshControl={workspaceId ? <RefreshControl refreshing={today.refreshing} onRefresh={today.refresh} /> : undefined}
    />
  );
}
