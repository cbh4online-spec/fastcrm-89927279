import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { RequireSuperAdmin } from "@/components/backoffice-v2/RequireSuperAdmin";
import { lazy } from "react";

const BackofficeSubscriptionsV2 = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/backoffice-v2/BackofficeSubscriptionsV2")));

function RouteComponent() {
  return (
    <RequireSuperAdmin><BackofficeSubscriptionsV2 /></RequireSuperAdmin>
  );
}

export const Route = createFileRoute("/_crm/super-admin-v2/subscriptions/")({
  component: RouteComponent,
});
