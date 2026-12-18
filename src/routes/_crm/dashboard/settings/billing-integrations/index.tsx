import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const BillingIntegrationsPage = lazy(() => import("@/pages/settings/BillingIntegrationsPage"));

function RouteComponent() {
  return (
    <BillingIntegrationsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/settings/billing-integrations/")({
  component: RouteComponent,
});
