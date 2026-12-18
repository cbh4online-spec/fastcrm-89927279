import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AISettingsPage = lazy(() => import("@/pages/AISettingsPage"));

function RouteComponent() {
  return (
    <AISettingsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-settings/")({
  component: RouteComponent,
});
