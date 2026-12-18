import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const OrderNoteDetailPage = lazy(() => import("@/pages/OrderNoteDetailPage"));

function RouteComponent() {
  return (
    <OrderNoteDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/order-notes/$id/")({
  component: RouteComponent,
});
