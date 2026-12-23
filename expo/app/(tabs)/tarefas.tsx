import { useCallback, useMemo } from "react";
import { RefreshControl, SectionList, View } from "react-native";

import { ScreenTitle, SectionTitle } from "@/components/crm/ScreenTitle";
import { LoadFailed, Quiet, RowsSkeleton, SignedOut } from "@/components/crm/States";
import { TaskRow } from "@/components/crm/TaskRow";
import { listMyTasks } from "@/lib/api.gen";
import { DUE_ORDER, dueLabel, type Task } from "@/lib/crm-labels";
import { readable } from "@/lib/layout";
import { useAppSession } from "@/lib/session";
import { useTabInsets } from "@/lib/tab-insets";
import { useLoad } from "@/lib/useLoad";
import { useWorkspace } from "@/lib/workspace";

export default function TasksScreen() {
  const insets = useTabInsets();
  const session = useAppSession();
  const workspace = useWorkspace();
  const workspaceId = session.status === "signedIn" ? (workspace.current?.id ?? null) : null;
  const load = useCallback(() => listMyTasks({ workspaceId: workspaceId ?? "" }), [workspaceId]);
  const tasks = useLoad(workspaceId ? load : null, workspaceId ?? "none");

  const sections = useMemo(() => {
    const all = tasks.data?.tasks ?? [];
    return DUE_ORDER.map((due) => ({ due, title: dueLabel(due), data: all.filter((task: Task) => task.due === due) })).filter(
      (section) => section.data.length > 0,
    );
  }, [tasks.data]);

  const waiting = session.status === "loading" || workspace.loading || (workspaceId !== null && tasks.loading && !tasks.data);

  const header = (
    <View>
      <ScreenTitle title="Tarefas" />
      {session.status === "signedOut" ? <SignedOut line="Entre para ver as suas tarefas por prazo." /> : null}
      {waiting ? <RowsSkeleton rows={7} /> : null}
      {!waiting && tasks.failed && !tasks.data ? <LoadFailed what="as suas tarefas" onRetry={tasks.reload} offline={tasks.offline} /> : null}
      {tasks.data && sections.length === 0 ? <Quiet line="Não tem tarefas pendentes." /> : null}
    </View>
  );

  return (
    <SectionList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, insets]}
      sections={sections}
      keyExtractor={(task) => task.id}
      stickySectionHeadersEnabled
      renderSectionHeader={({ section }) => <SectionTitle title={section.title} count={section.data.length} />}
      renderItem={({ item, index, section }) => <TaskRow task={item} last={index === section.data.length - 1} />}
      ListHeaderComponent={header}
      refreshControl={workspaceId ? <RefreshControl refreshing={tasks.refreshing} onRefresh={tasks.refresh} /> : undefined}
    />
  );
}
