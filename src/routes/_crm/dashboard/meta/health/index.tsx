import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MetaHealthPage = lazy(() => import("@/pages/meta/MetaHealthPage"));

function RouteComponent() {
  return (
    <MetaHealthPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/health/")({
  component: RouteComponent,
});
