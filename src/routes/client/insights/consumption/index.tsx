import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientConsumptionPage = lazy(() => import("@/pages/client/ClientConsumptionPage"));

function RouteComponent() {
  return (
    <ClientConsumptionPage />
  );
}

export const Route = createFileRoute("/client/insights/consumption/")({
  component: RouteComponent,
});
