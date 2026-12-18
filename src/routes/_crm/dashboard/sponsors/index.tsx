import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SponsorsManagement = lazy(() => import("@/pages/SponsorsManagement"));

function RouteComponent() {
  return (
    <SponsorsManagement />
  );
}

export const Route = createFileRoute("/_crm/dashboard/sponsors/")({
  component: RouteComponent,
});
