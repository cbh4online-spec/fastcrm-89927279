import { createFileRoute } from "@tanstack/react-router";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const ModuleOnboardingAdminPage = lazy(() => import("@/pages/super-admin/ModuleOnboardingAdminPage"));

function RouteComponent() {
  return (
    <RequireSuperAdmin><ModuleOnboardingAdminPage /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/dashboard/super-admin/module-onboarding/")({
  component: RouteComponent,
});
