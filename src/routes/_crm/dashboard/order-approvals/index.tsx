import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const OrderApprovalsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/OrderApprovalsPage")));

function RouteComponent() {
  return (
    <OrderApprovalsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/order-approvals/")({
  component: RouteComponent,
});
