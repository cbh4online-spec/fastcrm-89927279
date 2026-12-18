import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MarketingPillarPage = lazy(() => import("@/marketing/pages/MarketingPillarPage"));

function RouteComponent() {
  return (
    <MarketingPillarPage />
  );
}

export const Route = createFileRoute("/_marketing/funcionalidades/$slug/")({
  component: RouteComponent,
});
