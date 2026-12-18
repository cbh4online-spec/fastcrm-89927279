import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CustomerSuccessPage = lazy(() => import("@/pages/CustomerSuccessPage"));

function RouteComponent() {
  return (
    <CustomerSuccessPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/customer-success/")({
  component: RouteComponent,
});
