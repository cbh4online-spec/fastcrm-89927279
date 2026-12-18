import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ThankYouPage = lazy(() => import("@/pages/checkout/ThankYouPage"));

function RouteComponent() {
  return (
    <ThankYouPage />
  );
}

export const Route = createFileRoute("/checkout/$funnelSlug/thank-you/")({
  component: RouteComponent,
});
