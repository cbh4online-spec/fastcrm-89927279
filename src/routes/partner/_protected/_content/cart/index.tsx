import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PartnerCartPage = lazy(() => import("@/pages/partner/PartnerCartPage"));

function RouteComponent() {
  return (
    <PartnerCartPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/cart/")({
  component: RouteComponent,
});
