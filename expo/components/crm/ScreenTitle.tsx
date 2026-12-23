import { View } from "react-native";

import { Text } from "@/components/ui/Text";

export function ScreenTitle({ title, kicker }: { title: string; kicker?: string }) {
  return (
    <View className="px-margin pb-inset">
      {kicker ? <Text className="text-[15px] leading-[20px] text-muted-foreground">{kicker}</Text> : null}
      <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px] tracking-tight text-foreground">
        {title}
      </Text>
    </View>
  );
}

export function SectionTitle({ title, count }: { title: string; count?: number }) {
  return (
    <View className="flex-row items-baseline gap-stack bg-background px-margin pb-stack pt-inset">
      <Text accessibilityRole="header" className="text-[15px] font-semibold leading-[20px] text-foreground">
        {title}
      </Text>
      {count !== undefined ? (
        <Text className="text-[15px] leading-[20px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {count}
        </Text>
      ) : null}
    </View>
  );
}
