import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreCouponsPage = lazy(() => import("@/pages/StoreCouponsPage"));

function RouteComponent() {
  return (
    <StoreCouponsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-coupons/")({
  component: RouteComponent,
});
