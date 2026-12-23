import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PartnerOrdersPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/partner/PartnerOrdersPage")));

function RouteComponent() {
  return (
    <PartnerOrdersPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/orders/")({
  component: RouteComponent,
});
