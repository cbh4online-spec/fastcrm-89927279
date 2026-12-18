import { createFileRoute } from "@tanstack/react-router";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const BackofficeAIUsageV2 = lazy(() => import("@/pages/backoffice-v2/BackofficeSectionsV2").then((m) => ({ default: m.BackofficeAIUsageV2 })));

function RouteComponent() {
  return (
    <RequireSuperAdmin><BackofficeAIUsageV2 /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/super-admin-v2/ai/")({
  component: RouteComponent,
});
