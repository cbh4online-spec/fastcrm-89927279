import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const BackofficeUsersV2 = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/backoffice-v2/BackofficeUsersV2")));

function RouteComponent() {
  return (
    <RequireSuperAdmin><BackofficeUsersV2 /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/super-admin-v2/users/")({
  component: RouteComponent,
});
