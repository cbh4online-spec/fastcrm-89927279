import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MarketingPricingPage = lazy(() => import("@/marketing/pages/MarketingPricingPage"));

function RouteComponent() {
  return (
    <MarketingPricingPage />
  );
}

export const Route = createFileRoute("/_marketing/precos/")({
  component: RouteComponent,
});
