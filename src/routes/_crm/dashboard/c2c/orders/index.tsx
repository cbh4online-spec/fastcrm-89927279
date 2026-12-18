import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2COrders = lazy(() => import("@/pages/c2c/C2COrders"));

function RouteComponent() {
  return (
    <C2COrders />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/orders/")({
  component: RouteComponent,
});
