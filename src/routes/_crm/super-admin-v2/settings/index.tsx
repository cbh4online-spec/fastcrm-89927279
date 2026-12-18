import { createFileRoute } from "@tanstack/react-router";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const BackofficeSettingsV2 = lazy(() => import("@/pages/backoffice-v2/BackofficeSectionsV2").then((m) => ({ default: m.BackofficeSettingsV2 })));

function RouteComponent() {
  return (
    <RequireSuperAdmin><BackofficeSettingsV2 /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/super-admin-v2/settings/")({
  component: RouteComponent,
});
