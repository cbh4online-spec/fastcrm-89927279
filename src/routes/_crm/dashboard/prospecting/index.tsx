import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProspectingHub = lazy(() => import("@/pages/ProspectingHub"));

function RouteComponent() {
  return (
    <ProspectingHub />
  );
}

export const Route = createFileRoute("/_crm/dashboard/prospecting/")({
  component: RouteComponent,
});
