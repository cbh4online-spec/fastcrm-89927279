import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RFQDetailPage = lazy(() => import("@/pages/procurement/RFQDetailPage"));

function RouteComponent() {
  return (
    <RFQDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/rfqs/$id/")({
  component: RouteComponent,
});
