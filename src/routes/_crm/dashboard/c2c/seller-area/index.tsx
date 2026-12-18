import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CSellerArea = lazy(() => import("@/pages/c2c/C2CSellerArea"));

function RouteComponent() {
  return (
    <C2CSellerArea />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/seller-area/")({
  component: RouteComponent,
});
