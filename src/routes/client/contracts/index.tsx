import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientContractsPage = lazy(() => import("@/pages/client/ClientContractsPage"));

function RouteComponent() {
  return (
    <ClientContractsPage />
  );
}

export const Route = createFileRoute("/client/contracts/")({
  component: RouteComponent,
});
