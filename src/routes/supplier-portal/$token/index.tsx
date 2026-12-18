import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SupplierPortalPage = lazy(() => import("@/pages/procurement/SupplierPortalPage"));

function RouteComponent() {
  return (
    <SupplierPortalPage />
  );
}

export const Route = createFileRoute("/supplier-portal/$token/")({
  component: RouteComponent,
});
