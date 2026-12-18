import { createFileRoute } from "@tanstack/react-router";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const ModulePresentationsAdminPage = lazy(() => import("@/pages/super-admin/ModulePresentationsAdminPage"));

function RouteComponent() {
  return (
    <RequireSuperAdmin><ModulePresentationsAdminPage /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/dashboard/super-admin/module-presentations/")({
  component: RouteComponent,
});
