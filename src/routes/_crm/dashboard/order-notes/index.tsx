import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

// B2B admin pages
const OrderNotesPage = lazy(() => import("@/pages/OrderNotesPage"));

function RouteComponent() {
  return (
    <OrderNotesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/order-notes/")({
  component: RouteComponent,
});
