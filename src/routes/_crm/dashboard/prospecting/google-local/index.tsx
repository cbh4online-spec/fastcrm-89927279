import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const GoogleLocalProspecting = lazy(() => import("@/pages/GoogleLocalProspecting"));

function RouteComponent() {
  return (
    <GoogleLocalProspecting />
  );
}

export const Route = createFileRoute("/_crm/dashboard/prospecting/google-local/")({
  component: RouteComponent,
});
