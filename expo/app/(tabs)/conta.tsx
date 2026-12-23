import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { ScreenTitle, SectionTitle } from "@/components/crm/ScreenTitle";
import { LoadFailed, Quiet, RowsSkeleton, SignedOut } from "@/components/crm/States";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { signOut, useAppSession } from "@/lib/session";
import { symbolProps } from "@/lib/symbols";
import { useTabInsets } from "@/lib/tab-insets";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace";

export default function AccountScreen() {
  const insets = useTabInsets();
  const colors = useThemeColors();
  const session = useAppSession();
  const workspace = useWorkspace();
  const [leaving, setLeaving] = useState(false);

  const leave = async () => {
    if (leaving) return;
    setLeaving(true);
    try {
      await signOut();
      router.push("/entrar");
    } finally {
      setLeaving(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, insets]}
    >
      <ScreenTitle title="Conta" />
      {session.status === "signedOut" ? <SignedOut line="Entre com a sua conta FastCRM." /> : null}
      {session.status === "loading" ? <RowsSkeleton rows={3} /> : null}
      {session.status === "signedIn" ? (
        <View>
          <View className="px-margin">
            <Text className="text-[13px] leading-[18px] text-muted-foreground">Sessão iniciada como</Text>
            <Text className="text-[17px] leading-[22px] text-foreground">{session.email ?? "Conta FastCRM"}</Text>
          </View>

          <View className="pt-group">
            <SectionTitle title="Espaço de trabalho" />
            {workspace.loading ? <RowsSkeleton rows={2} /> : null}
            {workspace.failed ? <LoadFailed what="os seus espaços de trabalho" onRetry={workspace.reload} offline={workspace.offline} /> : null}
            {!workspace.loading && !workspace.failed && workspace.workspaces.length === 0 ? (
              <Quiet line="A sua conta ainda não pertence a nenhum espaço de trabalho." />
            ) : null}
            {workspace.workspaces.map((item, index) => {
              const selected = item.id === workspace.current?.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    tick();
                    workspace.select(item.id);
                  }}
                  className="bg-background pl-margin active:bg-secondary"
                >
                  <View
                    className={cn(
                      "min-h-[52px] flex-row items-center gap-item border-border py-item pr-margin",
                      index < workspace.workspaces.length - 1 && "border-b-hairline",
                    )}
                  >
                    <Text className={cn("flex-1 text-[17px] leading-[22px] text-foreground", selected && "font-semibold")}>
                      {item.name}
                    </Text>
                    {selected ? <SymbolView {...symbolProps("checkmark")} size={18} tintColor={colors.primary} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View className="px-margin pt-pause">
            <Button variant="tinted" disabled={leaving} accessibilityState={{ disabled: leaving, busy: leaving }} onPress={() => void leave()}>
              {leaving ? "A terminar…" : "Terminar sessão"}
            </Button>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}
