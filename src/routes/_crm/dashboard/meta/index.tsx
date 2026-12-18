import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MetaOverviewPage = lazy(() => import("@/pages/meta/MetaOverviewPage"));

function RouteComponent() {
  return (
    <MetaOverviewPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/")({
  component: RouteComponent,
});
