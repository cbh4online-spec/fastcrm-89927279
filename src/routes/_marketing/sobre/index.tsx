import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MarketingAboutPage = lazy(() => import("@/marketing/pages/MarketingAboutPage"));

function RouteComponent() {
  return (
    <MarketingAboutPage />
  );
}

export const Route = createFileRoute("/_marketing/sobre/")({
  component: RouteComponent,
});
