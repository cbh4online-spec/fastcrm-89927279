import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientFinancialPage = lazy(() => import("@/pages/client/ClientFinancialPage"));

function RouteComponent() {
  return (
    <ClientFinancialPage />
  );
}

export const Route = createFileRoute("/client/financial/")({
  component: RouteComponent,
});
