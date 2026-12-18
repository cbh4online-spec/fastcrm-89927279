import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CreateOrderNotePage = lazy(() => import("@/pages/CreateOrderNotePage"));

function RouteComponent() {
  return (
    <CreateOrderNotePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/order-notes/create/")({
  component: RouteComponent,
});
