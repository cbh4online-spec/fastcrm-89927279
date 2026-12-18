import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RentalContractNewPage = lazy(() => import("@/modules/rentals/pages/RentalContractNewPage"));

function RouteComponent() {
  return (
    <RentalContractNewPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/new/")({
  component: RouteComponent,
});
