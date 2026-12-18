import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const BillingPlansAdminPage = lazy(() => import("@/pages/admin/BillingPlansAdminPage"));

function RouteComponent() {
  return (
    <BillingPlansAdminPage />
  );
}

export const Route = createFileRoute("/_crm/admin/billing-plans/")({
  component: RouteComponent,
});
