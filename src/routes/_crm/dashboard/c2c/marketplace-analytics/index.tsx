import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CMarketplaceAnalytics = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CMarketplaceAnalytics")));

function RouteComponent() {
  return (
    <C2CMarketplaceAnalytics />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/marketplace-analytics/")({
  component: RouteComponent,
});
