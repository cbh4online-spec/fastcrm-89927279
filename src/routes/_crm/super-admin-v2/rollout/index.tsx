import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const BackofficeRolloutV2 = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/backoffice-v2/BackofficeSectionsV2").then((m) => ({ default: m.BackofficeRolloutV2 }))));

function RouteComponent() {
  return (
    <RequireSuperAdmin><BackofficeRolloutV2 /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/super-admin-v2/rollout/")({
  component: RouteComponent,
});
