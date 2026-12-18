import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SuppliersPage = lazy(() => import("@/pages/procurement/SuppliersPage"));

function RouteComponent() {
  return (
    <SuppliersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/suppliers/")({
  component: RouteComponent,
});
