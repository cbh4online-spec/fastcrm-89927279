import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ObjectiveCenterPage = lazy(() => import("@/pages/ObjectiveCenterPage"));

function RouteComponent() {
  return (
    <ObjectiveCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/objectives/")({
  component: RouteComponent,
});
