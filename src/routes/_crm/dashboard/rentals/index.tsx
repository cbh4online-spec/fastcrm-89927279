import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RentalsListPage = lazy(() => import("@/modules/rentals/pages/RentalsListPage"));

function RouteComponent() {
  return (
    <RentalsListPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/")({
  component: RouteComponent,
});
