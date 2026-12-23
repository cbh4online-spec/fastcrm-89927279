import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MarketplaceAdmin = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/admin/MarketplaceAdmin")));

function RouteComponent() {
  return (
    <MarketplaceAdmin />
  );
}

export const Route = createFileRoute("/_crm/dashboard/admin/marketplace/")({
  component: RouteComponent,
});
