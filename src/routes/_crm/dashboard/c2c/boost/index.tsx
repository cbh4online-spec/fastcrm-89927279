import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CSellerBoost = lazy(() => import("@/pages/c2c/C2CSellerBoost"));

function RouteComponent() {
  return (
    <C2CSellerBoost />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/boost/")({
  component: RouteComponent,
});
