import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientDashboardPage = lazy(() => import("@/pages/client/ClientDashboardPage"));

function RouteComponent() {
  return (
    <ClientDashboardPage />
  );
}

export const Route = createFileRoute("/client/dashboard/")({
  component: RouteComponent,
});
