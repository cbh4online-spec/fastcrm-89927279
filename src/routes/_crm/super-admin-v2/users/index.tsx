import { createFileRoute } from "@tanstack/react-router";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const BackofficeUsersV2 = lazy(() => import("@/pages/backoffice-v2/BackofficeUsersV2"));

function RouteComponent() {
  return (
    <RequireSuperAdmin><BackofficeUsersV2 /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/super-admin-v2/users/")({
  component: RouteComponent,
});
