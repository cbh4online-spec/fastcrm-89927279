import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RFQsPage = lazy(() => import("@/pages/procurement/RFQsPage"));

function RouteComponent() {
  return (
    <RFQsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/rfqs/")({
  component: RouteComponent,
});
