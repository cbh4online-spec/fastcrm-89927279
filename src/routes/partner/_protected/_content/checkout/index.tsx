import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PartnerCheckoutPage = lazy(() => import("@/pages/partner/PartnerCheckoutPage"));

function RouteComponent() {
  return (
    <PartnerCheckoutPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/checkout/")({
  component: RouteComponent,
});
