import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AISettingsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AISettingsPage")));

function RouteComponent() {
  return (
    <AISettingsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-settings/")({
  component: RouteComponent,
});
