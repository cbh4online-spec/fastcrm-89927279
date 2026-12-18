import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

// FastCRM V2 — premium app shell preview


// Marketing public pages
const MarketingLayout = lazy(() => import("@/marketing/layout/MarketingLayout"));

function RouteComponent() {
  return (
    <MarketingLayout />
  );
}

export const Route = createFileRoute("/_marketing")({
  component: RouteComponent,
});
