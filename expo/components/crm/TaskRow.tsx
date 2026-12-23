import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { type Task, taskMargin } from "@/lib/crm-labels";
import { cn } from "@/lib/utils";

/** Uma linha de agenda: a hora (ou a data) na margem fixa, a tarefa ao lado. */
export function TaskRow({ task, last }: { task: Task; last: boolean }) {
  const overdue = task.due === "overdue";
  const margin = taskMargin(task);
  return (
    <View
      accessible
      accessibilityLabel={`${overdue ? "Atrasada, " : ""}${margin}, ${task.title}`}
      className="flex-row bg-background pl-margin"
    >
      <View className="w-[58px] py-item">
        <Text
          className={cn("text-[15px] font-semibold leading-[22px]", overdue ? "text-destructive" : "text-primary")}
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {margin}
        </Text>
      </View>
      <View className={cn("min-h-[52px] flex-1 justify-center border-border py-item pr-margin", !last && "border-b-hairline")}>
        <Text className="text-[17px] leading-[22px] text-foreground">{task.title}</Text>
        {overdue ? <Text className="text-[13px] leading-[18px] text-destructive">Atrasada</Text> : null}
      </View>
    </View>
  );
}
