import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MetaConnectionsPage = lazy(() => import("@/pages/meta/MetaConnectionsPageRoute"));

function RouteComponent() {
  return (
    <MetaConnectionsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/connections/")({
  component: RouteComponent,
});
