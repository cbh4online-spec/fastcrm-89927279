import { Suspense, lazy } from "react";
import { useVoiceSettings } from "@/hooks/useVoice";

const VoiceConversationPanel = lazy(() => import("./VoiceConversationPanel"));

/** O motor de voz (mais de 100 KB) só é descarregado nos workspaces que têm o botão de voz ligado. */
export function VoiceConversationWidget() {
  const { data: settings } = useVoiceSettings();
  if (!settings?.voice_widget_enabled || !settings?.agent_id) return null;
  return (
    <Suspense fallback={null}>
      <VoiceConversationPanel />
    </Suspense>
  );
}
