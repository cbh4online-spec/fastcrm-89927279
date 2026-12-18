import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientOrderDetailPage = lazy(() => import("@/pages/client/ClientOrderDetailPage"));

function RouteComponent() {
  return (
    <ClientOrderDetailPage />
  );
}

export const Route = createFileRoute("/client/orders/$id/")({
  component: RouteComponent,
});
