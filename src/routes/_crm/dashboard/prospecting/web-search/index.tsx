import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WebSearchProspecting = lazy(() => import("@/pages/WebSearchProspecting"));

function RouteComponent() {
  return (
    <WebSearchProspecting />
  );
}

export const Route = createFileRoute("/_crm/dashboard/prospecting/web-search/")({
  component: RouteComponent,
});
