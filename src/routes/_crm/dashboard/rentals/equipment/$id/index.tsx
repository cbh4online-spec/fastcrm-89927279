import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EquipmentUnitDetailPage = lazy(() => import("@/modules/rentals/pages/EquipmentUnitDetailPage"));

function RouteComponent() {
  return (
    <EquipmentUnitDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/equipment/$id/")({
  component: RouteComponent,
});
