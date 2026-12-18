import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RentalContractDetailPage = lazy(() => import("@/modules/rentals/pages/RentalContractDetailPage"));

function RouteComponent() {
  return (
    <RentalContractDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/$id/")({
  component: RouteComponent,
});
