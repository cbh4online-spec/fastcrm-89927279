import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProspectingInstagramExtractor = lazy(() => import("@/pages/ProspectingInstagramExtractor"));

function RouteComponent() {
  return (
    <ProspectingInstagramExtractor />
  );
}

export const Route = createFileRoute("/_crm/dashboard/prospecting/instagram/")({
  component: RouteComponent,
});
