import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CSellerTiersPage = lazy(() => import("@/pages/c2c/C2CSellerTiersPage"));

function RouteComponent() {
  return (
    <C2CSellerTiersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/tiers/")({
  component: RouteComponent,
});
