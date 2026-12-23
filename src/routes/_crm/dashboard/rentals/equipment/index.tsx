import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EquipmentInventoryPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/rentals/pages/EquipmentInventoryPage")));

function RouteComponent() {
  return (
    <EquipmentInventoryPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/equipment/")({
  component: RouteComponent,
});
