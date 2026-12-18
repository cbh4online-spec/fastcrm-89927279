import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CEOCopilotPage = lazy(() => import("@/pages/CEOCopilotPage"));

function RouteComponent() {
  return (
    <CEOCopilotPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ceo-copilot/")({
  component: RouteComponent,
});
