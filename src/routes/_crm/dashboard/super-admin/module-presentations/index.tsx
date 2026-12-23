import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const ModulePresentationsAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/super-admin/ModulePresentationsAdminPage")));

function RouteComponent() {
  return (
    <RequireSuperAdmin><ModulePresentationsAdminPage /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/dashboard/super-admin/module-presentations/")({
  component: RouteComponent,
});
