import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Automations = lazy(() => import("@/pages/Automations"));

function RouteComponent() {
  return (
    <Automations />
  );
}

export const Route = createFileRoute("/_crm/dashboard/automations/")({
  component: RouteComponent,
});
