import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const VoiceHubPage = lazy(() => import("@/pages/VoiceHubPage"));

function RouteComponent() {
  return (
    <VoiceHubPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/voicehub/")({
  component: RouteComponent,
});
