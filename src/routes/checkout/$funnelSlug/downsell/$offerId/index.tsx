import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const DownsellPage = lazy(() => import("@/pages/checkout/DownsellPage"));

function RouteComponent() {
  return (
    <DownsellPage />
  );
}

export const Route = createFileRoute("/checkout/$funnelSlug/downsell/$offerId/")({
  component: RouteComponent,
});
