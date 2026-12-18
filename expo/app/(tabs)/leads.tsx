import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, RefreshControl, View } from "react-native";

import { type Lead, LeadRow } from "@/components/crm/LeadRow";
import { ScreenTitle } from "@/components/crm/ScreenTitle";
import { LoadFailed, Quiet, RowsSkeleton, SignedOut } from "@/components/crm/States";
import { Input } from "@/components/ui/Input";
import { listLeads } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useAppSession } from "@/lib/session";
import { useTabInsets } from "@/lib/tab-insets";
import { useLoad } from "@/lib/useLoad";
import { useWorkspace } from "@/lib/workspace";

export default function LeadsScreen() {
  const insets = useTabInsets();
  const session = useAppSession();
  const workspace = useWorkspace();
  const workspaceId = session.status === "signedIn" ? (workspace.current?.id ?? null) : null;

  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed]);

  const load = useCallback(
    () => listLeads(search ? { workspaceId: workspaceId ?? "", search } : { workspaceId: workspaceId ?? "" }),
    [workspaceId, search],
  );
  const key = `${workspaceId ?? "none"}|${search}`;
  const first = useLoad(workspaceId ? load : null, key);

  // As páginas seguintes juntam-se à primeira; uma nova pesquisa ou atualização recomeça.
  const [more, setMore] = useState<{ key: string; leads: Lead[]; nextOffset: number | null } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const firstData = first.data;
  useEffect(() => setMore(null), [firstData]);

  const extra = more && more.key === key ? more : null;
  const leads = firstData ? [...firstData.leads, ...(extra?.leads ?? [])] : [];
  const nextOffset = extra ? extra.nextOffset : (firstData?.nextOffset ?? null);
  const busy = useRef(false);

  const loadMore = () => {
    if (!workspaceId || nextOffset === null || busy.current) return;
    busy.current = true;
    setLoadingMore(true);
    listLeads(search ? { workspaceId, search, offset: nextOffset } : { workspaceId, offset: nextOffset })
      .then((page) =>
        setMore((previous) => ({
          key,
          leads: [...(previous && previous.key === key ? previous.leads : []), ...page.leads],
          nextOffset: page.nextOffset,
        })),
      )
      .catch(() => {})
      .finally(() => {
        busy.current = false;
        setLoadingMore(false);
      });
  };

  const waiting = session.status === "loading" || workspace.loading || (workspaceId !== null && first.loading && !firstData);

  const header = (
    <View>
      <ScreenTitle title="Leads" />
      {session.status === "signedOut" ? <SignedOut line="Entre para ver e procurar as suas leads." /> : null}
      {workspaceId ? (
        <View className="px-margin pb-stack">
          <Input
            value={typed}
            onChangeText={setTyped}
            placeholder="Procurar por nome, empresa ou contacto"
            accessibilityLabel="Procurar leads"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
      ) : null}
      {waiting ? <RowsSkeleton rows={7} /> : null}
      {!waiting && first.failed && !firstData ? <LoadFailed what="as leads" onRetry={first.reload} offline={first.offline} /> : null}
      {firstData && leads.length === 0 ? (
        <Quiet line={search ? `Nenhuma lead corresponde a «${search}».` : "Ainda não há leads neste espaço de trabalho."} />
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[readable, insets]}
        data={leads}
        keyExtractor={(lead) => lead.id}
        renderItem={({ item, index }) => <LeadRow lead={item} last={index === leads.length - 1} />}
        ListHeaderComponent={header}
        ListFooterComponent={loadingMore ? <ActivityIndicator className="py-inset" /> : undefined}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={workspaceId ? <RefreshControl refreshing={first.refreshing} onRefresh={first.refresh} /> : undefined}
      />
    </KeyboardAvoidingView>
  );
}
