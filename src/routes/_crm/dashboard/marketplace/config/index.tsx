import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MarketplaceConfigPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/marketplace/MarketplaceConfigPage")));

function RouteComponent() {
  return (
    <MarketplaceConfigPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/config/")({
  component: RouteComponent,
});
