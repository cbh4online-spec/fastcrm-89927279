import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MetaLeadsPage = lazy(() => import("@/pages/meta/MetaLeadsPage"));

function RouteComponent() {
  return (
    <MetaLeadsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/leads/")({
  component: RouteComponent,
});
