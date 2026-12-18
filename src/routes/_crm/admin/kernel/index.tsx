import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const KernelAdminPage = lazy(() => import("@/pages/KernelAdminPage"));

function RouteComponent() {
  return (
    <KernelAdminPage />
  );
}

export const Route = createFileRoute("/_crm/admin/kernel/")({
  component: RouteComponent,
});
