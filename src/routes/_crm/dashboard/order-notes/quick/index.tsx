import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const QuickOrderPage = lazy(() => import("@/pages/QuickOrderPage"));

function RouteComponent() {
  return (
    <QuickOrderPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/order-notes/quick/")({
  component: RouteComponent,
});
