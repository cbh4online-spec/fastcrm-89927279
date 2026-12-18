import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PartnerOrdersPage = lazy(() => import("@/pages/partner/PartnerOrdersPage"));

function RouteComponent() {
  return (
    <PartnerOrdersPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/orders/")({
  component: RouteComponent,
});
