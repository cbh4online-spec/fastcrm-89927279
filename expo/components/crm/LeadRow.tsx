import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { ListLeadsOutput } from "@/lib/api.gen";
import { initials, leadAge } from "@/lib/crm-labels";
import { cn } from "@/lib/utils";

export type Lead = ListLeadsOutput["leads"][number];

export function LeadRow({ lead, last }: { lead: Lead; last: boolean }) {
  const detail = lead.companyName && lead.companyName !== lead.name ? lead.companyName : (lead.phone ?? lead.email);
  const age = leadAge(lead.createdAt);
  return (
    <View
      accessible
      accessibilityLabel={`${lead.name}${detail ? `, ${detail}` : ""}, ${lead.isNew ? "nova, " : ""}chegou ${age}`}
      className="flex-row items-center gap-item bg-background pl-margin"
    >
      <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-secondary">
        <Text className="text-[15px] font-semibold text-secondary-foreground">{initials(lead.name)}</Text>
      </View>
      <View
        className={cn(
          "min-h-[60px] flex-1 flex-row items-center gap-item border-border py-item pr-margin",
          !last && "border-b-hairline",
        )}
      >
        <View className="flex-1">
          <Text className="text-[17px] leading-[22px] text-foreground">{lead.name}</Text>
          {detail ? (
            <Text numberOfLines={1} className="text-[15px] leading-[20px] text-muted-foreground">
              {detail}
            </Text>
          ) : null}
        </View>
        {lead.isNew ? (
          <View className="rounded-full bg-accent/15 px-[10px] py-[3px]">
            <Text className="text-[13px] font-semibold leading-[18px] text-accent">Nova</Text>
          </View>
        ) : (
          <Text className="text-[13px] leading-[18px] text-muted-foreground">{age}</Text>
        )}
      </View>
    </View>
  );
}
