import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MarketingFeaturesIndexPage = lazy(() => import("@/marketing/pages/MarketingFeaturesIndexPage"));

function RouteComponent() {
  return (
    <MarketingFeaturesIndexPage />
  );
}

export const Route = createFileRoute("/_marketing/funcionalidades/")({
  component: RouteComponent,
});
