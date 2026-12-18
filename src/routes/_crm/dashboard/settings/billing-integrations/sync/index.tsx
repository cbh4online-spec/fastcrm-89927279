import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const BillingSyncPage = lazy(() => import("@/pages/settings/BillingSyncPage"));

function RouteComponent() {
  return (
    <BillingSyncPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/settings/billing-integrations/sync/")({
  component: RouteComponent,
});
