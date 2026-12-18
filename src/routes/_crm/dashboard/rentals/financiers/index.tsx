import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const FinanciersPage = lazy(() => import("@/modules/rentals/pages/FinanciersPage"));

function RouteComponent() {
  return (
    <FinanciersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/financiers/")({
  component: RouteComponent,
});
