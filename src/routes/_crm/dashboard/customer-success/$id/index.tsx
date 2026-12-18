import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CustomerAccountDetailPage = lazy(() => import("@/pages/CustomerAccountDetailPage"));

function RouteComponent() {
  return (
    <CustomerAccountDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/customer-success/$id/")({
  component: RouteComponent,
});
