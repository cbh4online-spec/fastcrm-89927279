import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const OrderApprovalsPage = lazy(() => import("@/pages/OrderApprovalsPage"));

function RouteComponent() {
  return (
    <OrderApprovalsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/order-approvals/")({
  component: RouteComponent,
});
