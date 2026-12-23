import { router } from "expo-router";
import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useSessionNotice } from "@/lib/session";
import { OFFLINE_MESSAGE } from "@/lib/session-messages";

/** Sem sessão: diz o que vai aparecer aqui e leva à entrada. */
export function SignedOut({ line }: { line: string }) {
  const notice = useSessionNotice();
  return (
    <View className="gap-inset px-margin pt-group">
      {notice ? (
        <Text accessibilityRole="alert" className="text-[15px] leading-[20px] text-destructive">
          {notice}
        </Text>
      ) : null}
      <Text className="text-[22px] font-semibold leading-[28px] text-foreground">{line}</Text>
      <Text className="text-[15px] leading-[20px] text-muted-foreground">
        A app usa a mesma conta e os mesmos dados do FastCRM no computador.
      </Text>
      <Button className="min-h-[52px] self-stretch" onPress={() => router.push("/entrar")}>
        Entrar
      </Button>
    </View>
  );
}

export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <View accessibilityLabel="A carregar" className="gap-inset px-margin pt-inset">
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} className="flex-row items-center gap-item">
          <View className="h-[18px] w-[46px] rounded-[6px] bg-muted" />
          <View className="h-[18px] flex-1 rounded-[6px] bg-muted" style={{ maxWidth: `${88 - index * 9}%` }} />
        </View>
      ))}
    </View>
  );
}

export function LoadFailed({ what, onRetry, offline }: { what: string; onRetry: () => void; offline?: boolean }) {
  return (
    <View className="gap-item px-margin pt-group">
      <Text className="text-[17px] leading-[22px] text-foreground">Não foi possível carregar {what}.</Text>
      {offline ? <Text className="text-[15px] leading-[20px] text-muted-foreground">{OFFLINE_MESSAGE}</Text> : null}
      <Button variant="tinted" className="self-start" onPress={onRetry}>
        Tentar de novo
      </Button>
    </View>
  );
}

export function Quiet({ line }: { line: string }) {
  return (
    <View className="px-margin pt-inset">
      <Text className="text-[17px] leading-[22px] text-muted-foreground">{line}</Text>
    </View>
  );
}
