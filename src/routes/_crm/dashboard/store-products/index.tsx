import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreProductsAdminPage = lazy(() => import("@/pages/StoreProductsAdminPage"));

function RouteComponent() {
  return (
    <StoreProductsAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-products/")({
  component: RouteComponent,
});
