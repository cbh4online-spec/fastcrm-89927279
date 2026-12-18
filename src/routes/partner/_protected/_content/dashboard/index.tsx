import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PartnerDashboardPage = lazy(() => import("@/pages/partner/PartnerDashboardPage"));

function RouteComponent() {
  return (
    <PartnerDashboardPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/dashboard/")({
  component: RouteComponent,
});
