import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RenewalDetailPage = lazy(() => import("@/pages/RenewalDetailPage"));

function RouteComponent() {
  return (
    <RenewalDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/renewals/$id/")({
  component: RouteComponent,
});
