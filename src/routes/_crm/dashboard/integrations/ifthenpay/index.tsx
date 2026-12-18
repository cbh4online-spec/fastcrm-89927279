import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const IfthenpaySettingsPage = lazy(() => import("@/pages/IfthenpaySettingsPage"));

function RouteComponent() {
  return (
    <IfthenpaySettingsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/integrations/ifthenpay/")({
  component: RouteComponent,
});
