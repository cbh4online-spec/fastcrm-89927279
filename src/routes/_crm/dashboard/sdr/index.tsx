import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SDRDashboardPage = lazy(() => import("@/pages/SDRDashboardPage"));

function RouteComponent() {
  return (
    <SDRDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/sdr/")({
  component: RouteComponent,
});
