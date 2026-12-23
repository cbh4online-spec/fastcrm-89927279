import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const BillingIntegrationsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/settings/BillingIntegrationsPage")));

function RouteComponent() {
  return (
    <BillingIntegrationsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/settings/billing-integrations/")({
  component: RouteComponent,
});
