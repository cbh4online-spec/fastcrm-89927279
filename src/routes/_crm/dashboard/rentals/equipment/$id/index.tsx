import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EquipmentUnitDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/rentals/pages/EquipmentUnitDetailPage")));

function RouteComponent() {
  return (
    <EquipmentUnitDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/equipment/$id/")({
  component: RouteComponent,
});
