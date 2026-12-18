import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientOrdersPage = lazy(() => import("@/pages/client/ClientOrdersPage"));

function RouteComponent() {
  return (
    <ClientOrdersPage />
  );
}

export const Route = createFileRoute("/client/orders/")({
  component: RouteComponent,
});
