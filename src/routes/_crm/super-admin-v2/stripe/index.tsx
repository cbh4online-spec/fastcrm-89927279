import { createFileRoute } from "@tanstack/react-router";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const BackofficeStripeSyncV2 = lazy(() => import("@/pages/backoffice-v2/BackofficeSectionsV2").then((m) => ({ default: m.BackofficeStripeSyncV2 })));

function RouteComponent() {
  return (
    <RequireSuperAdmin><BackofficeStripeSyncV2 /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/super-admin-v2/stripe/")({
  component: RouteComponent,
});
