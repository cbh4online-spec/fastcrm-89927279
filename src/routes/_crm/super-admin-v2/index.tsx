import { createFileRoute } from "@tanstack/react-router";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const BackofficeOverviewV2 = lazy(() => import("@/pages/backoffice-v2/BackofficeOverviewV2"));

function RouteComponent() {
  return (
    <RequireSuperAdmin><BackofficeOverviewV2 /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/super-admin-v2/")({
  component: RouteComponent,
});
