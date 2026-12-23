import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const BackofficeAlertsV2 = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/backoffice-v2/BackofficeSectionsV2").then((m) => ({ default: m.BackofficeAlertsV2 }))));

function RouteComponent() {
  return (
    <RequireSuperAdmin><BackofficeAlertsV2 /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/super-admin-v2/alerts/")({
  component: RouteComponent,
});
