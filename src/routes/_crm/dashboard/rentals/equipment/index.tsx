import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EquipmentInventoryPage = lazy(() => import("@/modules/rentals/pages/EquipmentInventoryPage"));

function RouteComponent() {
  return (
    <EquipmentInventoryPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/equipment/")({
  component: RouteComponent,
});
