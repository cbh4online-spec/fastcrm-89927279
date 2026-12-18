import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const VoiceHubPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/VoiceHubPage")));

function RouteComponent() {
  return (
    <VoiceHubPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/voicehub/")({
  component: RouteComponent,
});
