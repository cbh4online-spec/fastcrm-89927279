import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CSellerProfile = lazy(() => import("@/pages/c2c/C2CSellerProfile"));

function RouteComponent() {
  return (
    <C2CSellerProfile />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/seller/$sellerId/")({
  component: RouteComponent,
});
