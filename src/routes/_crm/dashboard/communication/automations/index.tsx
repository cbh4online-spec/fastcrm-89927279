import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SmartWorkflowsPage = lazy(() => import("@/pages/SmartWorkflowsPage"));

function RouteComponent() {
  return (
    <SmartWorkflowsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/communication/automations/")({
  component: RouteComponent,
});
