import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ActivationAdminPage = lazy(() => import("@/pages/ActivationAdminPage"));

function RouteComponent() {
  return (
    <ActivationAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/admin/activation/")({
  component: RouteComponent,
});
