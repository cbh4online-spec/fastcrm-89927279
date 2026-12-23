import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MarketplacePayoutsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/marketplace/MarketplacePayoutsPage")));

function RouteComponent() {
  return (
    <MarketplacePayoutsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/payouts/")({
  component: RouteComponent,
});
