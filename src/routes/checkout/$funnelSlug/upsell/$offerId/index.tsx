import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const UpsellPage = lazy(() => import("@/pages/checkout/UpsellPage"));

function RouteComponent() {
  return (
    <UpsellPage />
  );
}

export const Route = createFileRoute("/checkout/$funnelSlug/upsell/$offerId/")({
  component: RouteComponent,
});
